import type { AuthContext } from "@/core/auth/context";
import { hasPermission } from "@/core/auth/permissions";
import { prisma } from "@/core/db/prisma";
import { effectiveInstallmentStatus } from "@/core/modules/finance/installment-status";
import { computeExecutiveKpis } from "./executive-kpis";
import { resolvePeriodRange, type DashboardPeriodKey } from "./period";

export async function getExecutiveDashboardData(
  ctx: AuthContext,
  periodKey: DashboardPeriodKey,
  now = new Date(),
) {
  const range = resolvePeriodRange(periodKey, now);
  const canReadFinance = hasPermission(ctx.role, "finance:read");
  const canReadCrm = hasPermission(ctx.role, "crm:read");
  const canReadAllTasks = hasPermission(ctx.role, "tasks:read_all");

  const [
    contracts,
    installments,
    transactions,
    expenses,
    leads,
    opportunities,
    stages,
    activeClientsCount,
    tasks,
    upcomingInstallmentsRaw,
    recentActivities,
    usersCount,
    formsCount,
    storageAgg,
    activeAutomationsCount,
  ] = await Promise.all([
    canReadFinance
      ? prisma.contract.findMany({
          where: { organizationId: ctx.organizationId },
          select: { totalCents: true, createdAt: true },
        })
      : Promise.resolve([]),
    canReadFinance
      ? prisma.receivableInstallment.findMany({
          where: { organizationId: ctx.organizationId },
          select: {
            amountCents: true,
            paidCents: true,
            dueDate: true,
            status: true,
          },
        })
      : Promise.resolve([]),
    canReadFinance
      ? prisma.financialTransaction.findMany({
          where: { organizationId: ctx.organizationId },
          select: { type: true, amountCents: true, occurredAt: true },
        })
      : Promise.resolve([]),
    canReadFinance
      ? prisma.payableExpense.findMany({
          where: { organizationId: ctx.organizationId },
          select: {
            amountCents: true,
            dueDate: true,
            status: true,
            createdAt: true,
          },
        })
      : Promise.resolve([]),
    canReadCrm
      ? prisma.lead.findMany({
          where: { organizationId: ctx.organizationId },
          select: { status: true, createdAt: true },
        })
      : Promise.resolve([]),
    canReadCrm
      ? prisma.opportunity.findMany({
          where: { organizationId: ctx.organizationId },
          select: {
            stageId: true,
            status: true,
            estimatedCents: true,
            updatedAt: true,
          },
        })
      : Promise.resolve([]),
    canReadCrm
      ? prisma.pipelineStage.findMany({
          where: { organizationId: ctx.organizationId },
          select: {
            id: true,
            name: true,
            position: true,
            isWon: true,
            isLost: true,
          },
        })
      : Promise.resolve([]),
    canReadCrm
      ? prisma.client.count({
          where: { organizationId: ctx.organizationId, isActive: true },
        })
      : Promise.resolve(0),
    prisma.task.findMany({
      where: {
        organizationId: ctx.organizationId,
        ...(canReadAllTasks ? {} : { assigneeId: ctx.userId }),
      },
      select: { status: true, dueDate: true, completedAt: true },
    }),
    canReadFinance
      ? prisma.receivableInstallment.findMany({
          where: {
            organizationId: ctx.organizationId,
            status: { in: ["SCHEDULED", "BILLED", "PARTIAL", "OVERDUE"] },
          },
          orderBy: { dueDate: "asc" },
          take: 6,
          include: {
            contract: {
              select: {
                title: true,
                client: { select: { name: true } },
              },
            },
          },
        })
      : Promise.resolve([]),
    prisma.activityLog.findMany({
      where: { organizationId: ctx.organizationId },
      orderBy: { createdAt: "desc" },
      take: 6,
      select: { id: true, type: true, summary: true, createdAt: true },
    }),
    prisma.membership.count({
      where: {
        organizationId: ctx.organizationId,
        isActive: true,
        role: { not: "CLIENT_PORTAL" },
      },
    }),
    prisma.formDefinition.count({
      where: { organizationId: ctx.organizationId },
    }),
    prisma.fileAsset.aggregate({
      where: { organizationId: ctx.organizationId },
      _sum: { sizeBytes: true },
    }),
    prisma.automationRule.count({
      where: { organizationId: ctx.organizationId, isActive: true },
    }),
  ]);

  const kpis = computeExecutiveKpis({
    range,
    now,
    contracts,
    installments,
    transactions,
    expenses,
    leads,
    opportunities,
    stages,
    activeClientsCount,
    tasks,
  });

  const upcomingInstallments = upcomingInstallmentsRaw.map((inst) => ({
    id: inst.id,
    installmentNumber: inst.installmentNumber,
    dueDate: inst.dueDate,
    openCents: inst.amountCents - inst.paidCents,
    effectiveStatus: effectiveInstallmentStatus(inst, now),
    contractTitle: inst.contract.title,
    clientName: inst.contract.client.name,
  }));

  const storageMb = Math.ceil(Number(storageAgg._sum.sizeBytes ?? 0n) / (1024 * 1024));

  return {
    range,
    canReadFinance,
    canReadCrm,
    kpis,
    upcomingInstallments,
    recentActivities,
    quotaUsage: {
      users: usersCount,
      forms: formsCount,
      storageMb,
      activeAutomations: activeAutomationsCount,
    },
  };
}
