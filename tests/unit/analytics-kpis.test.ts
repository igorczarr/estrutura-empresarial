import { describe, expect, it } from "vitest";
import { computeExecutiveKpis } from "@/core/modules/analytics/executive-kpis";
import {
  parseDashboardPeriod,
  resolvePeriodRange,
} from "@/core/modules/analytics/period";
import {
  addMonthsClamped,
  effectiveInstallmentStatus,
} from "@/core/modules/finance/installment-status";

describe("Analytics Period & Executive KPIs (Pure BigInt)", () => {
  it("resolvePeriodRange calcula corretamente month, 30d, 90d e all", () => {
    const now = new Date("2026-12-15T15:00:00.000Z");
    expect(parseDashboardPeriod("invalid")).toBe("month");

    const month = resolvePeriodRange("month", now);
    expect(month.start?.toISOString()).toBe("2026-12-01T00:00:00.000Z");

    const thirty = resolvePeriodRange("30d", now);
    expect(thirty.start?.toISOString()).toBe("2026-11-15T15:00:00.000Z");

    const ninety = resolvePeriodRange("90d", now);
    expect(ninety.start?.toISOString()).toBe("2026-09-16T15:00:00.000Z");

    const all = resolvePeriodRange("all", now);
    expect(all.start).toBeNull();
  });

  it("effectiveInstallmentStatus detecta atraso e addMonthsClamped ajusta fim de mes", () => {
    const now = new Date("2026-03-10T12:00:00.000Z");
    expect(
      effectiveInstallmentStatus(
        {
          status: "BILLED",
          dueDate: new Date("2026-03-09T12:00:00.000Z"),
          amountCents: 50000n,
          paidCents: 10000n,
        },
        now,
      ),
    ).toBe("OVERDUE");

    expect(
      effectiveInstallmentStatus(
        {
          status: "PARTIAL",
          dueDate: new Date("2026-03-10T12:00:00.000Z"),
          amountCents: 50000n,
          paidCents: 50000n,
        },
        now,
      ),
    ).toBe("PAID");

    const jan31 = new Date("2026-01-31T12:00:00.000Z");
    expect(addMonthsClamped(jan31, 1).toISOString().slice(0, 10)).toBe(
      "2026-02-28",
    );
  });

  it("computeExecutiveKpis agrega financeiro, comercial e operacao sem float", () => {
    const now = new Date("2026-12-15T12:00:00.000Z");
    const range = resolvePeriodRange("month", now);

    const kpis = computeExecutiveKpis({
      range,
      now,
      contracts: [
        { totalCents: 100000n, createdAt: new Date("2026-12-05T10:00:00.000Z") },
        { totalCents: 500000n, createdAt: new Date("2026-10-05T10:00:00.000Z") },
      ],
      installments: [
        {
          amountCents: 50000n,
          paidCents: 50000n,
          dueDate: new Date("2026-12-06T12:00:00.000Z"),
          status: "PAID",
        },
        {
          amountCents: 50000n,
          paidCents: 10000n,
          dueDate: new Date("2026-12-01T12:00:00.000Z"),
          status: "PARTIAL",
        },
      ],
      transactions: [
        {
          type: "INFLOW",
          amountCents: 60000n,
          occurredAt: new Date("2026-12-06T12:00:00.000Z"),
        },
        {
          type: "OUTFLOW",
          amountCents: 15000n,
          occurredAt: new Date("2026-12-08T12:00:00.000Z"),
        },
      ],
      expenses: [
        {
          amountCents: 15000n,
          dueDate: new Date("2026-12-08T12:00:00.000Z"),
          status: "PAID",
          createdAt: new Date("2026-12-02T12:00:00.000Z"),
        },
      ],
      leads: [
        { status: "CONVERTED", createdAt: new Date("2026-12-03T12:00:00.000Z") },
        { status: "NEW", createdAt: new Date("2026-12-04T12:00:00.000Z") },
        { status: "QUALIFIED", createdAt: new Date("2026-11-10T12:00:00.000Z") },
      ],
      stages: [
        { id: "s1", name: "Novo Lead", position: 1, isWon: false, isLost: false },
        { id: "s2", name: "Ganho", position: 2, isWon: true, isLost: false },
      ],
      opportunities: [
        {
          stageId: "s1",
          status: "OPEN",
          estimatedCents: 350000n,
          updatedAt: new Date("2026-12-05T12:00:00.000Z"),
        },
        {
          stageId: "s2",
          status: "WON",
          estimatedCents: 100000n,
          updatedAt: new Date("2026-12-06T12:00:00.000Z"),
        },
      ],
      activeClientsCount: 4,
      tasks: [
        {
          status: "TODO",
          dueDate: new Date("2026-12-10T12:00:00.000Z"),
          completedAt: null,
        },
        {
          status: "DONE",
          dueDate: new Date("2026-12-09T12:00:00.000Z"),
          completedAt: new Date("2026-12-09T14:00:00.000Z"),
        },
      ],
    });

    expect(kpis.financial.contractedCents).toBe(100000n);
    expect(kpis.financial.receivedCents).toBe(60000n);
    expect(kpis.financial.pendingCents).toBe(40000n);
    expect(kpis.financial.overdueCents).toBe(40000n);
    expect(kpis.financial.netCashCents).toBe(45000n);

    expect(kpis.commercial.leadsInPeriod).toBe(2);
    expect(kpis.commercial.convertedLeadsInPeriod).toBe(1);
    expect(kpis.commercial.leadConversionRatePct).toBe(50);
    expect(kpis.commercial.openPipelineCents).toBe(350000n);
    expect(kpis.commercial.wonInPeriodCents).toBe(100000n);
    expect(kpis.commercial.pipelineByStage).toEqual([
      { stageId: "s1", stageName: "Novo Lead", count: 1, totalCents: 350000n },
    ]);

    expect(kpis.operations.openTasksCount).toBe(1);
    expect(kpis.operations.overdueTasksCount).toBe(1);
    expect(kpis.operations.completedTasksInPeriodCount).toBe(1);
  });
});
