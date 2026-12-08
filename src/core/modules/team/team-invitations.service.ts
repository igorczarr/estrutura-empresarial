import { clerkClient } from "@clerk/nextjs/server";
import { recordAuditLog } from "@/core/audit/audit.service";
import type { AuthContext } from "@/core/auth/context";
import { assertQuota, hasModule } from "@/core/config/plans";
import { prisma } from "@/core/db/prisma";
import { AppError } from "@/core/errors/app-error";
import {
  InviteMemberSchema,
  mapAppRoleToClerkInvitationRole,
} from "./team.schemas";

export interface PendingInvitationDto {
  id: string;
  emailAddress: string;
  role: string;
  appRole: string;
  clientId: string | null;
  status: string;
  createdAt: string;
}

export async function fetchPendingClerkInvitations(
  clerkOrgId: string,
): Promise<PendingInvitationDto[]> {
  if (!clerkOrgId || clerkOrgId.startsWith("pending_clerk_")) {
    return [];
  }
  try {
    const client = await clerkClient();
    const list = await client.organizations.getOrganizationInvitationList({
      organizationId: clerkOrgId,
      status: ["pending"],
      limit: 50,
    });
    return list.data.map((inv) => ({
      id: inv.id,
      emailAddress: inv.emailAddress,
      role: inv.role,
      appRole:
        typeof inv.publicMetadata?.appRole === "string"
          ? inv.publicMetadata.appRole
          : inv.role === "org:admin"
            ? "ADMIN"
            : "COLLABORATOR",
      clientId:
        typeof inv.publicMetadata?.clientId === "string"
          ? inv.publicMetadata.clientId
          : null,
      status: inv.status ?? "pending",
      createdAt: new Date(inv.createdAt).toISOString(),
    }));
  } catch {
    return [];
  }
}

export async function countUsedUserSeats(
  organizationId: string,
  clerkOrgId?: string,
): Promise<number> {
  const resolvedClerkOrgId =
    clerkOrgId ??
    (
      await prisma.organization.findUnique({
        where: { id: organizationId },
        select: { clerkOrgId: true },
      })
    )?.clerkOrgId ??
    "";
  const [activeInternalCount, pending] = await Promise.all([
    prisma.membership.count({
      where: {
        organizationId,
        isActive: true,
        role: { not: "CLIENT_PORTAL" },
      },
    }),
    fetchPendingClerkInvitations(resolvedClerkOrgId),
  ]);
  const pendingInternalCount = pending.filter(
    (inv) => inv.appRole !== "CLIENT_PORTAL",
  ).length;
  return activeInternalCount + pendingInternalCount;
}

export async function inviteTeamMember(ctx: AuthContext, rawInput: unknown) {
  const input = InviteMemberSchema.parse(rawInput);
  if (ctx.role !== "OWNER" && input.role === "OWNER") {
    throw new AppError(
      "FORBIDDEN",
      "Apenas um OWNER pode convidar outro OWNER.",
    );
  }
  if (ctx.clerkOrgId.startsWith("pending_clerk_")) {
    throw new AppError(
      "CONFLICT",
      "Organizacao ainda nao vinculada a uma organizacao real do Clerk.",
    );
  }

  let validatedClientName: string | null = null;
  if (input.role === "CLIENT_PORTAL") {
    if (!hasModule(ctx.plan, "client_portal", ctx.extraModules)) {
      throw new AppError(
        "PLAN_UPGRADE_REQUIRED",
        "O Portal do Cliente esta disponivel a partir do plano Inteligencia.",
        { module: "client_portal", plan: ctx.plan },
      );
    }
    const clientRecord = await prisma.client.findFirst({
      where: { id: input.clientId, organizationId: ctx.organizationId },
      select: { id: true, name: true },
    });
    if (!clientRecord) {
      throw new AppError("NOT_FOUND", "Cliente vinculado nao encontrado.");
    }
    validatedClientName = clientRecord.name;
  } else {
    const used = await countUsedUserSeats(ctx.organizationId, ctx.clerkOrgId);
    assertQuota("users", used, ctx.quotas.users, 1);
  }

  const client = await clerkClient();
  const invitation = await client.organizations.createOrganizationInvitation({
    organizationId: ctx.clerkOrgId,
    emailAddress: input.email,
    role: mapAppRoleToClerkInvitationRole(input.role),
    publicMetadata:
      input.role === "CLIENT_PORTAL"
        ? { appRole: input.role, clientId: input.clientId }
        : { appRole: input.role },
    inviterUserId: ctx.clerkUserId,
  });

  await recordAuditLog(prisma, {
    organizationId: ctx.organizationId,
    actorUserId: ctx.userId,
    action: "team.member_invited",
    entityType: "OrganizationInvitation",
    entityId: invitation.id,
    after: {
      email: input.email,
      role: input.role,
      clientId: input.clientId ?? null,
      clientName: validatedClientName,
    },
  });

  return {
    id: invitation.id,
    emailAddress: invitation.emailAddress,
    appRole: input.role,
    clientId: input.clientId ?? null,
    status: invitation.status ?? "pending",
  };
}

export async function revokeTeamInvitation(
  ctx: AuthContext,
  invitationId: string,
) {
  if (ctx.clerkOrgId.startsWith("pending_clerk_")) {
    throw new AppError("CONFLICT", "Organizacao sem vinculo ativo no Clerk.");
  }

  const client = await clerkClient();
  await client.organizations.revokeOrganizationInvitation({
    organizationId: ctx.clerkOrgId,
    invitationId,
    requestingUserId: ctx.clerkUserId,
  });

  await recordAuditLog(prisma, {
    organizationId: ctx.organizationId,
    actorUserId: ctx.userId,
    action: "team.invitation_revoked",
    entityType: "OrganizationInvitation",
    entityId: invitationId,
  });

  return { revokedId: invitationId };
}
