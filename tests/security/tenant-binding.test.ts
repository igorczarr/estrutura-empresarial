import { describe, expect, it } from "vitest";
import { hasPermission } from "@/core/auth/permissions";
import { assertDeploymentTenantMatch } from "@/core/db/tenant-scope";
import { serializeJson } from "@/core/http/json";

describe("Shared DB Deployment Tenant Binding & Serialization", () => {
  it("bloqueia acesso quando slug da organizacao difere do deploy configurado", () => {
    expect(() =>
      assertDeploymentTenantMatch("cliente-b", "estrutura-empresarial"),
    ).toThrow(/nao corresponde ao deploy/);

    expect(() =>
      assertDeploymentTenantMatch(null, "estrutura-empresarial"),
    ).toThrow(/nao corresponde ao deploy/);

    expect(() =>
      assertDeploymentTenantMatch("estrutura-empresarial", "estrutura-empresarial"),
    ).not.toThrow();
  });

  it("serializa BigInt e Date recursivamente sem perda de precisao", () => {
    const dt = new Date("2026-12-08T01:00:00.000Z");
    const serialized = serializeJson({
      totalCents: 99999999999999n,
      createdAt: dt,
      nested: [{ amountCents: 1234n }],
    });

    expect(serialized).toEqual({
      totalCents: "99999999999999",
      createdAt: "2026-12-08T01:00:00.000Z",
      nested: [{ amountCents: "1234" }],
    });
  });

  it("garante segregacao RBAC de tarefas vs financeiro para COLLABORATOR e FINANCE", () => {
    expect(hasPermission("COLLABORATOR", "tasks:read_assigned")).toBe(true);
    expect(hasPermission("COLLABORATOR", "tasks:read_all")).toBe(false);
    expect(hasPermission("COLLABORATOR", "services:read")).toBe(false);
    expect(hasPermission("FINANCE", "finance:write")).toBe(true);
    expect(hasPermission("FINANCE", "settings:manage")).toBe(false);
  });
});
