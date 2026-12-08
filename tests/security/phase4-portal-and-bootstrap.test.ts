import { describe, expect, it } from "vitest";
import { resolveBootstrapDecision } from "@/core/auth/clerk-bootstrap";
import type { AuthContext } from "@/core/auth/context";
import { authorizeRequest } from "@/core/auth/guard";
import { hasPermission } from "@/core/auth/permissions";
import { PLAN_DEFAULT_QUOTAS } from "@/core/config/plans";
import { assertFileDownloadAllowed } from "@/core/modules/portal/portal-file-guard";
import { PortalApprovalSchema } from "@/core/modules/portal/portal.schemas";
import { InviteMemberSchema } from "@/core/modules/team/team.schemas";

function makeCtx(overrides: Partial<AuthContext> = {}): AuthContext {
  return {
    userId: "usr_1",
    clerkUserId: "user_clerk_1",
    userEmail: "cliente@empresa.com",
    userName: "Cliente Teste",
    organizationId: "org_A",
    clerkOrgId: "org_clerk_A",
    organizationName: "Empresa A",
    organizationSlug: "empresa-a",
    role: "CLIENT_PORTAL",
    clientId: "cli_1",
    plan: "intelligence",
    quotas: PLAN_DEFAULT_QUOTAS.intelligence,
    extraModules: [],
    ...overrides,
  };
}

describe("Phase 4 Portal Security, Plan Gates & Bootstrap", () => {
  it("gates client_portal and advanced_bi behind intelligence plan", async () => {
    const mgmtOwner = makeCtx({
      role: "OWNER",
      clientId: null,
      plan: "management",
      quotas: PLAN_DEFAULT_QUOTAS.management,
    });

    await expect(
      authorizeRequest(mgmtOwner, {
        module: "advanced_bi",
        permission: "reports:read",
      }),
    ).rejects.toMatchObject({ code: "PLAN_UPGRADE_REQUIRED" });

    const mgmtPortal = makeCtx({
      plan: "management",
      quotas: PLAN_DEFAULT_QUOTAS.management,
    });
    await expect(
      authorizeRequest(mgmtPortal, {
        module: "client_portal",
        permission: "portal:read",
      }),
    ).rejects.toMatchObject({ code: "PLAN_UPGRADE_REQUIRED" });

    await expect(
      authorizeRequest(makeCtx({ role: "OWNER", clientId: null }), {
        module: "advanced_bi",
        permission: "reports:read",
      }),
    ).resolves.toBeDefined();
  });

  it("isolates CLIENT_PORTAL permissions from internal modules", () => {
    expect(hasPermission("CLIENT_PORTAL", "portal:read")).toBe(true);
    expect(hasPermission("CLIENT_PORTAL", "portal:write")).toBe(true);
    expect(hasPermission("CLIENT_PORTAL", "files:read")).toBe(true);

    expect(hasPermission("CLIENT_PORTAL", "dashboard:read")).toBe(false);
    expect(hasPermission("CLIENT_PORTAL", "crm:read")).toBe(false);
    expect(hasPermission("CLIENT_PORTAL", "finance:read")).toBe(false);
    expect(hasPermission("CLIENT_PORTAL", "reports:read")).toBe(false);
    expect(hasPermission("CLIENT_PORTAL", "team:manage")).toBe(false);
    expect(hasPermission("CLIENT_PORTAL", "data:export")).toBe(false);
  });

  it("closes R2 file download IDOR for CLIENT_PORTAL users", async () => {
    const portalCtx = makeCtx();
    const ownProjectCheck = async (_org: string, projId: string, clientId: string) =>
      projId === "proj_own" && clientId === "cli_1";

    await expect(
      assertFileDownloadAllowed(
        portalCtx,
        { entityType: "project", entityId: "proj_own", isClientVisible: false },
        ownProjectCheck,
      ),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    await expect(
      assertFileDownloadAllowed(
        portalCtx,
        { entityType: "project", entityId: "proj_other", isClientVisible: true },
        ownProjectCheck,
      ),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    await expect(
      assertFileDownloadAllowed(
        portalCtx,
        { entityType: "proposal", entityId: "prop_1", isClientVisible: true },
        ownProjectCheck,
      ),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    await expect(
      assertFileDownloadAllowed(
        portalCtx,
        { entityType: "client", entityId: "cli_2", isClientVisible: true },
        ownProjectCheck,
      ),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    await expect(
      assertFileDownloadAllowed(
        portalCtx,
        { entityType: "project", entityId: "proj_own", isClientVisible: true },
        ownProjectCheck,
      ),
    ).resolves.toBeUndefined();
  });

  it("validates InviteMemberSchema clientId binding and PortalApprovalSchema", () => {
    expect(() =>
      InviteMemberSchema.parse({ email: "c@acme.com", role: "CLIENT_PORTAL" }),
    ).toThrow(/Selecione o cliente/);

    expect(() =>
      InviteMemberSchema.parse({
        email: "dev@acme.com",
        role: "COLLABORATOR",
        clientId: "cli_1",
      }),
    ).toThrow(/clientId so pode ser informado/);

    const okPortal = InviteMemberSchema.parse({
      email: "c@acme.com",
      role: "CLIENT_PORTAL",
      clientId: "cli_1",
    });
    expect(okPortal.clientId).toBe("cli_1");

    expect(() =>
      PortalApprovalSchema.parse({ decision: "REQUEST_REVISION", note: "oi" }),
    ).toThrow(/pelo menos 5 caracteres/);

    expect(
      PortalApprovalSchema.parse({ decision: "APPROVE" }).decision,
    ).toBe("APPROVE");
  });

  it("enforces bootstrap rules: first org:admin becomes OWNER, non-admin cannot bind pending org", () => {
    const firstAdmin = resolveBootstrapDecision({
      clerkRole: "org:admin",
      activeOwnerCount: 0,
    });
    expect(firstAdmin.role).toBe("OWNER");
    expect(firstAdmin.canBindPendingOrg).toBe(true);

    const memberPending = resolveBootstrapDecision({
      clerkRole: "org:member",
      publicMetadata: { appRole: "CLIENT_PORTAL", clientId: "cli_99" },
      activeOwnerCount: 1,
    });
    expect(memberPending.canBindPendingOrg).toBe(false);
    expect(memberPending.role).toBe("CLIENT_PORTAL");
    expect(memberPending.requestedClientId).toBe("cli_99");
  });
});
