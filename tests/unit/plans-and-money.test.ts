import { describe, expect, it } from "vitest";
import {
  PLAN_MODULES,
  assertQuota,
  hasModule,
  resolveActivePlan,
  resolveQuotas,
} from "@/core/config/plans";
import { getNichePreset, listNichePresets } from "@/core/config/presets";
import { buildThemeCssVariables } from "@/core/config/theme";
import {
  computeFinancialSnapshot,
  formatCents,
  parseBrlToCents,
  splitInstallments,
} from "@/core/modules/finance/money";
import { clientManifest } from "@/client";

describe("Plans & Quotas", () => {
  it("hierarquia de modulos respeita essential < management < intelligence", () => {
    expect(hasModule("essential", "crm_basic")).toBe(true);
    expect(hasModule("essential", "projects")).toBe(false);
    expect(hasModule("essential", "landing_pages")).toBe(false);

    expect(hasModule("management", "projects")).toBe(true);
    expect(hasModule("management", "landing_pages")).toBe(true);
    expect(hasModule("management", "client_portal")).toBe(false);

    expect(hasModule("intelligence", "client_portal")).toBe(true);
    expect(hasModule("intelligence", "advanced_bi")).toBe(true);
    expect(PLAN_MODULES.essential.length).toBeLessThan(
      PLAN_MODULES.management.length,
    );
    expect(PLAN_MODULES.management.length).toBeLessThan(
      PLAN_MODULES.intelligence.length,
    );
  });

  it("resolveActivePlan aceita override de ambiente e quotas customizadas", () => {
    const active = resolveActivePlan(clientManifest.plan, "intelligence");
    expect(active).toBe("intelligence");

    const quotas = resolveQuotas("essential", { users: 5 });
    expect(quotas.users).toBe(5);
    expect(quotas.forms).toBe(2);

    expect(() => assertQuota("forms", 2, 2, 1)).toThrow(/Limite contratual/);
  });
});

describe("Money & Financial Snapshot (Integer Cents)", () => {
  it("converte strings BRL para centavos exatos sem floats", () => {
    expect(parseBrlToCents("R$ 1.234,56")).toBe(123456n);
    expect(parseBrlToCents("99,90")).toBe(9990n);
    expect(parseBrlToCents("1500.5")).toBe(150050n);
    expect(formatCents(123456n)).toContain("1.234,56");
  });

  it("splitInstallments preserva soma exata em centavos", () => {
    const parts = splitInstallments(10000n, 3);
    expect(parts).toEqual([3334n, 3333n, 3333n]);
    const total = parts.reduce((acc, v) => acc + v, 0n);
    expect(total).toBe(10000n);
  });

  it("diferencia contratado, faturado, recebido, pendente, vencido e despesas", () => {
    const snap = computeFinancialSnapshot({
      contracts: [{ totalCents: 100000n }],
      installments: [
        { amountCents: 50000n, paidCents: 50000n, status: "PAID" },
        { amountCents: 25000n, paidCents: 0n, status: "OVERDUE" },
        { amountCents: 25000n, paidCents: 0n, status: "SCHEDULED" },
      ],
      transactions: [
        { type: "INFLOW", amountCents: 50000n },
        { type: "OUTFLOW", amountCents: 12000n },
      ],
      expenses: [{ amountCents: 12000n, status: "PAID" }],
    });

    expect(snap.contractedCents).toBe(100000n);
    expect(snap.billedCents).toBe(75000n);
    expect(snap.receivedCents).toBe(50000n);
    expect(snap.pendingCents).toBe(50000n);
    expect(snap.overdueCents).toBe(25000n);
    expect(snap.expensesCents).toBe(12000n);
    expect(snap.netCashCents).toBe(38000n);
  });
});

describe("Theme & Niche Presets", () => {
  it("compila CSS variables seguras a partir do brandConfig", () => {
    const vars = buildThemeCssVariables(clientManifest.brand);
    expect(vars["--brand-primary"]).toBe(clientManifest.brand.palette.primary);
    expect(vars["--brand-radius"]).toBe("8px");
  });

  it("disponibiliza os 3 presets de nicho completos", () => {
    const presets = listNichePresets();
    expect(presets).toHaveLength(3);
    for (const preset of presets) {
      const loaded = getNichePreset(preset.id);
      expect(loaded.pipelineStages.length).toBeGreaterThanOrEqual(4);
      expect(loaded.financialCategories.length).toBeGreaterThanOrEqual(4);
      expect(loaded.services.length).toBeGreaterThanOrEqual(2);
    }
  });
});
