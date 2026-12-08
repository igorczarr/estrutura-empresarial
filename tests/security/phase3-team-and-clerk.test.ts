import { describe, expect, it, vi } from "vitest";
import {
  processClerkWebhookEvent,
  resolveInitialMemberRole,
} from "@/core/auth/clerk-sync";
import type { TenantGuardedPrismaClient } from "@/core/db/tenant-guard-extension";
import { assertRoleMutationAllowed } from "@/core/modules/team/team.schemas";

function buildMockSyncDb(existingMembership: { id: string; role: string } | null) {
  const createMembership = vi.fn().mockResolvedValue({
    id: "mem_new",
    role: "FINANCE",
    isActive: true,
  });
  const updateMembership = vi.fn().mockResolvedValue({
    id: existingMembership?.id ?? "mem_existing",
    role: existingMembership?.role ?? "OPERATIONS",
    isActive: true,
  });

  const db = {
    organization: {
      findUnique: vi.fn().mockResolvedValue({
        id: "org_1",
        clerkOrgId: "org_clerk_1",
        slug: "estrutura-empresarial",
        name: "Estrutura Empresarial",
      }),
      update: vi.fn().mockResolvedValue({
        id: "org_1",
        clerkOrgId: "org_clerk_1",
        slug: "estrutura-empresarial",
        name: "Estrutura Empresarial",
      }),
    },
    user: {
      upsert: vi.fn().mockResolvedValue({ id: "usr_1" }),
    },
    membership: {
      findUnique: vi.fn().mockResolvedValue(existingMembership),
      create: createMembership,
      update: updateMembership,
    },
    auditLog: {
      create: vi.fn().mockResolvedValue({ id: "aud_1" }),
    },
  };

  return {
    db: db as unknown as TenantGuardedPrismaClient,
    createMembership,
    updateMembership,
  };
}

describe("Phase 3 Team RBAC & Clerk Sync Security", () => {
  it("prevents demoting or deactivating the last active OWNER", () => {
    expect(() =>
      assertRoleMutationAllowed({
        actorRole: "OWNER",
        targetCurrentRole: "OWNER",
        targetNextRole: "ADMIN",
        targetCurrentActive: true,
        activeOwnerCount: 1,
      }),
    ).toThrow(/ultimo OWNER ativo/);

    expect(() =>
      assertRoleMutationAllowed({
        actorRole: "OWNER",
        targetCurrentRole: "OWNER",
        targetCurrentActive: true,
        targetNextActive: false,
        activeOwnerCount: 1,
      }),
    ).toThrow(/ultimo OWNER ativo/);

    expect(() =>
      assertRoleMutationAllowed({
        actorRole: "OWNER",
        targetCurrentRole: "OWNER",
        targetNextRole: "ADMIN",
        targetCurrentActive: true,
        activeOwnerCount: 2,
      }),
    ).not.toThrow();
  });

  it("forbids ADMIN from modifying an OWNER or promoting someone to OWNER", () => {
    expect(() =>
      assertRoleMutationAllowed({
        actorRole: "ADMIN",
        targetCurrentRole: "COLLABORATOR",
        targetNextRole: "OWNER",
        targetCurrentActive: true,
        activeOwnerCount: 1,
      }),
    ).toThrow(/Apenas um OWNER/);

    expect(() =>
      assertRoleMutationAllowed({
        actorRole: "ADMIN",
        targetCurrentRole: "OWNER",
        targetNextRole: "ADMIN",
        targetCurrentActive: true,
        activeOwnerCount: 2,
      }),
    ).toThrow(/Apenas um OWNER/);
  });

  it("resolves initial role from Clerk publicMetadata.appRole and preserves local PG role on updates", async () => {
    expect(resolveInitialMemberRole("org:member", { appRole: "FINANCE" })).toBe(
      "FINANCE",
    );
    expect(resolveInitialMemberRole("org:member", {})).toBe("COLLABORATOR");

    const onCreate = buildMockSyncDb(null);
    await processClerkWebhookEvent(
      onCreate.db,
      {
        type: "organizationMembership.created",
        data: {
          role: "org:member",
          public_metadata: { appRole: "FINANCE" },
          organization: { id: "org_clerk_1", slug: "estrutura-empresarial" },
          public_user_data: { user_id: "usr_clerk_1", identifier: "a@b.com" },
        },
      },
      "estrutura-empresarial",
    );
    expect(onCreate.createMembership).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ role: "FINANCE", isActive: true }),
      }),
    );

    const onUpdate = buildMockSyncDb({ id: "mem_1", role: "OPERATIONS" });
    await processClerkWebhookEvent(
      onUpdate.db,
      {
        type: "organizationMembership.updated",
        data: {
          role: "org:member",
          organization: { id: "org_clerk_1", slug: "estrutura-empresarial" },
          public_user_data: { user_id: "usr_clerk_1", identifier: "a@b.com" },
        },
      },
      "estrutura-empresarial",
    );
    expect(onUpdate.updateMembership).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { isActive: true },
      }),
    );
  });
});
