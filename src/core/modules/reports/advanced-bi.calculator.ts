import type { PeriodRange } from "@/core/modules/analytics/period";
import type { InstallmentStatusDto } from "@/core/ui/modules/finance/finance-types";
import {
  computeClientProfitability,
  computeServiceProfitability,
  type BiContractInput,
  type BiProjectInput,
  type ClientProfitabilityRow,
  type ServiceProfitabilityRow,
} from "./advanced-bi.dimensions";

export type { ClientProfitabilityRow, ServiceProfitabilityRow };

export interface BiBigIntDelta {
  current: bigint;
  previous: bigint;
  deltaPercent: number | null;
}

export interface BiNumberDelta {
  current: number;
  previous: number;
  deltaValue: number;
}

export interface CashForecastHorizon {
  horizon: "30d" | "60d" | "90d";
  label: string;
  expectedInflowCents: bigint;
  expectedOutflowCents: bigint;
  projectedNetCents: bigint;
}

export interface AdvancedBiReportData {
  periodComparison: {
    previousAvailable: boolean;
    previousLabel: string | null;
    receivedCents: BiBigIntDelta;
    contractedCents: BiBigIntDelta;
    netCashCents: BiBigIntDelta;
    leadsCount: BiNumberDelta;
    winRatePercent: BiNumberDelta;
    tasksDone: BiNumberDelta;
  };
  recurring: {
    mrrCents: bigint;
    arrCents: bigint;
    activeRecurringContracts: number;
  };
  cashForecast: CashForecastHorizon[];
  clientProfitability: ClientProfitabilityRow[];
  serviceProfitability: ServiceProfitabilityRow[];
  sla: {
    tasksEvaluated: number;
    tasksOnTime: number;
    taskOnTimePercent: number;
    projectsEvaluated: number;
    projectsOnTime: number;
    projectOnTimePercent: number;
    avgSalesCycleDays: number;
  };
}

function inRange(date: Date, range: PeriodRange): boolean {
  if (!range.start) return date <= range.end;
  return date >= range.start && date <= range.end;
}

function computeBigIntDeltaPercent(current: bigint, previous: bigint): number | null {
  if (previous === 0n) return current === 0n ? 0 : null;
  const absPrev = previous < 0n ? -previous : previous;
  return Number(((current - previous) * 1000n) / absPrev) / 10;
}

function summarizeWindow(input: {
  range: PeriodRange;
  contracts: readonly BiContractInput[];
  transactions: ReadonlyArray<{ type: "INFLOW" | "OUTFLOW"; amountCents: bigint; occurredAt: Date }>;
  leads: ReadonlyArray<{ createdAt: Date }>;
  opportunities: ReadonlyArray<{ status: string; updatedAt: Date }>;
  tasks: ReadonlyArray<{ status: string; completedAt: Date | null }>;
}) {
  const contractedCents = input.contracts
    .filter((c) => inRange(c.createdAt, input.range))
    .reduce((acc, c) => acc + c.totalCents, 0n);

  let receivedCents = 0n;
  let outflowCents = 0n;
  for (const tx of input.transactions) {
    if (!inRange(tx.occurredAt, input.range)) continue;
    if (tx.type === "INFLOW") receivedCents += tx.amountCents;
    else outflowCents += tx.amountCents;
  }

  const leadsCount = input.leads.filter((l) => inRange(l.createdAt, input.range)).length;
  const oppsInWindow = input.opportunities.filter((o) => inRange(o.updatedAt, input.range));
  const wonCount = oppsInWindow.filter((o) => o.status === "WON").length;
  const lostCount = oppsInWindow.filter((o) => o.status === "LOST").length;
  const decided = wonCount + lostCount;
  const winRatePercent = decided > 0 ? Math.round((wonCount / decided) * 1000) / 10 : 0;

  const tasksDone = input.tasks.filter(
    (t) => t.status === "DONE" && t.completedAt && inRange(t.completedAt, input.range),
  ).length;

  return {
    contractedCents,
    receivedCents,
    netCashCents: receivedCents - outflowCents,
    leadsCount,
    winRatePercent,
    tasksDone,
  };
}

