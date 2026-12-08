import { prisma } from "@/core/db/prisma";
import {
  computeCategorySummary,
  computeMonthlyCashflow,
  computeProjectMargins,
} from "./cashflow";
import { effectiveInstallmentStatus } from "./installment-status";
import { computeFinancialSnapshot } from "./money";

export async function getFinanceOverview(
  organizationId: string,
  options?: { now?: Date; includeFullAnalytics?: boolean },
) {
  const now = options?.now ?? new Date();
  const includeFull = Boolean(options?.includeFullAnalytics);

  const [
    contracts,
    installments,
    expenses,
    transactions,
    categories,
    clients,
    services,
    projects,
  ] = await Promise.all([
    prisma.contract.findMany({
      where: { organizationId },
      orderBy: { createdAt: "desc" },
      include: {
        client: { select: { id: true, name: true } },
        project: { select: { id: true, name: true } },
        service: { select: { id: true, name: true } },
        _count: { select: { installments: true } },
      },
    }),
    prisma.receivableInstallment.findMany({
      where: { organizationId },
      orderBy: [{ dueDate: "asc" }, { installmentNumber: "asc" }],
      include: {
        contract: {
          select: {
            id: true,
            title: true,
            client: { select: { id: true, name: true } },
          },
        },
        category: { select: { id: true, name: true } },
      },
    }),
    prisma.payableExpense.findMany({
      where: { organizationId },
      orderBy: { dueDate: "asc" },
      include: {
        category: { select: { id: true, name: true } },
        project: { select: { id: true, name: true } },
      },
    }),
    prisma.financialTransaction.findMany({
      where: { organizationId },
      orderBy: { occurredAt: "desc" },
      take: 120,
    }),
    prisma.financialCategory.findMany({
      where: { organizationId },
      orderBy: [{ type: "asc" }, { name: "asc" }],
    }),
    prisma.client.findMany({
      where: { organizationId, isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.serviceCatalog.findMany({
      where: { organizationId, isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, defaultPriceCents: true },
    }),
    prisma.project.findMany({
      where: { organizationId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        status: true,
        client: { select: { name: true } },
      },
    }),
  ]);

  const enrichedInstallments = installments.map((inst) => ({
    ...inst,
    effectiveStatus: effectiveInstallmentStatus(inst, now),
  }));

  const enrichedExpenses = expenses.map((exp) => ({
    ...exp,
    effectiveStatus: effectiveInstallmentStatus(
      {
        status: exp.status,
        dueDate: exp.dueDate,
        amountCents: exp.amountCents,
        paidCents: exp.status === "PAID" ? exp.amountCents : 0n,
      },
      now,
    ),
  }));

  const snapshot = computeFinancialSnapshot({
    contracts,
    installments: enrichedInstallments.map((i) => ({
      amountCents: i.amountCents,
      paidCents: i.paidCents,
      status: i.effectiveStatus,
    })),
    transactions,
    expenses: enrichedExpenses.map((e) => ({
      amountCents: e.amountCents,
      status: e.effectiveStatus,
    })),
  });

  const monthlyCashflow = includeFull
    ? computeMonthlyCashflow({
        transactions,
        installments: enrichedInstallments.map((i) => ({
          amountCents: i.amountCents,
          paidCents: i.paidCents,
          dueDate: i.dueDate,
          status: i.effectiveStatus,
        })),
        expenses: enrichedExpenses.map((e) => ({
          amountCents: e.amountCents,
          dueDate: e.dueDate,
          status: e.effectiveStatus,
        })),
      })
    : [];

  const projectMargins = includeFull
    ? computeProjectMargins({
        projects: projects.map((p) => ({
          id: p.id,
          name: p.name,
          status: p.status,
          clientName: p.client.name,
        })),
        contracts: contracts.map((c) => ({
          id: c.id,
          projectId: c.projectId,
          totalCents: c.totalCents,
        })),
        installments: enrichedInstallments.map((i) => ({
          contractId: i.contractId,
          paidCents: i.paidCents,
          status: i.effectiveStatus,
        })),
        expenses: enrichedExpenses.map((e) => ({
          projectId: e.projectId,
          amountCents: e.amountCents,
          status: e.effectiveStatus,
        })),
      })
    : [];

  const categorySummary = includeFull
    ? computeCategorySummary({
        installments: enrichedInstallments.map((i) => ({
          categoryId: i.categoryId,
          categoryName: i.category?.name ?? null,
          amountCents: i.amountCents,
          paidCents: i.paidCents,
          status: i.effectiveStatus,
        })),
        expenses: enrichedExpenses.map((e) => ({
          categoryId: e.categoryId,
          categoryName: e.category?.name ?? null,
          amountCents: e.amountCents,
          status: e.effectiveStatus,
        })),
      })
    : [];

  return {
    snapshot,
    contracts,
    installments: enrichedInstallments,
    expenses: enrichedExpenses,
    transactions,
    categories,
    clients,
    services,
    projects: projects.map((p) => ({ id: p.id, name: p.name })),
    monthlyCashflow,
    projectMargins,
    categorySummary,
  };
}
