import { describe, expect, it } from "vitest";
import {
  extractMaxProposalSeqForYear,
  formatProposalCode,
} from "@/core/modules/crm/proposals.schemas";
import {
  computeCategorySummary,
  computeMonthlyCashflow,
  computeProjectMargins,
} from "@/core/modules/finance/cashflow";
import { CreateContractSchema } from "@/core/modules/finance/finance.schemas";
import { addDaysUtc } from "@/core/modules/operations/projects.schemas";

describe("Phase 3 Wave 1 pure domain logic", () => {
  it("computes monthly cashflow with exact BigInt realized vs expected and cumulative net", () => {
    const rows = computeMonthlyCashflow({
      transactions: [
        {
          type: "INFLOW",
          amountCents: 150000n,
          occurredAt: new Date("2026-12-05T12:00:00.000Z"),
        },
        {
          type: "OUTFLOW",
          amountCents: 40000n,
          occurredAt: new Date("2026-12-10T12:00:00.000Z"),
        },
      ],
      installments: [
        {
          amountCents: 200000n,
          paidCents: 150000n,
          dueDate: new Date("2026-12-20T00:00:00.000Z"),
          status: "PARTIAL",
        },
        {
          amountCents: 100000n,
          paidCents: 0n,
          dueDate: new Date("2027-01-15T00:00:00.000Z"),
          status: "SCHEDULED",
        },
        {
          amountCents: 99999n,
          paidCents: 0n,
          dueDate: new Date("2026-12-25T00:00:00.000Z"),
          status: "CANCELED",
        },
      ],
      expenses: [
        {
          amountCents: 25000n,
          dueDate: new Date("2027-01-10T00:00:00.000Z"),
          status: "SCHEDULED",
        },
      ],
    });

    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      month: "2026-12",
      realizedInflowCents: 150000n,
      expectedInflowCents: 50000n,
      realizedOutflowCents: 40000n,
      expectedOutflowCents: 0n,
      realizedNetCents: 110000n,
      projectedNetCents: 160000n,
      cumulativeNetCents: 110000n,
    });
    expect(rows[1]).toMatchObject({
      month: "2027-01",
      realizedInflowCents: 0n,
      expectedInflowCents: 100000n,
      realizedOutflowCents: 0n,
      expectedOutflowCents: 25000n,
      realizedNetCents: 0n,
      projectedNetCents: 75000n,
      cumulativeNetCents: 110000n,
    });
  });

  it("computes project margins and category summary excluding canceled items", () => {
    const margins = computeProjectMargins({
      projects: [
        {
          id: "p1",
          name: "Site Institucional",
          status: "IN_PROGRESS",
          clientName: "Acme",
        },
      ],
      contracts: [
        { id: "c1", projectId: "p1", totalCents: 1000000n },
        { id: "c2", projectId: null, totalCents: 500000n },
      ],
      installments: [
        { contractId: "c1", paidCents: 400000n, status: "PARTIAL" },
        { contractId: "c1", paidCents: 9999n, status: "CANCELED" },
      ],
      expenses: [
        { projectId: "p1", amountCents: 250000n, status: "PAID" },
        { projectId: "p1", amountCents: 100000n, status: "CANCELED" },
      ],
    });

    expect(margins[0]).toMatchObject({
      projectId: "p1",
      contractedCents: 1000000n,
      receivedCents: 400000n,
      expensesCents: 250000n,
      marginCents: 750000n,
      marginPercent: 75,
    });

    const categories = computeCategorySummary({
      installments: [
        {
          categoryId: "cat1",
          categoryName: "Fee Mensal",
          amountCents: 300000n,
          paidCents: 150000n,
          status: "PARTIAL",
        },
      ],
      expenses: [
        {
          categoryId: "cat2",
          categoryName: "Infra",
          amountCents: 50000n,
          status: "PAID",
        },
      ],
    });

    expect(categories).toHaveLength(2);
    expect(categories[0]).toMatchObject({
      type: "EXPENSE",
      plannedCents: 50000n,
      realizedCents: 50000n,
    });
    expect(categories[1]).toMatchObject({
      type: "INCOME",
      plannedCents: 300000n,
      realizedCents: 150000n,
    });
  });

  it("formats sequential proposal codes and calculates relative template task dates across year boundary", () => {
    const maxSeq = extractMaxProposalSeqForYear(
      ["PROP-2025-099", "PROP-2026-001", "PROP-2026-004"],
      2026,
    );
    expect(maxSeq).toBe(4);
    expect(formatProposalCode(2026, maxSeq + 1)).toBe("PROP-2026-005");

    const due = addDaysUtc(new Date("2026-12-28T00:00:00.000Z"), 7);
    expect(due.toISOString()).toBe("2027-01-04T00:00:00.000Z");
  });

  it("validates billingMode and optional projectId in CreateContractSchema", () => {
    const parsed = CreateContractSchema.parse({
      clientId: "cli_1",
      projectId: "proj_1",
      title: "Gestao Mensal",
      totalBrl: "2500,00",
      billingMode: "monthly_recurring",
      installmentsCount: 6,
      firstDueDate: "2026-12-15",
    });

    expect(parsed.billingMode).toBe("monthly_recurring");
    expect(parsed.projectId).toBe("proj_1");
    expect(parsed.installmentsCount).toBe(6);
  });
});
