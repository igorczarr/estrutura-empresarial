import { AppError } from "@/core/errors/app-error";

export function cents(value: number | bigint): bigint {
  if (typeof value === "bigint") {
    return value;
  }
  if (!Number.isSafeInteger(value)) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Valor monetario em centavos deve ser inteiro seguro (sem floats).",
    );
  }
  return BigInt(value);
}

export function parseBrlToCents(raw: string): bigint {
  const cleaned = raw.trim().replace(/^R\$\s*/i, "").replace(/\s+/g, "");
  if (!cleaned) {
    throw new AppError("VALIDATION_ERROR", "Valor monetario vazio.");
  }

  // Aceita "1.234,56", "1234,56", "1234.56" ou inteiro "1234"
  const brMatch = /^(-?)(\d{1,3}(?:\.\d{3})*|\d+),(\d{2})$/.exec(cleaned);
  if (brMatch) {
    const sign = brMatch[1] === "-" ? -1n : 1n;
    const whole = (brMatch[2] ?? "0").replace(/\./g, "");
    const frac = brMatch[3] ?? "00";
    return sign * (BigInt(whole) * 100n + BigInt(frac));
  }

  const dotMatch = /^(-?)(\d+)(?:\.(\d{1,2}))?$/.exec(cleaned);
  if (dotMatch) {
    const sign = dotMatch[1] === "-" ? -1n : 1n;
    const whole = dotMatch[2] ?? "0";
    const frac = (dotMatch[3] ?? "").padEnd(2, "0");
    return sign * (BigInt(whole) * 100n + BigInt(frac));
  }

  throw new AppError(
    "VALIDATION_ERROR",
    `Formato monetario invalido: "${raw}".`,
  );
}

export function formatCents(
  amountCents: bigint | number,
  currency = "BRL",
): string {
  const numeric = Number(amountCents) / 100;
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numeric);
}

export function addCents(...values: readonly bigint[]): bigint {
  return values.reduce((acc, current) => acc + current, 0n);
}

export function subtractCents(a: bigint, b: bigint): bigint {
  return a - b;
}

export function splitInstallments(totalCents: bigint, count: number): bigint[] {
  if (!Number.isInteger(count) || count <= 0) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Numero de parcelas deve ser um inteiro positivo.",
    );
  }
  if (totalCents < 0n) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Valor total para parcelamento nao pode ser negativo.",
    );
  }

  const divisor = BigInt(count);
  const base = totalCents / divisor;
  const remainder = totalCents % divisor;

  return Array.from({ length: count }, (_, index) =>
    index === 0 ? base + remainder : base,
  );
}

export interface FinancialSnapshotInput {
  contracts: ReadonlyArray<{ totalCents: bigint }>;
  installments: ReadonlyArray<{
    amountCents: bigint;
    paidCents: bigint;
    status: "SCHEDULED" | "BILLED" | "PARTIAL" | "PAID" | "OVERDUE" | "CANCELED";
  }>;
  transactions: ReadonlyArray<{
    type: "INFLOW" | "OUTFLOW";
    amountCents: bigint;
  }>;
  expenses: ReadonlyArray<{
    amountCents: bigint;
    status: "SCHEDULED" | "BILLED" | "PARTIAL" | "PAID" | "OVERDUE" | "CANCELED";
  }>;
}

export interface FinancialSnapshot {
  contractedCents: bigint;
  billedCents: bigint;
  receivedCents: bigint;
  pendingCents: bigint;
  overdueCents: bigint;
  expensesCents: bigint;
  netCashCents: bigint;
}

export function computeFinancialSnapshot(
  input: FinancialSnapshotInput,
): FinancialSnapshot {
  let contractedCents = 0n;
  for (const contract of input.contracts) {
    contractedCents += contract.totalCents;
  }

  let billedCents = 0n;
  let pendingCents = 0n;
  let overdueCents = 0n;
  for (const inst of input.installments) {
    if (inst.status === "CANCELED") continue;
    if (inst.status !== "SCHEDULED") {
      billedCents += inst.amountCents;
    }
    const open = inst.amountCents - inst.paidCents;
    if (open > 0n) {
      pendingCents += open;
      if (inst.status === "OVERDUE") {
        overdueCents += open;
      }
    }
  }

  let receivedCents = 0n;
  let outflowCents = 0n;
  for (const tx of input.transactions) {
    if (tx.type === "INFLOW") {
      receivedCents += tx.amountCents;
    } else {
      outflowCents += tx.amountCents;
    }
  }

  let expensesCents = 0n;
  for (const exp of input.expenses) {
    if (exp.status !== "CANCELED") {
      expensesCents += exp.amountCents;
    }
  }

  return {
    contractedCents,
    billedCents,
    receivedCents,
    pendingCents,
    overdueCents,
    expensesCents,
    netCashCents: receivedCents - outflowCents,
  };
}
