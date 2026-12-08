import { describe, expect, it } from "vitest";
import type { AuthContext } from "@/core/auth/context";
import { authorizeRequest } from "@/core/auth/guard";
import { hasPermission } from "@/core/auth/permissions";
import { PLAN_DEFAULT_QUOTAS } from "@/core/config/plans";
import { assertOrganizationScope } from "@/core/db/tenant-scope";

function makeCtx(overrides: Partial<AuthContext> = {}): AuthContext {
  return {
    userId: "usr_1",
    clerkUserId: "user_clerk_1",
    userEmail: "membro@empresa.com",
    userName: "Membro Teste",
    organizationId: "org_A",
    clerkOrgId: "org_clerk_A",
    organizationName: "Empresa A",
    organizationSlug: "empresa-a",
    role: "OWNER",
    clientId: null,
    plan: "management",
    quotas: PLAN_DEFAULT_QUOTAS.management,
    extraModules: [],
    ...overrides,
  };
}

describe("RBAC Matrix (6 Roles + Portal)", () => {
  it("OWNER tem acesso amplo de gestao e exportacao LGPD", () => {
    expect(hasPermission("OWNER", "finance:write")).toBe(true);
    expect(hasPermission("OWNER", "team:manage")).toBe(true);
    expect(hasPermission("OWNER", "data:export")).toBe(true);
  });

  it("COLLABORATOR nao acessa financeiro nem gestao de equipe", () => {
    expect(hasPermission("COLLABORATOR", "tasks:read_assigned")).toBe(true);
    expect(hasPermission("COLLABORATOR", "finance:read")).toBe(false);
    expect(hasPermission("COLLABORATOR", "team:manage")).toBe(false);
    expect(hasPermission("COLLABORATOR", "crm:write")).toBe(false);
  });

  it("FINANCE e COMMERCIAL respeitam segregacao de funcoes", () => {
    expect(hasPermission("FINANCE", "finance:write")).toBe(true);
    expect(hasPermission("FINANCE", "crm:write")).toBe(false);
    expect(hasPermission("COMMERCIAL", "crm:write")).toBe(true);
    expect(hasPermission("COMMERCIAL", "finance:write")).toBe(false);
  });
});

describe("Triple-Layer Guard (Plan + RBAC + Quota)", () => {
  it("bloqueia modulo fora do plano no servidor", async () => {
    const essentialOwner = makeCtx({
      plan: "essential",
      quotas: PLAN_DEFAULT_QUOTAS.essential,
      role: "OWNER",
    });

    await expect(
      authorizeRequest(essentialOwner, {
        module: "projects",
        permission: "projects:write",
      }),
    ).rejects.toMatchObject({ code: "PLAN_UPGRADE_REQUIRED" });
  });

  it("bloqueia acesso mesmo com plano adequado quando papel nao tem permissao", async () => {
    const collaborator = makeCtx({ role: "COLLABORATOR", plan: "intelligence" });

    await expect(
      authorizeRequest(collaborator, {
        module: "finance_full",
        permission: "finance:write",
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("bloqueia operacao quando cota contratual foi atingida", async () => {
    const owner = makeCtx({
      plan: "essential",
      quotas: PLAN_DEFAULT_QUOTAS.essential,
    });

    await expect(
      authorizeRequest(
        owner,
        {
          module: "forms",
          permission: "forms:write",
          quotaCheck: { resource: "forms", increment: 1 },
        },
        async () => 2,
      ),
    ).rejects.toMatchObject({ code: "QUOTA_EXCEEDED" });
  });
});

describe("Cross-Organization Isolation", () => {
  it("rejeita acesso a registro pertencente a outra organizacao", () => {
    expect(() => assertOrganizationScope("org_B", "org_A", "contrato")).toThrow(
      /isolamento organizacional/,
    );
    expect(() => assertOrganizationScope(null, "org_A", "contrato")).toThrow(
      /isolamento organizacional/,
    );
    expect(() =>
      assertOrganizationScope("org_A", "org_A", "contrato"),
    ).not.toThrow();
  });
});
