import { recordAuditLog } from "@/core/audit/audit.service";
import type { AuthContext } from "@/core/auth/context";
import { assertQuota, hasModule } from "@/core/config/plans";
import { prisma } from "@/core/db/prisma";
import { AppError } from "@/core/errors/app-error";
import {
  countUsedUserSeats,
  fetchPendingClerkInvitations,
  inviteTeamMember,
  revokeTeamInvitation,
  type PendingInvitationDto,
} from "./team-invitations.service";
import {
  assertRoleMutationAllowed,
  UpdateMembershipSchema,
} from "./team.schemas";

export {
  countUsedUserSeats,
  inviteTeamMember,
  revokeTeamInvitation,
  type PendingInvitationDto,
};

export async function getTeamOverview(
  organizationId: string,
  clerkOrgId: string,
  userQuotaLimit: number,
) {
  const now = new Date();
  const startOfToday = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );

  const [memberships, openTasks, projects, opportunities, invitations, clients] =
    await Promise.all([
      prisma.membership.findMany({
        where: { organizationId },
        include: {
          user: {
            select: { id: true, name: true, email: true, avatarUrl: true },
          },
          client: {
            select: { id: true, name: true },
          },
        },
        orderBy: [{ isActive: "desc" }, { createdAt: "asc" }],
      }),
      prisma.task.findMany({
        where: {
          organizationId,
          status: { not: "DONE" },
          assigneeId: { not: null },
        },
        select: { assigneeId: true, dueDate: true },
      }),
      prisma.project.findMany({
        where: {
          organizationId,
          status: { in: ["PLANNED", "IN_PROGRESS", "AWAITING_APPROVAL"] },
          ownerId: { not: null },
        },
        select: { ownerId: true },
      }),
      prisma.opportunity.findMany({
        where: { organizationId, status: "OPEN", ownerId: { not: null } },
        select: { ownerId: true },
      }),
      fetchPendingClerkInvitations(clerkOrgId),
      prisma.client.findMany({
        where: { organizationId, isActive: true },
        select: { id: true, name: true, email: true },
        orderBy: { name: "asc" },
      }),
    ]);

  const members = memberships.map((m) => {
    const userTasks = openTasks.filter((t) => t.assigneeId === m.userId);
    const overdueTasks = userTasks.filter(
      (t) => t.dueDate !== null && t.dueDate < startOfToday,
    ).length;
    const activeProjects = projects.filter((p) => p.ownerId === m.userId).length;
    const openOpportunities = opportunities.filter(
      (o) => o.ownerId === m.userId,
    ).length;

    return {
      id: m.id,
      userId: m.userId,
      role: m.role,
      clientId: m.clientId,
      client: m.client,
      isActive: m.isActive,
      createdAt: m.createdAt,
      user: m.user,
      workload: {
        openTasks: userTasks.length,
        overdueTasks,
        activeProjects,
        openOpportunities,
      },
    };
  });

  const activeInternalMembers = memberships.filter(
    (m) => m.isActive && m.role !== "CLIENT_PORTAL",
  ).length;
  const pendingInternalInvitations = invitations.filter(
    (inv) => inv.appRole !== "CLIENT_PORTAL",
  ).length;

  return {
    members,
    invitations,
    clients,
    quota: {
      used: activeInternalMembers + pendingInternalInvitations,
      limit: userQuotaLimit,
    },
  };
}

export async function updateTeamMembership(
  ctx: AuthContext,
  membershipId: string,
  rawInput: unknown,
) {
  const input = UpdateMembershipSchema.parse(rawInput);
  const target = await prisma.membership.findFirst({
    where: { id: membershipId, organizationId: ctx.organizationId },
    include: {
      user: { select: { id: true, name: true, email: true } },
      client: { select: { id: true, name: true } },
    },
  });
  if (!target) {
    throw new AppError("NOT_FOUND", "Membro nao encontrado na organizacao.");
  }

  const activeOwnerCount = await prisma.membership.count({
    where: { organizationId: ctx.organizationId, role: "OWNER", isActive: true },
  });

  assertRoleMutationAllowed({
    actorRole: ctx.role,
    targetCurrentRole: target.role,
    targetNextRole: input.role,
    targetCurrentActive: target.isActive,
    targetNextActive: input.isActive,
    activeOwnerCount,
  });

  const nextRole = input.role ?? target.role;
  const nextActive = input.isActive ?? target.isActive;
  let nextClientId: string | null | undefined = input.clientId;

  if (nextRole === "CLIENT_PORTAL") {
    if (!hasModule(ctx.plan, "client_portal", ctx.extraModules)) {
      throw new AppError(
        "PLAN_UPGRADE_REQUIRED",
        "O Portal do Cliente esta disponivel a partir do plano Inteligencia.",
      );
    }
    const candidateClientId =
      input.clientId !== undefined ? input.clientId : target.clientId;
    if (!candidateClientId) {
      throw new AppError(
        "VALIDATION_ERROR",
        "Cliente vinculado obrigatorio para papel CLIENT_PORTAL.",
      );
    }
    const validClient = await prisma.client.findFirst({
      where: { id: candidateClientId, organizationId: ctx.organizationId },
      select: { id: true },
    });
    if (!validClient) {
      throw new AppError("NOT_FOUND", "Cliente vinculado nao encontrado.");
    }
    nextClientId = validClient.id;
  } else if (target.role === "CLIENT_PORTAL" || input.clientId !== undefined) {
    nextClientId = null;
  }

  const wasCountingSeat = target.isActive && target.role !== "CLIENT_PORTAL";
  const willCountSeat = nextActive && nextRole !== "CLIENT_PORTAL";
  if (!wasCountingSeat && willCountSeat) {
    const used = await countUsedUserSeats(ctx.organizationId, ctx.clerkOrgId);
    assertQuota("users", used, ctx.quotas.users, 1);
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.membership.update({
      where: { id: target.id, organizationId: ctx.organizationId },
      data: {
        ...(input.role !== undefined ? { role: input.role } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        ...(nextClientId !== undefined ? { clientId: nextClientId } : {}),
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
        client: { select: { id: true, name: true } },
      },
    });

    await recordAuditLog(tx, {
      organizationId: ctx.organizationId,
      actorUserId: ctx.userId,
      action: "team.membership_updated",
      entityType: "Membership",
      entityId: updated.id,
      before: {
        role: target.role,
        isActive: target.isActive,
        clientId: target.clientId,
      },
      after: {
        role: updated.role,
        isActive: updated.isActive,
        clientId: updated.clientId,
      },
    });

    return updated;
  });
}
