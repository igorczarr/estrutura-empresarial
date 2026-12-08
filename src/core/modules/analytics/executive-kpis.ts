import type { InstallmentStatus, LeadStatus, OpportunityStatus, TaskStatus } from "@prisma/client";
import {
  effectiveInstallmentStatus,
  startOfUtcDay,
} from "@/core/modules/finance/installment-status";
import {
  computeFinancialSnapshot,
  type FinancialSnapshot,
} from "@/core/modules/finance/money";
import type { PeriodRange } from "./period";

export interface ExecutiveKpisInput {
  range: PeriodRange;
  now?: Date;
  contracts: ReadonlyArray<{ totalCents: bigint; createdAt: Date }>;
  installments: ReadonlyArray<{
    amountCents: bigint;
    paidCents: bigint;
    dueDate: Date;
    status: InstallmentStatus;
  }>;
  transactions: ReadonlyArray<{
    type: "INFLOW" | "OUTFLOW";
    amountCents: bigint;
    occurredAt: Date;
  }>;
  expenses: ReadonlyArray<{
    amountCents: bigint;
    dueDate: Date;
    status: InstallmentStatus;
    createdAt: Date;
  }>;
  leads: ReadonlyArray<{
    status: LeadStatus;
    createdAt: Date;
  }>;
  opportunities: ReadonlyArray<{
    stageId: string;
    status: OpportunityStatus;
    estimatedCents: bigint;
    updatedAt: Date;
  }>;
  stages: ReadonlyArray<{
    id: string;
    name: string;
    position: number;
    isWon: boolean;
    isLost: boolean;
  }>;
  activeClientsCount: number;
  tasks: ReadonlyArray<{
    status: TaskStatus;
    dueDate: Date | null;
    completedAt: Date | null;
  }>;
}

export interface PipelineStageSummary {
  stageId: string;
  stageName: string;
  count: number;
  totalCents: bigint;
}

export interface ExecutiveKpisResult {
  financial: FinancialSnapshot;
  commercial: {
    leadsInPeriod: number;
    convertedLeadsInPeriod: number;
    leadConversionRatePct: number;
    openOpportunitiesCount: number;
    openPipelineCents: bigint;
    wonInPeriodCount: number;
    wonInPeriodCents: bigint;
    activeClientsCount: number;
    pipelineByStage: PipelineStageSummary[];
  };
  operations: {
    openTasksCount: number;
    overdueTasksCount: number;
    completedTasksInPeriodCount: number;
  };
}

function inRange(date: Date, range: PeriodRange): boolean {
  if (!range.start) return date.getTime() <= range.end.getTime();
  return (
    date.getTime() >= range.start.getTime() &&
    date.getTime() <= range.end.getTime()
  );
}

export function computeExecutiveKpis(
  input: ExecutiveKpisInput,
): ExecutiveKpisResult {
  const now = input.now ?? new Date();
  const todayStart = startOfUtcDay(now);

  const periodContracts = input.contracts.filter((c) =>
    inRange(c.createdAt, input.range),
  );
  const periodTransactions = input.transactions.filter((tx) =>
    inRange(tx.occurredAt, input.range),
  );
  const periodExpenses = input.expenses.filter((e) =>
    inRange(e.createdAt, input.range),
  );

  const financial = computeFinancialSnapshot({
    contracts: periodContracts,
    installments: input.installments.map((inst) => ({
      amountCents: inst.amountCents,
      paidCents: inst.paidCents,
      status: effectiveInstallmentStatus(inst, now),
    })),
    transactions: periodTransactions,
    expenses: periodExpenses.map((e) => ({
      amountCents: e.amountCents,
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
  });

  const periodLeads = input.leads.filter((l) => inRange(l.createdAt, input.range));
  const convertedLeadsInPeriod = periodLeads.filter(
    (l) => l.status === "CONVERTED",
  ).length;
  const leadConversionRatePct =
    periodLeads.length > 0
      ? Math.round((convertedLeadsInPeriod / periodLeads.length) * 1000) / 10
      : 0;

  const openOpps = input.opportunities.filter((o) => o.status === "OPEN");
  const openPipelineCents = openOpps.reduce(
    (acc, o) => acc + o.estimatedCents,
    0n,
  );
  const wonInPeriod = input.opportunities.filter(
    (o) => o.status === "WON" && inRange(o.updatedAt, input.range),
  );
  const wonInPeriodCents = wonInPeriod.reduce(
    (acc, o) => acc + o.estimatedCents,
    0n,
  );

  const pipelineByStage: PipelineStageSummary[] = input.stages
    .filter((s) => !s.isWon && !s.isLost)
    .sort((a, b) => a.position - b.position)
    .map((stage) => {
      const stageOpps = openOpps.filter((o) => o.stageId === stage.id);
      return {
        stageId: stage.id,
        stageName: stage.name,
        count: stageOpps.length,
        totalCents: stageOpps.reduce((acc, o) => acc + o.estimatedCents, 0n),
      };
    });

  const openTasks = input.tasks.filter((t) => t.status !== "DONE");
  const overdueTasksCount = openTasks.filter(
    (t) => t.dueDate !== null && t.dueDate.getTime() < todayStart.getTime(),
  ).length;
  const completedTasksInPeriodCount = input.tasks.filter(
    (t) =>
      t.status === "DONE" &&
      t.completedAt !== null &&
      inRange(t.completedAt, input.range),
  ).length;

  return {
    financial,
    commercial: {
      leadsInPeriod: periodLeads.length,
      convertedLeadsInPeriod,
      leadConversionRatePct,
      openOpportunitiesCount: openOpps.length,
      openPipelineCents,
      wonInPeriodCount: wonInPeriod.length,
      wonInPeriodCents,
      activeClientsCount: input.activeClientsCount,
      pipelineByStage,
    },
    operations: {
      openTasksCount: openTasks.length,
      overdueTasksCount,
      completedTasksInPeriodCount,
    },
  };
}
