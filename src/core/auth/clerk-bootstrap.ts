import { clerkClient } from "@clerk/nextjs/server";
import type { MemberRole } from "@/core/auth/permissions";
import { recordAuditLog } from "@/core/audit/audit.service";
import { prisma } from "@/core/db/prisma";
import { logger } from "@/core/infra/telemetry/logger";
import {
  extractPortalClientId,
  isClerkOrgAdminRole,
  resolveInitialMemberRole,
} from "./clerk-role";

export interface BootstrapDecision {
  role: MemberRole;
  canBindPendingOrg: boolean;
  requestedClientId: string | null;
}

export function resolveBootstrapDecision(input: {
  clerkRole: string;
  publicMetadata?: Record<string, unknown>;
  activeOwnerCount: number;
}): BootstrapDecision {
  const isAdmin = isClerkOrgAdminRole(input.clerkRole);
  const role: MemberRole =
    input.activeOwnerCount === 0 && isAdmin
      ? "OWNER"
      : resolveInitialMemberRole(input.clerkRole, input.publicMetadata);

  return {
    role,
    canBindPendingOrg: isAdmin,
    requestedClientId:
      role === "CLIENT_PORTAL"
        ? extractPortalClientId(input.publicMetadata)
        : null,
  };
}

export async function tryBootstrapClerkMembership(params: {
  clerkUserId: string;
  clerkOrgId: string;
  expectedClientSlug: string;
}) {
  try {
    const client = await clerkClient();
    const memberships = await client.users.getOrganizationMembershipList({
      userId: params.clerkUserId,
      limit: 100,
    });
    const clerkMem = memberships.data.find(
      (item) => item.organization.id === params.clerkOrgId,
    );
    if (!clerkMem) {
      return null;
    }

    const clerkUser = await client.users.getUser(params.clerkUserId);
    const primaryEmail =
      clerkUser.emailAddresses.find(
        (e) => e.id === clerkUser.primaryEmailAddressId,
      )?.emailAddress ??
      clerkUser.emailAddresses[0]?.emailAddress ??
      clerkMem.publicUserData?.identifier ??
      `${params.clerkUserId}@placeholder.local`;

    const displayName =
      [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ").trim() ||
      primaryEmail;

    let org = await prisma.organization.findUnique({
      where: { clerkOrgId: params.clerkOrgId },
    });

    if (org) {
      if (org.slug !== params.expectedClientSlug) {
        return null;
      }
    } else {
      if (!isClerkOrgAdminRole(clerkMem.role)) {
        return null;
      }
      const pendingOrg = await prisma.organization.findFirst({
        where: {
          slug: params.expectedClientSlug,
          clerkOrgId: `pending_clerk_${params.expectedClientSlug}`,
        },
      });
      if (!pendingOrg) {
        return null;
      }
      org = await prisma.organization.update({
        where: { id: pendingOrg.id },
        data: {
          clerkOrgId: params.clerkOrgId,
          ...(clerkMem.organization.name
            ? { name: clerkMem.organization.name }
            : {}),
        },
      });
    }

    const user = await prisma.user.upsert({
      where: { clerkUserId: params.clerkUserId },
      update: {
        email: primaryEmail,
        name: displayName,
        avatarUrl: clerkUser.imageUrl ?? null,
      },
      create: {
        clerkUserId: params.clerkUserId,
        email: primaryEmail,
        name: displayName,
        avatarUrl: clerkUser.imageUrl ?? null,
      },
    });

    const existing = await prisma.membership.findUnique({
      where: {
        organizationId_userId: { organizationId: org.id, userId: user.id },
      },
      include: { user: true, organization: true },
    });

    if (existing) {
      return existing.isActive ? existing : null;
    }

    const activeOwnerCount = await prisma.membership.count({
      where: { organizationId: org.id, role: "OWNER", isActive: true },
    });

    const decision = resolveBootstrapDecision({
      clerkRole: clerkMem.role,
      publicMetadata: clerkMem.publicMetadata as Record<string, unknown> | undefined,
      activeOwnerCount,
    });

    let resolvedClientId: string | null = null;
    if (decision.role === "CLIENT_PORTAL" && decision.requestedClientId) {
      const validClient = await prisma.client.findFirst({
        where: { id: decision.requestedClientId, organizationId: org.id },
        select: { id: true },
      });
      resolvedClientId = validClient?.id ?? null;
    }

    const created = await prisma.membership.create({
      data: {
        organizationId: org.id,
        userId: user.id,
        role: decision.role,
        clientId: resolvedClientId,
        isActive: true,
      },
      include: { user: true, organization: true },
    });

    await recordAuditLog(prisma, {
      organizationId: org.id,
      actorUserId: user.id,
      action: "auth.lazy_bootstrap",
      entityType: "Membership",
      entityId: created.id,
      after: {
        role: created.role,
        clientId: created.clientId,
        clerkOrgId: params.clerkOrgId,
      },
    });

    return created;
  } catch (error) {
    logger.warn("clerk_lazy_bootstrap_failed", {
      clerkUserId: params.clerkUserId,
      clerkOrgId: params.clerkOrgId,
      reason: error instanceof Error ? error.message : "unknown_error",
    });
    return null;
  }
}
