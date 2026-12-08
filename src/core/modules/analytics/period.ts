export type DashboardPeriodKey = "month" | "30d" | "90d" | "all";

export interface PeriodRange {
  key: DashboardPeriodKey;
  label: string;
  start: Date | null;
  end: Date;
}

export const DASHBOARD_PERIOD_OPTIONS: ReadonlyArray<{
  key: DashboardPeriodKey;
  label: string;
}> = [
  { key: "month", label: "Mes atual" },
  { key: "30d", label: "30 dias" },
  { key: "90d", label: "90 dias" },
  { key: "all", label: "Todo periodo" },
];

export function parseDashboardPeriod(raw?: string | null): DashboardPeriodKey {
  if (raw === "month" || raw === "30d" || raw === "90d" || raw === "all") {
    return raw;
  }
  return "month";
}

export function resolvePeriodRange(
  period: DashboardPeriodKey,
  now = new Date(),
): PeriodRange {
  const end = now;
  if (period === "all") {
    return { key: "all", label: "Todo periodo", start: null, end };
  }

  if (period === "month") {
    const start = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0),
    );
    return { key: "month", label: "Mes atual", start, end };
  }

  const days = period === "30d" ? 30 : 90;
  const start = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  return {
    key: period,
    label: period === "30d" ? "Ultimos 30 dias" : "Ultimos 90 dias",
    start,
    end,
  };
}

export function resolvePreviousPeriodRange(
  period: DashboardPeriodKey,
  now = new Date(),
): PeriodRange | null {
  if (period === "all") {
    return null;
  }

  if (period === "month") {
    const startOfCurrentMonth = Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      1,
      0,
      0,
      0,
      0,
    );
    const startOfPrevMonth = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1, 0, 0, 0, 0),
    );
    const endOfPrevMonth = new Date(startOfCurrentMonth - 1);
    return {
      key: "month",
      label: "Mes anterior",
      start: startOfPrevMonth,
      end: endOfPrevMonth,
    };
  }

  const days = period === "30d" ? 30 : 90;
  const spanMs = days * 24 * 60 * 60 * 1000;
  const end = new Date(now.getTime() - spanMs);
  const start = new Date(end.getTime() - spanMs);
  return {
    key: period,
    label: period === "30d" ? "30 dias anteriores" : "90 dias anteriores",
    start,
    end,
  };
}
