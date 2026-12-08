import { recordAuditLog } from "@/core/audit/audit.service";
import type { AuthContext } from "@/core/auth/context";
import { prisma } from "@/core/db/prisma";
import { AppError } from "@/core/errors/app-error";
import { runAfterResponse } from "@/core/infra/jobs/schedule-after";
import { runOpportunityWonAutomations } from "@/core/modules/automations/automation-runner.service";
import {
  CreateActivitySchema,
  CreateOpportunitySchema,
  parseOptionalMoneyCents,
  UpdateOpportunitySchema,
} from "./crm.schemas";
import { convertLeadInTx } from "./crm.service";

export async function createOpportunity(ctx: AuthContext, rawInput: unknown) {
  const input = CreateOpportunitySchema.parse(rawInput);
  const estimatedCents =
    parseOptionalMoneyCents(input.estimatedBrl, input.estimatedCents) ?? 0n;

  const stage = input.stageId
    ? await prisma.pipelineStage.findFirst({
        where: { id: input.stageId, organizationId: ctx.organizationId },
      })
    : await prisma.pipelineStage.findFirst({
        where: {
          organizationId: ctx.organizationId,
          isWon: false,
          isLost: false,
        },
        orderBy: { position: "asc" },
      });

  if (!stage) {
    throw new AppError("NOT_FOUND", "Estagio do funil nao encontrado.");
  }

  let resolvedClientId = input.clientId ?? null;
  if (input.leadId) {
    const lead = await prisma.lead.findFirst({
      where: { id: input.leadId, organizationId: ctx.organizationId },
    });
    if (!lead) throw new AppError("NOT_FOUND", "Lead vinculado nao encontrado.");
    if (!resolvedClientId && lead.convertedClientId) {
      resolvedClientId = lead.convertedClientId;
    }
  }

  if (resolvedClientId) {
    const client = await prisma.client.findFirst({
      where: { id: resolvedClientId, organizationId: ctx.organizationId },
    });
    if (!client) {
      throw new AppError("NOT_FOUND", "Cliente vinculado nao encontrado.");
    }
  }

  return prisma.opportunity.create({
    data: {
      organizationId: ctx.organizationId,
      title: input.title,
      stageId: stage.id,
      leadId: input.leadId ?? null,
      clientId: resolvedClientId,
      ownerId: ctx.userId,
      estimatedCents,
      status: stage.isWon ? "WON" : stage.isLost ? "LOST" : "OPEN",
      nextActionAt: input.nextActionAt ? new Date(input.nextActionAt) : null,
      nextActionNote: input.nextActionNote || null,
    },
    include: {
      stage: { select: { id: true, name: true, isWon: true, isLost: true } },
      lead: { select: { id: true, name: true, companyName: true } },
      client: { select: { id: true, name: true } },
    },
  });
}

export async function updateOpportunity(
  ctx: AuthContext,
  opportunityId: string,
  rawInput: unknown,
) {
  const input = UpdateOpportunitySchema.parse(rawInput);
  const existing = await prisma.opportunity.findFirst({
    where: { id: opportunityId, organizationId: ctx.organizationId },
    include: { stage: true },
  });
  if (!existing) {
    throw new AppError("NOT_FOUND", "Oportunidade nao encontrada.");
  }

  const targetStage = input.stageId
    ? await prisma.pipelineStage.findFirst({
        where: { id: input.stageId, organizationId: ctx.organizationId },
      })
    : existing.stage;
  if (!targetStage) {
    throw new AppError("NOT_FOUND", "Estagio de destino nao encontrado.");
  }

  const estimatedCents = parseOptionalMoneyCents(
    input.estimatedBrl,
    input.estimatedCents,
  );

  const result = await prisma.$transaction(async (tx) => {
    let clientId =
      input.clientId !== undefined ? input.clientId : existing.clientId;
    const nextStatus = targetStage.isWon
      ? "WON"
      : targetStage.isLost
        ? "LOST"
        : "OPEN";

    if (targetStage.isWon && !clientId && existing.leadId) {
      const conversion = await convertLeadInTx(tx, ctx, existing.leadId);
      clientId = conversion.client.id;
    }

    const updated = await tx.opportunity.update({
      where: { id: existing.id, organizationId: ctx.organizationId },
      data: {
        ...(input.title !== undefined ? { title: input.title } : {}),
        stageId: targetStage.id,
        clientId,
        status: nextStatus,
        ...(estimatedCents !== undefined ? { estimatedCents } : {}),
        ...(input.lossReason !== undefined
          ? { lossReason: input.lossReason }
          : {}),
        ...(input.nextActionAt !== undefined
          ? {
              nextActionAt: input.nextActionAt
                ? new Date(input.nextActionAt)
                : null,
            }
          : {}),
        ...(input.nextActionNote !== undefined
          ? { nextActionNote: input.nextActionNote }
          : {}),
      },
      include: {
        stage: { select: { id: true, name: true, isWon: true, isLost: true } },
        lead: { select: { id: true, name: true, companyName: true } },
        client: { select: { id: true, name: true } },
      },
    });

    if (targetStage.id !== existing.stageId) {
      await tx.activityLog.create({
        data: {
          organizationId: ctx.organizationId,
          actorUserId: ctx.userId,
          opportunityId: updated.id,
          leadId: updated.leadId,
          clientId: updated.clientId,
          type: targetStage.isWon ? "OPPORTUNITY_WON" : "STAGE_CHANGED",
          summary: `Oportunidade "${updated.title}" movida para "${targetStage.name}".`,
        },
      });
      await recordAuditLog(tx, {
        organizationId: ctx.organizationId,
        actorUserId: ctx.userId,
        action: "opportunity.stage_changed",
        entityType: "Opportunity",
        entityId: updated.id,
        after: { stageId: targetStage.id, status: updated.status },
      });
    }

    const createContractHref =
      targetStage.isWon && updated.clientId
        ? `/financeiro?newContract=1&clientId=${encodeURIComponent(updated.clientId)}&amountCents=${updated.estimatedCents.toString()}&title=${encodeURIComponent(updated.title)}`
        : null;

    const createProjectHref =
      targetStage.isWon && updated.clientId
        ? `/operacao?newProject=1&clientId=${encodeURIComponent(updated.clientId)}&title=${encodeURIComponent(updated.title)}`
        : null;

    return { opportunity: updated, createContractHref, createProjectHref };
  });

  if (existing.status !== "WON" && result.opportunity.status === "WON") {
    runAfterResponse(() =>
      runOpportunityWonAutomations(ctx, {
        opportunityId: result.opportunity.id,
        title: result.opportunity.title,
        clientId: result.opportunity.clientId,
        clientName: result.opportunity.client?.name ?? null,
      }),
    );
  }

  return result;
}

export async function createCrmActivity(ctx: AuthContext, rawInput: unknown) {
  const input = CreateActivitySchema.parse(rawInput);
  return prisma.activityLog.create({
    data: {
      organizationId: ctx.organizationId,
      actorUserId: ctx.userId,
      leadId: input.leadId ?? null,
      clientId: input.clientId ?? null,
      opportunityId: input.opportunityId ?? null,
      type: input.type,
      summary: input.summary,
    },
  });
}
