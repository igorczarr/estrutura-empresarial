import { recordAuditLog } from "@/core/audit/audit.service";
import type { AuthContext } from "@/core/auth/context";
import { prisma } from "@/core/db/prisma";
import { AppError } from "@/core/errors/app-error";
import { runAfterResponse } from "@/core/infra/jobs/schedule-after";
import { runProjectCompletedAutomations } from "@/core/modules/automations/automation-runner.service";
import { PortalApprovalSchema, PortalCommentSchema } from "./portal.schemas";

export function assertPortalClientId(ctx: AuthContext): string {
  if (ctx.role !== "CLIENT_PORTAL" || !ctx.clientId) {
    throw new AppError(
      "FORBIDDEN",
      "Acesso exclusivo para usuarios vinculados a um cliente no Portal.",
    );
  }
  return ctx.clientId;
}

export async function createPortalComment(
  ctx: AuthContext,
  projectId: string,
  rawInput: unknown,
) {
  const clientId = assertPortalClientId(ctx);
  const input = PortalCommentSchema.parse(rawInput);

  const project = await prisma.project.findFirst({
    where: { id: projectId, organizationId: ctx.organizationId, clientId },
    select: { id: true },
  });
  if (!project) {
    throw new AppError("NOT_FOUND", "Projeto nao encontrado no portal.");
  }

  return prisma.$transaction(async (tx) => {
    const comment = await tx.comment.create({
      data: {
        organizationId: ctx.organizationId,
        authorId: ctx.userId,
        projectId: project.id,
        body: input.body,
        isClientVisible: true,
      },
      include: { author: { select: { id: true, name: true } } },
    });

    await recordAuditLog(tx, {
      organizationId: ctx.organizationId,
      actorUserId: ctx.userId,
      action: "portal.comment_created",
      entityType: "Comment",
      entityId: comment.id,
      after: { projectId: project.id, clientId },
    });

    return comment;
  });
}

export async function decidePortalProjectApproval(
  ctx: AuthContext,
  projectId: string,
  rawInput: unknown,
) {
  const clientId = assertPortalClientId(ctx);
  const input = PortalApprovalSchema.parse(rawInput);

  const existing = await prisma.project.findFirst({
    where: { id: projectId, organizationId: ctx.organizationId, clientId },
    include: { client: { select: { name: true, email: true } } },
  });
  if (!existing) {
    throw new AppError("NOT_FOUND", "Projeto nao encontrado no portal.");
  }
  if (existing.status !== "AWAITING_APPROVAL") {
    throw new AppError(
      "CONFLICT",
      "Este projeto nao esta aguardando aprovacao no momento.",
    );
  }

  const isApprove = input.decision === "APPROVE";
  const nextStatus = isApprove ? "COMPLETED" : "IN_PROGRESS";
  const commentText = isApprove
    ? input.note
      ? `Entrega aprovada pelo cliente: ${input.note}`
      : "Entrega aprovada pelo cliente via Portal."
    : `Solicitacao de revisao pelo cliente: ${input.note ?? ""}`;

  const updated = await prisma.$transaction(async (tx) => {
    const project = await tx.project.update({
      where: { id: existing.id, organizationId: ctx.organizationId },
      data: {
        status: nextStatus,
        completedAt: isApprove ? new Date() : null,
      },
    });

    await tx.comment.create({
      data: {
        organizationId: ctx.organizationId,
        authorId: ctx.userId,
        projectId: project.id,
        body: commentText,
        isClientVisible: true,
      },
    });

    await tx.activityLog.create({
      data: {
        organizationId: ctx.organizationId,
        actorUserId: ctx.userId,
        clientId,
        type: isApprove ? "PORTAL_PROJECT_APPROVED" : "PORTAL_REVISION_REQUESTED",
        summary: isApprove
          ? `Cliente aprovou a entrega do projeto "${project.name}".`
          : `Cliente solicitou revisao no projeto "${project.name}".`,
      },
    });

    await recordAuditLog(tx, {
      organizationId: ctx.organizationId,
      actorUserId: ctx.userId,
      action: isApprove
        ? "portal.project_approved"
        : "portal.project_revision_requested",
      entityType: "Project",
      entityId: project.id,
      before: { status: existing.status },
      after: { status: project.status, note: input.note ?? null },
    });

    return project;
  });

  if (isApprove) {
    runAfterResponse(() =>
      runProjectCompletedAutomations(ctx.organizationId, {
        projectId: updated.id,
        projectName: updated.name,
        clientName: existing.client.name,
        clientEmail: existing.client.email,
      }),
    );
  }

  return updated;
}
