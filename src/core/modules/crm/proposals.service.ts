import { recordAuditLog } from "@/core/audit/audit.service";
import type { AuthContext } from "@/core/auth/context";
import type { DbTransactionClient } from "@/core/db/prisma";
import { prisma } from "@/core/db/prisma";
import { AppError } from "@/core/errors/app-error";
import { runAfterResponse } from "@/core/infra/jobs/schedule-after";
import { runOpportunityWonAutomations } from "@/core/modules/automations/automation-runner.service";
import { parseOptionalMoneyCents } from "./crm.schemas";
import { convertLeadInTx } from "./crm.service";
import {
  CreateProposalSchema,
  extractMaxProposalSeqForYear,
  formatProposalCode,
  UpdateProposalSchema,
} from "./proposals.schemas";

function parseOptionalDate(raw?: string | null): Date | null | undefined {
  if (raw === undefined) return undefined;
  if (!raw || raw.trim() === "") return null;
  const trimmed = raw.trim();
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(trimmed)
    ? new Date(`${trimmed}T00:00:00.000Z`)
    : new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    throw new AppError("VALIDATION_ERROR", "Data de validade invalida.");
  }
  return parsed;
}

async function generateNextProposalCode(
  tx: DbTransactionClient,
  organizationId: string,
  year: number,
): Promise<string> {
  const prefix = `PROP-${year}-`;
  const existing = await tx.proposal.findMany({
    where: { organizationId, code: { startsWith: prefix } },
    select: { code: true },
  });
  const maxSeq = extractMaxProposalSeqForYear(
    existing.map((item) => item.code),
    year,
  );
  return formatProposalCode(year, maxSeq + 1);
}

export async function listProposals(organizationId: string) {
  return prisma.proposal.findMany({
    where: { organizationId },
    orderBy: { createdAt: "desc" },
    include: {
      opportunity: {
        select: {
          id: true,
          title: true,
          status: true,
          client: { select: { id: true, name: true } },
          lead: { select: { id: true, name: true, companyName: true } },
        },
      },
    },
  });
}

export async function getProposalById(
  organizationId: string,
  proposalId: string,
) {
  const proposal = await prisma.proposal.findFirst({
    where: { id: proposalId, organizationId },
    include: {
      organization: { select: { id: true, name: true, slug: true } },
      opportunity: {
        include: {
          client: true,
          lead: true,
          stage: true,
        },
      },
    },
  });
  if (!proposal) {
    throw new AppError("NOT_FOUND", "Proposta comercial nao encontrada.");
  }
  return proposal;
}

export async function createProposal(ctx: AuthContext, rawInput: unknown) {
  const input = CreateProposalSchema.parse(rawInput);
  const opportunity = await prisma.opportunity.findFirst({
    where: { id: input.opportunityId, organizationId: ctx.organizationId },
  });
  if (!opportunity) {
    throw new AppError("NOT_FOUND", "Oportunidade vinculada nao encontrada.");
  }

  const parsedMoney = parseOptionalMoneyCents(input.totalBrl, input.totalCents);
  const totalCents = parsedMoney ?? opportunity.estimatedCents;
  const validUntil = parseOptionalDate(input.validUntil) ?? null;
  const year = new Date().getUTCFullYear();

  return prisma.$transaction(async (tx) => {
    const code = await generateNextProposalCode(tx, ctx.organizationId, year);
    const proposal = await tx.proposal.create({
      data: {
        organizationId: ctx.organizationId,
        opportunityId: opportunity.id,
        code,
        title: input.title,
        totalCents,
        status: "DRAFT",
        validUntil,
        notes: input.notes || null,
      },
      include: {
        opportunity: {
          select: {
            id: true,
            title: true,
            status: true,
            client: { select: { id: true, name: true } },
            lead: { select: { id: true, name: true, companyName: true } },
          },
        },
      },
    });

    await tx.activityLog.create({
      data: {
        organizationId: ctx.organizationId,
        actorUserId: ctx.userId,
        opportunityId: opportunity.id,
        clientId: opportunity.clientId,
        leadId: opportunity.leadId,
        type: "PROPOSAL_CREATED",
        summary: `Proposta ${proposal.code} ("${proposal.title}") criada.`,
      },
    });

    await recordAuditLog(tx, {
      organizationId: ctx.organizationId,
      actorUserId: ctx.userId,
      action: "proposal.created",
      entityType: "Proposal",
      entityId: proposal.id,
      after: { code: proposal.code, totalCents: proposal.totalCents.toString() },
    });

    return proposal;
  });
}

