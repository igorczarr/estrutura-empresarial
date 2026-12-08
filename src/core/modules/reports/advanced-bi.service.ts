import { prisma } from "@/core/db/prisma";
import {
  parseDashboardPeriod,
  resolvePeriodRange,
  resolvePreviousPeriodRange,
} from "@/core/modules/analytics/period";
import { effectiveInstallmentStatus } from "@/core/modules/finance/installment-status";
import { formatCents } from "@/core/modules/finance/money";
import { computeAdvancedBiReport } from "./advanced-bi.calculator";
import { buildCsvUtf8Bom } from "./reports.calculator";

export async function getAdvancedBiReport(
  organizationId: string,
  rawPeriod?: string | null,
  now = new Date(),
) {
  const period = parseDashboardPeriod(rawPeriod);
  const currentRange = resolvePeriodRange(period, now);
  const previousRange = resolvePreviousPeriodRange(period, now);

  const [
    leads,
    opportunities,
    projects,
    tasks,
    contracts,
    installments,
    expenses,
    transactions,
  ] = await Promise.all([
    prisma.lead.findMany({
      where: { organizationId },
      select: { createdAt: true },
    }),
    prisma.opportunity.findMany({
      where: { organizationId },
      select: { status: true, createdAt: true, updatedAt: true },
    }),
    prisma.project.findMany({
      where: { organizationId },
      select: {
        id: true,
        clientId: true,
        serviceId: true,
        status: true,
        dueDate: true,
        completedAt: true,
        client: { select: { name: true } },
        service: { select: { name: true, isRecurring: true } },
      },
    }),
    prisma.task.findMany({
      where: { organizationId },
      select: { status: true, dueDate: true, completedAt: true },
    }),
    prisma.contract.findMany({
      where: { organizationId },
      select: {
        id: true,
        clientId: true,
        projectId: true,
        serviceId: true,
        totalCents: true,
        createdAt: true,
        client: { select: { name: true } },
        service: { select: { name: true, isRecurring: true } },
      },
    }),
    prisma.receivableInstallment.findMany({
      where: { organizationId },
      select: {
        contractId: true,
        amountCents: true,
        paidCents: true,
        dueDate: true,
        status: true,
      },
    }),
    prisma.payableExpense.findMany({
      where: { organizationId },
      select: {
        projectId: true,
        amountCents: true,
        dueDate: true,
        status: true,
      },
    }),
    prisma.financialTransaction.findMany({
      where: { organizationId },
      select: { type: true, amountCents: true, occurredAt: true },
    }),
  ]);

  const bi = computeAdvancedBiReport({
    now,
    currentRange,
    previousRange,
    leads,
    opportunities,
    projects: projects.map((p) => ({
      id: p.id,
      clientId: p.clientId,
      clientName: p.client.name,
      serviceId: p.serviceId,
      serviceName: p.service?.name ?? null,
      serviceIsRecurring: p.service?.isRecurring ?? false,
      status: p.status,
      dueDate: p.dueDate,
      completedAt: p.completedAt,
    })),
    tasks,
    contracts: contracts.map((c) => ({
      id: c.id,
      clientId: c.clientId,
      clientName: c.client.name,
      projectId: c.projectId,
      serviceId: c.serviceId,
      serviceName: c.service?.name ?? null,
      isRecurring: c.service?.isRecurring ?? false,
      totalCents: c.totalCents,
      createdAt: c.createdAt,
    })),
    installments: installments.map((i) => ({
      contractId: i.contractId,
      amountCents: i.amountCents,
      paidCents: i.paidCents,
      dueDate: i.dueDate,
      status: effectiveInstallmentStatus(i, now),
    })),
    expenses: expenses.map((e) => ({
      projectId: e.projectId,
      amountCents: e.amountCents,
      dueDate: e.dueDate,
      status: effectiveInstallmentStatus(
        {
          status: e.status,
          dueDate: e.dueDate,
          amountCents: e.amountCents,
          paidCents: e.status === "PAID" ? e.amountCents : 0n,
        },
        now,
      ),
    })),
    transactions,
  });

  return { period: currentRange.key, periodLabel: currentRange.label, bi };
}

export async function exportAdvancedBiCsv(
  organizationId: string,
  rawPeriod?: string | null,
) {
  const { period, bi } = await getAdvancedBiReport(organizationId, rawPeriod);
  const headers = [
    "Dimensao",
    "Nome",
    "Contratado",
    "Recebido / Recorrencia",
    "Despesas",
    "Margem",
    "Margem (%)",
    "Participacao (%)",
  ];

  const rows: Array<Array<string | number>> = [
    [
      "Recorrencia",
      `MRR (${bi.recurring.activeRecurringContracts} contratos)`,
      formatCents(bi.recurring.arrCents),
      formatCents(bi.recurring.mrrCents),
      "-",
      "-",
      "-",
      "-",
    ],
    ...bi.cashForecast.map((f) => [
      "Previsao Caixa",
      f.label,
      formatCents(f.expectedInflowCents),
      "-",
      formatCents(f.expectedOutflowCents),
      formatCents(f.projectedNetCents),
      "-",
      "-",
    ]),
    ...bi.clientProfitability.map((c) => [
      "Cliente",
      c.clientName,
      formatCents(c.contractedCents),
      formatCents(c.receivedCents),
      formatCents(c.expensesCents),
      formatCents(c.marginCents),
      c.marginPercent.toFixed(1),
      c.revenueSharePercent.toFixed(1),
    ]),
    ...bi.serviceProfitability.map((s) => [
      "Servico",
      s.serviceName,
      formatCents(s.contractedCents),
      s.isRecurring ? "Recorrente" : "Pontual",
      formatCents(s.expensesCents),
      formatCents(s.marginCents),
      s.marginPercent.toFixed(1),
      "-",
    ]),
  ];

  return {
    filename: `bi-avancado-${period}.csv`,
    csv: buildCsvUtf8Bom(headers, rows),
  };
}
