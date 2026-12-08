import { describe, expect, it } from "vitest";
import {
  buildOpportunityWonIdempotencyKey,
  buildOverdueIdempotencyKey,
} from "@/core/modules/automations/automations.schemas";
import {
  assertPublicPagesWithinQuota,
  countDeclaredPublicPages,
} from "@/core/modules/public-pages/landing-resolver";
import { buildCsvUtf8Bom } from "@/core/modules/reports/reports.calculator";

describe("Phase 3 Wave 2 pure logic", () => {
  it("enforces publicPages quota across essential and management plans", () => {
    expect(countDeclaredPublicPages(2, false)).toBe(1);
    expect(countDeclaredPublicPages(2, true)).toBe(4);

    expect(() =>
      assertPublicPagesWithinQuota("essential", {}, [], 0),
    ).not.toThrow();

    expect(() =>
      assertPublicPagesWithinQuota("management", {}, [], 3),
    ).not.toThrow();

    expect(() =>
      assertPublicPagesWithinQuota("management", {}, [], 4),
    ).toThrow(/Limite contratual atingido/);
  });

  it("builds UTF-8 BOM CSV escaping delimiters, quotes, and preventing formula injection", () => {
    const csv = buildCsvUtf8Bom(
      ["Nome", "Observacao", "Valor"],
      [
        ["Cliente A", "Sem;problema", 100],
        ["=SUM(A1:A2)", '+1+1 "teste"', "-50"],
      ],
    );

    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain('"Sem;problema"');
    expect(csv).toContain("'=SUM(A1:A2)");
    expect(csv).toContain("\"'+" + '1+1 ""teste"""');
    expect(csv).toContain("'-50");
  });

  it("generates deterministic idempotency keys for automations", () => {
    const overdueKey = buildOverdueIdempotencyKey(
      "org_1",
      "rule_1",
      "inst_1",
      new Date("2026-12-08T11:00:00.000Z"),
    );
    expect(overdueKey).toBe("auto:overdue:org_1:rule_1:inst_1:2026-12-08");

    expect(
      buildOpportunityWonIdempotencyKey("org_1", "rule_2", "opp_9"),
    ).toBe("auto:opp-won:org_1:rule_2:opp_9");
  });
});
