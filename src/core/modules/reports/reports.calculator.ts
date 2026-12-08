import {
  computeCategorySummary,
  computeMonthlyCashflow,
  computeProjectMargins,
  type CategorySummaryRow,
  type MonthlyCashflowRow,
  type ProjectMarginRow,
} from "@/core/modules/finance/cashflow";
import {
  computeFinancialSnapshot,
  type FinancialSnapshot,
} from "@/core/modules/finance/money";
import type { InstallmentStatusDto } from "@/core/ui/modules/finance/finance-types";

const FORMULA_PREFIX = /^[=+\-@\t\r]/;

function sanitizeCsvCell(
  raw: string | number | bigint | null | undefined,
): string {
  if (raw === null || raw === undefined) return "";
  let str = typeof raw === "bigint" ? raw.toString() : String(raw);
  if (FORMULA_PREFIX.test(str)) {
    str = `'${str}`;
  }
  if (/[;"\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvUtf8Bom(
  headers: readonly string[],
  rows: ReadonlyArray<readonly (string | number | bigint | null | undefined)[]>,
): string {
  const lines = [
    headers.map(sanitizeCsvCell).join(";"),
    ...rows.map((row) => row.map(sanitizeCsvCell).join(";")),
  ];
  return `\uFEFF${lines.join("\r\n")}`;
}

export interface ExecutiveReportData {
  commercial: {
    leadsCount: number;
    convertedLeadsCount: number;
    leadConversionPercent: number;
    openOpportunities: number;
    wonOpportunities: number;
    lostOpportunities: number;
    winRatePercent: number;
    wonValueCents: bigint;
    averageTicketCents: bigint;
    proposalsTotal: number;
    proposalsAccepted: number;
    lossReasons: Array<{ reason: string; count: number }>;
  };
  operations: {
    projectsByStatus: Array<{ status: string; count: number }>;
    tasksDone: number;
    tasksOpen: number;
    tasksOverdue: number;
    memberWorkload: Array<{
      name: string;
      openTasks: number;
      overdueTasks: number;
      doneTasks: number;
    }>;
  };
  finance: {
    snapshot: FinancialSnapshot;
    monthlyCashflow: MonthlyCashflowRow[];
    projectMargins: ProjectMarginRow[];
    categorySummary: CategorySummaryRow[];
  };
}

export function computeExecutiveReport(input: {
  now: Date;
  leads: ReadonlyArray<{ status: string }>;
  opportunities: ReadonlyArray<{
    status: string;
    estimatedCents: bigint;
    lossReason: string | null;
  }>;
  proposals: ReadonlyArray<{ status: string }>;
  projects: ReadonlyArray<{
    id: string;
    name: string;
    status: string;
    clientName: string;
  }>;
  tasks: ReadonlyArray<{
    status: string;
    dueDate: Date | null;
    assigneeName: string | null;
  }>;
  contracts: ReadonlyArray<{
    id: string;
    projectId: string | null;
    totalCents: bigint;
  }>;
  installments: ReadonlyArray<{
    contractId: string;
    categoryId: string | null;
    categoryName: string | null;
    amountCents: bigint;
    paidCents: bigint;
    dueDate: Date;
    status: InstallmentStatusDto;
  }>;
  expenses: ReadonlyArray<{
    projectId: string | null;
    categoryId: string | null;
    categoryName: string | null;
    amountCents: bigint;
    dueDate: Date;
    status: InstallmentStatusDto;
  }>;
  transactions: ReadonlyArray<{
    type: "INFLOW" | "OUTFLOW";
    amountCents: bigint;
    occurredAt: Date;
  }>;
}): ExecutiveReportData {
  const leadsCount = input.leads.length;
  const convertedLeadsCount = input.leads.filter(
    (l) => l.status === "CONVERTED",
  ).length;
  const leadConversionPercent =
    leadsCount > 0 ? Math.round((convertedLeadsCount / leadsCount) * 1000) / 10 : 0;

  const openOpportunities = input.opportunities.filter(
    (o) => o.status === "OPEN",
  ).length;
  const wonList = input.opportunities.filter((o) => o.status === "WON");
  const lostList = input.opportunities.filter((o) => o.status === "LOST");
  const decided = wonList.length + lostList.length;
  const winRatePercent =
    decided > 0 ? Math.round((wonList.length / decided) * 1000) / 10 : 0;
  const wonValueCents = wonList.reduce((a, o) => a + o.estimatedCents, 0n);
  const averageTicketCents =
    wonList.length > 0 ? wonValueCents / BigInt(wonList.length) : 0n;

  const lossMap = new Map<string, number>();
  for (const opp of lostList) {
    const key = opp.lossReason?.trim() || "Nao informado";
    lossMap.set(key, (lossMap.get(key) ?? 0) + 1);
  }
  const lossReasons = Array.from(lossMap.entries())
    .map(([reason, count]) => ({ reason, count }))
    .sort((a, b) => b.count - a.count);

  const projectStatusMap = new Map<string, number>();
  for (const proj of input.projects) {
    projectStatusMap.set(proj.status, (projectStatusMap.get(proj.status) ?? 0) + 1);
  }

  const startOfToday = new Date(
    Date.UTC(
      input.now.getUTCFullYear(),
      input.now.getUTCMonth(),
      input.now.getUTCDate(),
    ),
  );

  let tasksDone = 0;
  let tasksOpen = 0;
  let tasksOverdue = 0;
  const workloadMap = new Map<
    string,
    { openTasks: number; overdueTasks: number; doneTasks: number }
  >();

  for (const task of input.tasks) {
    const memberKey = task.assigneeName ?? "Nao atribuido";
    const row = workloadMap.get(memberKey) ?? {
      openTasks: 0,
      overdueTasks: 0,
      doneTasks: 0,
    };
    if (task.status === "DONE") {
      tasksDone += 1;
      row.doneTasks += 1;
    } else {
      tasksOpen += 1;
      row.openTasks += 1;
      if (task.dueDate !== null && task.dueDate < startOfToday) {
        tasksOverdue += 1;
        row.overdueTasks += 1;
      }
    }
    workloadMap.set(memberKey, row);
  }

  return {
    commercial: {
      leadsCount,
      convertedLeadsCount,
      leadConversionPercent,
      openOpportunities,
      wonOpportunities: wonList.length,
      lostOpportunities: lostList.length,
      winRatePercent,
      wonValueCents,
      averageTicketCents,
      proposalsTotal: input.proposals.length,
      proposalsAccepted: input.proposals.filter((p) => p.status === "ACCEPTED")
        .length,
      lossReasons,
    },
    operations: {
      projectsByStatus: Array.from(projectStatusMap.entries()).map(
        ([status, count]) => ({ status, count }),
      ),
      tasksDone,
      tasksOpen,
      tasksOverdue,
      memberWorkload: Array.from(workloadMap.entries()).map(([name, counts]) => ({
        name,
        ...counts,
      })),
    },
    finance: {
      snapshot: computeFinancialSnapshot({
        contracts: input.contracts,
        installments: input.installments,
        transactions: input.transactions,
        expenses: input.expenses,
      }),
      monthlyCashflow: computeMonthlyCashflow({
        transactions: input.transactions,
        installments: input.installments,
        expenses: input.expenses,
      }),
      projectMargins: computeProjectMargins({
        projects: input.projects,
        contracts: input.contracts,
        installments: input.installments,
        expenses: input.expenses,
      }),
      categorySummary: computeCategorySummary({
        installments: input.installments,
        expenses: input.expenses,
      }),
    },
  };
}