export async function updateProposal(
  ctx: AuthContext,
  proposalId: string,
  rawInput: unknown,
) {
  const input = UpdateProposalSchema.parse(rawInput);
  const existing = await prisma.proposal.findFirst({
    where: { id: proposalId, organizationId: ctx.organizationId },
    include: { opportunity: true },
  });
  if (!existing) {
    throw new AppError("NOT_FOUND", "Proposta comercial nao encontrada.");
  }

  const nextTotal = parseOptionalMoneyCents(input.totalBrl, input.totalCents);
  const nextValidUntil = parseOptionalDate(input.validUntil);
  const nextStatus = input.status;
  const now = new Date();

  const result = await prisma.$transaction(async (tx) => {
    const updated = await tx.proposal.update({
      where: { id: existing.id, organizationId: ctx.organizationId },
      data: {
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(nextTotal !== undefined ? { totalCents: nextTotal } : {}),
        ...(nextValidUntil !== undefined ? { validUntil: nextValidUntil } : {}),
        ...(input.notes !== undefined ? { notes: input.notes } : {}),
        ...(nextStatus !== undefined ? { status: nextStatus } : {}),
        ...(nextStatus === "SENT" ? { sentAt: existing.sentAt ?? now } : {}),
        ...(nextStatus === "ACCEPTED" ||
        nextStatus === "REJECTED" ||
        nextStatus === "EXPIRED"
          ? { decidedAt: now }
          : {}),
      },
    });

    let createContractHref: string | null = null;
    let createProjectHref: string | null = null;
    let resolvedClientId: string | null = existing.opportunity.clientId;

    if (nextStatus === "ACCEPTED") {
      const wonStage = await tx.pipelineStage.findFirst({
        where: { organizationId: ctx.organizationId, isWon: true },
        orderBy: { position: "asc" },
      });

      if (!resolvedClientId && existing.opportunity.leadId) {
        const conversion = await convertLeadInTx(
          tx,
          ctx,
          existing.opportunity.leadId,
        );
        resolvedClientId = conversion.client.id;
      }

      if (wonStage) {
        await tx.opportunity.update({
          where: {
            id: existing.opportunityId,
            organizationId: ctx.organizationId,
          },
          data: {
            stageId: wonStage.id,
            status: "WON",
            clientId: resolvedClientId,
            estimatedCents: updated.totalCents,
          },
        });
      }

      if (resolvedClientId) {
        createContractHref = `/financeiro?newContract=1&clientId=${encodeURIComponent(resolvedClientId)}&amountCents=${updated.totalCents.toString()}&title=${encodeURIComponent(updated.title)}`;
        createProjectHref = `/operacao?newProject=1&clientId=${encodeURIComponent(resolvedClientId)}&title=${encodeURIComponent(updated.title)}`;
      }
    }

    if (nextStatus && nextStatus !== existing.status) {
      await tx.activityLog.create({
        data: {
          organizationId: ctx.organizationId,
          actorUserId: ctx.userId,
          opportunityId: existing.opportunityId,
          clientId: existing.opportunity.clientId,
          leadId: existing.opportunity.leadId,
          type: `PROPOSAL_${nextStatus}`,
          summary: `Proposta ${updated.code} marcada como ${nextStatus}.`,
        },
      });
      await recordAuditLog(tx, {
        organizationId: ctx.organizationId,
        actorUserId: ctx.userId,
        action: "proposal.status_changed",
        entityType: "Proposal",
        entityId: updated.id,
        after: { status: nextStatus, totalCents: updated.totalCents.toString() },
      });
    }

    return {
      proposal: updated,
      createContractHref,
      createProjectHref,
      resolvedClientId,
    };
  });

  if (nextStatus === "ACCEPTED" && existing.status !== "ACCEPTED") {
    runAfterResponse(() =>
      runOpportunityWonAutomations(ctx, {
        opportunityId: existing.opportunityId,
        title: result.proposal.title,
        clientId: result.resolvedClientId,
        clientName: null,
      }),
    );
  }

  return {
    proposal: result.proposal,
    createContractHref: result.createContractHref,
    createProjectHref: result.createProjectHref,
  };
}
