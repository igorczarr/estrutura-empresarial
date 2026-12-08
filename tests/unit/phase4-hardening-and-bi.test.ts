import { describe, expect, it } from "vitest";
import { escapeHtml } from "@/core/infra/email/templates/base-layout";
import {
  resolvePeriodRange,
  resolvePreviousPeriodRange,
} from "@/core/modules/analytics/period";
import { computeAdvancedBiReport } from "@/core/modules/reports/advanced-bi.calculator";

describe("Phase 4 Hardening & Advanced BI Pure Logic", () => {
  it("escapes HTML metacharacters against XSS/HTML injection in automation emails", () => {
    const dirty = `<script>alert("xss")</script> & 'empresa'`;
    expect(escapeHtml(dirty)).toBe(
      "&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt; &amp; &#39;empresa&#39;",
    );
  });

  it("resolves previous period ranges for month, 30d, 90d and returns null for all", () => {
    const now = new Date("2026-12-15T12:00:00.000Z");

    const prevMonth = resolvePreviousPeriodRange("month", now);
    expect(prevMonth?.start?.toISOString()).toBe("2026-11-01T00:00:00.000Z");
    expect(prevMonth?.end.toISOString()).toBe("2026-11-30T23:59:59.999Z");

    const prev30d = resolvePreviousPeriodRange("30d", now);
    expect(prev30d?.start?.toISOString()).toBe("2026-10-16T12:00:00.000Z");
    expect(prev30d?.end.toISOString()).toBe("2026-11-15T12:00:00.000Z");

    const prev90d = resolvePreviousPeriodRange("90d", now);
    expect(prev90d?.start?.toISOString()).toBe("2026-06-18T12:00:00.000Z");
    expect(prev90d?.end.toISOString()).toBe("2026-09-16T12:00:00.000Z");

    expect(resolvePreviousPeriodRange("all", now)).toBeNull();
  });

  it("computes Advanced BI deltas, MRR/ARR, 30/60/90d forecast, profitability and SLA in strict BigInt", () => {
    const now = new Date("2026-12-15T12:00:00.000Z");
    const currentRange = resolvePeriodRange("month", now);
    const previousRange = resolvePreviousPeriodRange("month", now);

    const bi = computeAdvancedBiReport({
      now,
      currentRange,
      previousRange,
      leads: [
        { createdAt: new Date("2026-12-02T10:00:00.000Z") },
        { createdAt: new Date("2026-12-03T10:00:00.000Z") },
        { createdAt: new Date("2026-11-10T10:00:00.000Z") },
      ],
      opportunities: [
        {
          status: "WON",
          createdAt: new Date("2026-12-01T00:00:00.000Z"),
          updatedAt: new Date("2026-12-11T00:00:00.000Z"),
        },
        {
          status: "LOST",
          createdAt: new Date("2026-11-01T00:00:00.000Z"),
          updatedAt: new Date("2026-11-15T00:00:00.000Z"),
        },
      ],
      projects: [
        {
          id: "proj_1",
          clientId: "cli_1",
          clientName: "Alpha",
          serviceId: "svc_rec",
          serviceName: "Fee Mensal",
          serviceIsRecurring: true,
          status: "COMPLETED",
          dueDate: new Date("2026-12-12T00:00:00.000Z"),
          completedAt: new Date("2026-12-11T12:00:00.000Z"),
        },
        {
          id: "proj_2",
          clientId: "cli_2",
          clientName: "Beta",
          serviceId: "svc_one",
          serviceName: "Site",
          serviceIsRecurring: false,
          status: "COMPLETED",
          dueDate: new Date("2026-12-10T00:00:00.000Z"),
          completedAt: new Date("2026-12-12T12:00:00.000Z"),
        },
      ],
      tasks: [
        {
          status: "DONE",
          dueDate: new Date("2026-12-10T00:00:00.000Z"),
          completedAt: new Date("2026-12-10T15:00:00.000Z"),
        },
        {
          status: "DONE",
          dueDate: new Date("2026-12-08T00:00:00.000Z"),
          completedAt: new Date("2026-12-12T10:00:00.000Z"),
        },
      ],
      contracts: [
        {
          id: "ctr_1",
          clientId: "cli_1",
          clientName: "Alpha",
          projectId: "proj_1",
          serviceId: "svc_rec",
          serviceName: "Fee Mensal",
          isRecurring: true,
          totalCents: 600000n,
          createdAt: new Date("2026-12-01T10:00:00.000Z"),
        },
        {
          id: "ctr_2",
          clientId: "cli_2",
          clientName: "Beta",
          projectId: "proj_2",
          serviceId: "svc_one",
          serviceName: "Site",
          isRecurring: false,
          totalCents: 200000n,
          createdAt: new Date("2026-11-10T10:00:00.000Z"),
        },
      ],
      installments: [
        {
          contractId: "ctr_1",
          amountCents: 100000n,
          paidCents: 100000n,
          dueDate: new Date("2026-12-05T00:00:00.000Z"),
          status: "PAID",
        },
        {
          contractId: "ctr_1",
          amountCents: 100000n,
          paidCents: 0n,
          dueDate: new Date("2026-12-25T00:00:00.000Z"),
          status: "SCHEDULED",
        },
        {
          contractId: "ctr_2",
          amountCents: 200000n,
          paidCents: 50000n,
          dueDate: new Date("2027-02-01T00:00:00.000Z"),
          status: "PARTIAL",
        },
      ],
      expenses: [
        {
          projectId: "proj_1",
          amountCents: 50000n,
          dueDate: new Date("2026-12-20T00:00:00.000Z"),
          status: "SCHEDULED",
        },
      ],
      transactions: [
        {
          type: "INFLOW",
          amountCents: 100000n,
          occurredAt: new Date("2026-12-05T10:00:00.000Z"),
        },
        {
          type: "INFLOW",
          amountCents: 50000n,
          occurredAt: new Date("2026-11-20T10:00:00.000Z"),
        },
      ],
    });

    expect(bi.periodComparison.previousAvailable).toBe(true);
    expect(bi.periodComparison.receivedCents.current).toBe(100000n);
    expect(bi.periodComparison.receivedCents.previous).toBe(50000n);
    expect(bi.periodComparison.receivedCents.deltaPercent).toBe(100);
    expect(bi.periodComparison.leadsCount.deltaValue).toBe(1);

    expect(bi.recurring.activeRecurringContracts).toBe(1);
    expect(bi.recurring.mrrCents).toBe(100000n);
    expect(bi.recurring.arrCents).toBe(1200000n);

    expect(bi.cashForecast[0]).toMatchObject({
      horizon: "30d",
      expectedInflowCents: 100000n,
      expectedOutflowCents: 50000n,
      projectedNetCents: 50000n,
    });
    expect(bi.cashForecast[1]).toMatchObject({
      horizon: "60d",
      expectedInflowCents: 250000n,
      expectedOutflowCents: 50000n,
      projectedNetCents: 200000n,
    });

    expect(bi.clientProfitability[0]).toMatchObject({
      clientId: "cli_1",
      contractedCents: 600000n,
      expensesCents: 50000n,
      marginCents: 550000n,
      revenueSharePercent: 75,
    });
    expect(bi.serviceProfitability[0]).toMatchObject({
      serviceId: "svc_rec",
      isRecurring: true,
      projectsCount: 1,
      marginCents: 550000n,
    });

    expect(bi.sla.tasksOnTime).toBe(1);
    expect(bi.sla.taskOnTimePercent).toBe(50);
    expect(bi.sla.projectsOnTime).toBe(1);
    expect(bi.sla.projectOnTimePercent).toBe(50);
    expect(bi.sla.avgSalesCycleDays).toBe(10);
  });
});