export function computeAdvancedBiReport(input: {
  now: Date;
  currentRange: PeriodRange;
  previousRange: PeriodRange | null;
  leads: ReadonlyArray<{ createdAt: Date }>;
  opportunities: ReadonlyArray<{ status: string; createdAt: Date; updatedAt: Date }>;
  projects: readonly BiProjectInput[];
  tasks: ReadonlyArray<{
    status: string;
    dueDate: Date | null;
    completedAt: Date | null;
  }>;
  contracts: readonly BiContractInput[];
  installments: ReadonlyArray<{
    contractId: string;
    amountCents: bigint;
    paidCents: bigint;
    dueDate: Date;
    status: InstallmentStatusDto;
  }>;
  expenses: ReadonlyArray<{
    projectId: string | null;
    amountCents: bigint;
    dueDate: Date;
    status: InstallmentStatusDto;
  }>;
  transactions: ReadonlyArray<{
    type: "INFLOW" | "OUTFLOW";
    amountCents: bigint;
    occurredAt: Date;
  }>;
}): AdvancedBiReportData {
  const cur = summarizeWindow({ range: input.currentRange, ...input });
  const prev = input.previousRange
    ? summarizeWindow({ range: input.previousRange, ...input })
    : { contractedCents: 0n, receivedCents: 0n, netCashCents: 0n, leadsCount: 0, winRatePercent: 0, tasksDone: 0 };

  const currentYearMonth = `${input.now.getUTCFullYear()}-${String(input.now.getUTCMonth() + 1).padStart(2, "0")}`;
  let mrrCents = 0n;
  let activeRecurringContracts = 0;

  for (const contract of input.contracts) {
    if (!contract.isRecurring) continue;
    const contractInsts = input.installments
      .filter((i) => i.contractId === contract.id && i.status !== "CANCELED")
      .sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime());
    const thisMonthInst = contractInsts.find(
      (i) =>
        `${i.dueDate.getUTCFullYear()}-${String(i.dueDate.getUTCMonth() + 1).padStart(2, "0")}` ===
        currentYearMonth,
    );
    const refInst = thisMonthInst ?? contractInsts.find((i) => i.status !== "PAID");
    if (refInst) {
      mrrCents += refInst.amountCents;
      activeRecurringContracts += 1;
    }
  }

  const startOfTodayMs = Date.UTC(
    input.now.getUTCFullYear(),
    input.now.getUTCMonth(),
    input.now.getUTCDate(),
  );
  const cashForecast: CashForecastHorizon[] = (
    [
      { horizon: "30d", label: "Proximos 30 dias", days: 30 },
      { horizon: "60d", label: "Proximos 60 dias", days: 60 },
      { horizon: "90d", label: "Proximos 90 dias", days: 90 },
    ] as const
  ).map((h) => {
    const limitMs = startOfTodayMs + h.days * 24 * 60 * 60 * 1000;
    const expectedInflowCents = input.installments
      .filter(
        (i) =>
          i.status !== "CANCELED" &&
          i.status !== "PAID" &&
          i.dueDate.getTime() >= startOfTodayMs &&
          i.dueDate.getTime() <= limitMs,
      )
      .reduce((acc, i) => acc + (i.amountCents - i.paidCents), 0n);

    const expectedOutflowCents = input.expenses
      .filter(
        (e) =>
          e.status !== "CANCELED" &&
          e.status !== "PAID" &&
          e.dueDate.getTime() >= startOfTodayMs &&
          e.dueDate.getTime() <= limitMs,
      )
      .reduce((acc, e) => acc + e.amountCents, 0n);

    return {
      horizon: h.horizon,
      label: h.label,
      expectedInflowCents,
      expectedOutflowCents,
      projectedNetCents: expectedInflowCents - expectedOutflowCents,
    };
  });

  const projectMap = new Map(input.projects.map((p) => [p.id, p]));
  const paidByContract = new Map<string, bigint>();
  for (const i of input.installments) {
    if (i.status !== "CANCELED") {
      paidByContract.set(i.contractId, (paidByContract.get(i.contractId) ?? 0n) + i.paidCents);
    }
  }

  const evalTasks = input.tasks.filter((t) => t.status === "DONE" && t.dueDate && t.completedAt);
  const tasksOnTime = evalTasks.filter((t) => t.completedAt!.getTime() <= t.dueDate!.getTime() + 86399999).length;
  const evalProjects = input.projects.filter((p) => p.status === "COMPLETED" && p.dueDate && p.completedAt);
  const projectsOnTime = evalProjects.filter((p) => p.completedAt!.getTime() <= p.dueDate!.getTime() + 86399999).length;
  const wonInRange = input.opportunities.filter((o) => o.status === "WON" && inRange(o.updatedAt, input.currentRange));
  const avgSalesCycleDays =
    wonInRange.length > 0
      ? Math.round(
          (wonInRange.reduce((acc, o) => acc + Math.max(0, o.updatedAt.getTime() - o.createdAt.getTime()), 0) /
            wonInRange.length /
            86400000) *
            10,
        ) / 10
      : 0;

  return {
    periodComparison: {
      previousAvailable: Boolean(input.previousRange),
      previousLabel: input.previousRange?.label ?? null,
      receivedCents: {
        current: cur.receivedCents,
        previous: prev.receivedCents,
        deltaPercent: input.previousRange ? computeBigIntDeltaPercent(cur.receivedCents, prev.receivedCents) : null,
      },
      contractedCents: {
        current: cur.contractedCents,
        previous: prev.contractedCents,
        deltaPercent: input.previousRange ? computeBigIntDeltaPercent(cur.contractedCents, prev.contractedCents) : null,
      },
      netCashCents: {
        current: cur.netCashCents,
        previous: prev.netCashCents,
        deltaPercent: input.previousRange ? computeBigIntDeltaPercent(cur.netCashCents, prev.netCashCents) : null,
      },
      leadsCount: { current: cur.leadsCount, previous: prev.leadsCount, deltaValue: cur.leadsCount - prev.leadsCount },
      winRatePercent: {
        current: cur.winRatePercent,
        previous: prev.winRatePercent,
        deltaValue: Math.round((cur.winRatePercent - prev.winRatePercent) * 10) / 10,
      },
      tasksDone: { current: cur.tasksDone, previous: prev.tasksDone, deltaValue: cur.tasksDone - prev.tasksDone },
    },
    recurring: { mrrCents, arrCents: mrrCents * 12n, activeRecurringContracts },
    cashForecast,
    clientProfitability: computeClientProfitability({ projectMap, contracts: input.contracts, paidByContract, expenses: input.expenses }),
    serviceProfitability: computeServiceProfitability({ projects: input.projects, projectMap, contracts: input.contracts, expenses: input.expenses }),
    sla: {
      tasksEvaluated: evalTasks.length,
      tasksOnTime,
      taskOnTimePercent: evalTasks.length > 0 ? Math.round((tasksOnTime / evalTasks.length) * 1000) / 10 : 0,
      projectsEvaluated: evalProjects.length,
      projectsOnTime,
      projectOnTimePercent: evalProjects.length > 0 ? Math.round((projectsOnTime / evalProjects.length) * 1000) / 10 : 0,
      avgSalesCycleDays,
    },
  };
}
