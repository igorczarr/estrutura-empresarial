import type { InstallmentStatus } from "@prisma/client";

export function startOfUtcDay(date: Date): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
}

export function effectiveInstallmentStatus(
  item: {
    status: InstallmentStatus;
    dueDate: Date;
    amountCents: bigint;
    paidCents: bigint;
  },
  now = new Date(),
): InstallmentStatus {
  if (item.status === "CANCELED" || item.status === "PAID") {
    return item.status;
  }
  const open = item.amountCents - item.paidCents;
  if (open <= 0n) {
    return "PAID";
  }
  if (
    (item.status === "SCHEDULED" ||
      item.status === "BILLED" ||
      item.status === "PARTIAL") &&
    item.dueDate.getTime() < startOfUtcDay(now).getTime()
  ) {
    return "OVERDUE";
  }
  return item.status;
}

export function parseDateOnlyUtc(raw: string): Date {
  const datePart = raw.trim().slice(0, 10);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(datePart);
  if (!match) {
    const fallback = new Date(raw);
    if (Number.isNaN(fallback.getTime())) {
      throw new Error(`Data invalida: ${raw}`);
    }
    return fallback;
  }
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  return new Date(Date.UTC(year, month, day, 12, 0, 0));
}

export function addMonthsClamped(baseDate: Date, monthsToAdd: number): Date {
  const year = baseDate.getUTCFullYear();
  const month = baseDate.getUTCMonth() + monthsToAdd;
  const day = baseDate.getUTCDate();
  const lastDayOfTargetMonth = new Date(
    Date.UTC(year, month + 1, 0),
  ).getUTCDate();
  return new Date(
    Date.UTC(year, month, Math.min(day, lastDayOfTargetMonth), 12, 0, 0),
  );
}
