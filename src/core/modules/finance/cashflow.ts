import type { InstallmentStatusDto } from "@/core/ui/modules/finance/finance-types";

export interface MonthlyCashflowRow {
  month: string;
  realizedInflowCents: bigint;
  expectedInflowCents: bigint;
  realizedOutflowCents: bigint;
  expectedOutflowCents: bigint;
  realizedNetCents: bigint;
  projectedNetCents: bigint;
  cumulativeNetCents: bigint;
}

export interface ProjectMarginRow {
  projectId: string;
  projectName: string;
  clientName: string;
  status: string;
  contractedCents: bigint;
  receivedCents: bigint;
  expensesCents: bigint;
  marginCents: bigint;
  marginPercent: number;
}

export interface CategorySummaryRow {
  categoryId: string;
  categoryName: string;
  type: "INCOME" | "EXPENSE";
  plannedCents: bigint;
  realizedCents: bigint;
}

function monthKeyUtc(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

export function computeMonthlyCashflow(input: {
  transactions: ReadonlyArray<{
    type: "INFLOW" | "OUTFLOW";
    amountCents: bigint;
    occurredAt: Date;
  }>;
  installments: ReadonlyArray<{
    amountCents: bigint;
    paidCents: bigint;
    dueDate: Date;
    status: InstallmentStatusDto;
  }>;
  expenses: ReadonlyArray<{
    amountCents: bigint;
    dueDate: Date;
    status: InstallmentStatusDto;
  }>;
}): MonthlyCashflowRow[] {
  const map = new Map<
    string,
    {
      realizedInflowCents: bigint;
      expectedInflowCents: bigint;
      realizedOutflowCents: bigint;
      expectedOutflowCents: bigint;
    }
  >();

  const ensure = (month: string) => {
    const existing = map.get(month);
    if (existing) return existing;
    const created = {
      realizedInflowCents: 0n,
      expectedInflowCents: 0n,
      realizedOutflowCents: 0n,
      expectedOutflowCents: 0n,
    };
    map.set(month, created);
    return created;
  };

  for (const tx of input.transactions) {
    const bucket = ensure(monthKeyUtc(tx.occurredAt));
    if (tx.type === "INFLOW") {
      bucket.realizedInflowCents += tx.amountCents;
    } else {
      bucket.realizedOutflowCents += tx.amountCents;
    }
  }

  for (const inst of input.installments) {
    if (inst.status === "CANCELED" || inst.status === "PAID") continue;
    const open = inst.amountCents - inst.paidCents;
    if (open > 0n) {
      ensure(monthKeyUtc(inst.dueDate)).expectedInflowCents += open;
    }
  }

  for (const exp of input.expenses) {
    if (exp.status === "CANCELED" || exp.status === "PAID") continue;
    ensure(monthKeyUtc(exp.dueDate)).expectedOutflowCents += exp.amountCents;
  }

  const months = Array.from(map.keys()).sort();
  let cumulativeNetCents = 0n;

  return months.map((month) => {
    const bucket = map.get(month)!;
    const realizedNetCents =
      bucket.realizedInflowCents - bucket.realizedOutflowCents;
    const projectedNetCents =
      bucket.realizedInflowCents +
      bucket.expectedInflowCents -
      (bucket.realizedOutflowCents + bucket.expectedOutflowCents);
    cumulativeNetCents += realizedNetCents;

    return {
      month,
      ...bucket,
      realizedNetCents,
      projectedNetCents,
      cumulativeNetCents,
    };
  });
}

export function computeProjectMargins(input: {
  projects: ReadonlyArray<{
    id: string;
    name: string;
    status: string;
    clientName: string;
  }>;
  contracts: ReadonlyArray<{
    id: string;
    projectId: string | null;
    totalCents: bigint;
  }>;
  installments: ReadonlyArray<{
    contractId: string;
    paidCents: bigint;
    status: InstallmentStatusDto;
  }>;
  expenses: ReadonlyArray<{
    projectId: string | null;
    amountCents: bigint;
    status: InstallmentStatusDto;
  }>;
}): ProjectMarginRow[] {
  const paidByContract = new Map<string, bigint>();
  for (const inst of input.installments) {
    if (inst.status === "CANCELED") continue;
    paidByContract.set(
      inst.contractId,
      (paidByContract.get(inst.contractId) ?? 0n) + inst.paidCents,
    );
  }

  return input.projects.map((project) => {
    let contractedCents = 0n;
    let receivedCents = 0n;
    for (const c of input.contracts) {
      if (c.projectId === project.id) {
        contractedCents += c.totalCents;
        receivedCents += paidByContract.get(c.id) ?? 0n;
      }
    }

    let expensesCents = 0n;
    for (const exp of input.expenses) {
      if (exp.projectId === project.id && exp.status !== "CANCELED") {
        expensesCents += exp.amountCents;
      }
    }

    const marginCents = contractedCents - expensesCents;
    const marginPercent =
      contractedCents > 0n
        ? Number((marginCents * 1000n) / contractedCents) / 10
        : 0;

    return {
      projectId: project.id,
      projectName: project.name,
      clientName: project.clientName,
      status: project.status,
      contractedCents,
      receivedCents,
      expensesCents,
      marginCents,
      marginPercent,
    };
  });
}

export function computeCategorySummary(input: {
  installments: ReadonlyArray<{
    categoryId: string | null;
    categoryName: string | null;
    amountCents: bigint;
    paidCents: bigint;
    status: InstallmentStatusDto;
  }>;
  expenses: ReadonlyArray<{
    categoryId: string | null;
    categoryName: string | null;
    amountCents: bigint;
    status: InstallmentStatusDto;
  }>;
}): CategorySummaryRow[] {
  const map = new Map<string, CategorySummaryRow>();

  for (const inst of input.installments) {
    if (inst.status === "CANCELED") continue;
    const id = inst.categoryId ?? "uncategorized_income";
    const key = `INCOME:${id}`;
    const existing = map.get(key) ?? {
      categoryId: id,
      categoryName: inst.categoryName ?? "Receitas sem categoria",
      type: "INCOME" as const,
      plannedCents: 0n,
      realizedCents: 0n,
    };
    existing.plannedCents += inst.amountCents;
    existing.realizedCents += inst.paidCents;
    map.set(key, existing);
  }

  for (const exp of input.expenses) {
    if (exp.status === "CANCELED") continue;
    const id = exp.categoryId ?? "uncategorized_expense";
    const key = `EXPENSE:${id}`;
    const existing = map.get(key) ?? {
      categoryId: id,
      categoryName: exp.categoryName ?? "Despesas sem categoria",
      type: "EXPENSE" as const,
      plannedCents: 0n,
      realizedCents: 0n,
    };
    existing.plannedCents += exp.amountCents;
    if (exp.status === "PAID") {
      existing.realizedCents += exp.amountCents;
    }
    map.set(key, existing);
  }

  return Array.from(map.values()).sort((a, b) =>
    a.type === b.type
      ? a.categoryName.localeCompare(b.categoryName)
      : a.type.localeCompare(b.type),
  );
}
