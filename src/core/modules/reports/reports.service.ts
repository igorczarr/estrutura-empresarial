import { prisma } from "@/core/db/prisma";
import {
  parseDashboardPeriod,
  resolvePeriodRange,
} from "@/core/modules/analytics/period";
import { effectiveInstallmentStatus } from "@/core/modules/finance/installment-status";
import { formatCents } from "@/core/modules/finance/money";
import {
  buildCsvUtf8Bom,
  computeExecutiveReport,
} from "./reports.calculator";

export type ReportCsvDataset = "commercial" | "operations" | "finance";

export async function getExecutiveReport(
  organizationId: string,
  rawPeriod?: string | null,
  now = new Date(),
) {
  const period = parseDashboardPeriod(rawPeriod);
  const range = resolvePeriodRange(period, now);
  const dateFilter = range.start ? { gte: range.start, lte: range.end } : undefined;

  const [
    leads,
    opportunities,
    proposals,
    projects,
    tasks,
    contracts,
    installments,
    expenses,
    transactions,
  ] = await Promise.all([
    prisma.lead.findMany({
      where: {
        organizationId,
        ...(dateFilter ? { createdAt: dateFilter } : {}),
      },
      select: { status: true },
    }),
    prisma.opportunity.findMany({
      where: {
        organizationId,
        ...(dateFilter ? { updatedAt: dateFilter } : {}),
      },
      select: { status: true, estimatedCents: true, lossReason: true },
    }),
    prisma.proposal.findMany({
      where: {
        organizationId,
        ...(dateFilter ? { createdAt: dateFilter } : {}),
      },
      select: { status: true },
    }),
    prisma.project.findMany({
      where: { organizationId },
      select: {
        id: true,
        name: true,
        status: true,
        client: { select: { name: true } },
      },
    }),
    prisma.task.findMany({
      where: { organizationId },
      select: {
        status: true,
        dueDate: true,
        assignee: { select: { name: true } },
      },
    }),
    prisma.contract.findMany({
      where: {
        organizationId,
        ...(dateFilter ? { createdAt: dateFilter } : {}),
      },
      select: { id: true, projectId: true, totalCents: true },
    }),
    prisma.receivableInstallment.findMany({
      where: {
        organizationId,
        ...(dateFilter ? { dueDate: dateFilter } : {}),
      },
      include: { category: { select: { id: true, name: true } } },
    }),
    prisma.payableExpense.findMany({
      where: {
        organizationId,
        ...(dateFilter ? { dueDate: dateFilter } : {}),
      },
      include: { category: { select: { id: true, name: true } } },
    }),
    prisma.financialTransaction.findMany({
      where: {
        organizationId,
        ...(dateFilter ? { occurredAt: dateFilter } : {}),
      },
      select: { type: true, amountCents: true, occurredAt: true },
    }),
  ]);

  const enrichedInstallments = installments.map((i) => ({
    contractId: i.contractId,
    categoryId: i.categoryId,
    categoryName: i.category?.name ?? null,
    amountCents: i.amountCents,
    paidCents: i.paidCents,
    dueDate: i.dueDate,
    status: effectiveInstallmentStatus(i, now),
  }));

  const enrichedExpenses = expenses.map((e) => ({
    projectId: e.projectId,
    categoryId: e.categoryId,
    categoryName: e.category?.name ?? null,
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
  }));

  const report = computeExecutiveReport({
    now,
    leads,
    opportunities,
    proposals,
    projects: projects.map((p) => ({
      id: p.id,
      name: p.name,
      status: p.status,
      clientName: p.client.name,
    })),
    tasks: tasks.map((t) => ({
      status: t.status,
      dueDate: t.dueDate,
      assigneeName: t.assignee?.name ?? null,
    })),
    contracts,
    installments: enrichedInstallments,
    expenses: enrichedExpenses,
    transactions,
  });

  return { period: range.key, periodLabel: range.label, report };
}

export async function exportReportCsv(
  organizationId: string,
  dataset: ReportCsvDataset,
  rawPeriod?: string | null,
) {
  const { period, report } = await getExecutiveReport(organizationId, rawPeriod);

  if (dataset === "commercial") {
    const headers = ["Indicador", "Valor"];
    const rows = [
      ["Leads capturados", report.commercial.leadsCount],
      ["Leads convertidos", report.commercial.convertedLeadsCount],
      ["Taxa conversao lead (%)", report.commercial.leadConversionPercent],
      ["Oportunidades abertas", report.commercial.openOpportunities],
      ["Oportunidades ganhas", report.commercial.wonOpportunities],
      ["Oportunidades perdidas", report.commercial.lostOpportunities],
      ["Win rate (%)", report.commercial.winRatePercent],
      ["Valor ganho", formatCents(report.commercial.wonValueCents)],
      ["Ticket medio", formatCents(report.commercial.averageTicketCents)],
      ["Propostas criadas", report.commercial.proposalsTotal],
      ["Propostas aceitas", report.commercial.proposalsAccepted],
    ];
    return {
      filename: `relatorio-comercial-${period}.csv`,
      csv: buildCsvUtf8Bom(headers, rows),
    };
  }

  if (dataset === "operations") {
    const headers = ["Responsavel", "Tarefas Abertas", "Atrasadas", "Concluidas"];
    const rows = report.operations.memberWorkload.map((m) => [
      m.name,
      m.openTasks,
      m.overdueTasks,
      m.doneTasks,
    ]);
    return {
      filename: `relatorio-operacional-${period}.csv`,
      csv: buildCsvUtf8Bom(headers, rows),
    };
  }

  const headers = [
    "Mes",
    "Entradas Realizadas",
    "A Receber",
    "Saidas Realizadas",
    "A Pagar",
    "Saldo Projetado",
    "Saldo Acumulado Realizado",
  ];
  const rows = report.finance.monthlyCashflow.map((m) => [
    m.month,
    formatCents(m.realizedInflowCents),
    formatCents(m.expectedInflowCents),
    formatCents(m.realizedOutflowCents),
    formatCents(m.expectedOutflowCents),
    formatCents(m.projectedNetCents),
    formatCents(m.cumulativeNetCents),
  ]);
  return {
    filename: `relatorio-financeiro-${period}.csv`,
    csv: buildCsvUtf8Bom(headers, rows),
  };
}
