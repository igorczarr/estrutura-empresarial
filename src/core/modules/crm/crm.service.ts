import type { Prisma } from "@prisma/client";
import { recordAuditLog } from "@/core/audit/audit.service";
import type { AuthContext } from "@/core/auth/context";
import type { DbTransactionClient } from "@/core/db/prisma";
import { prisma } from "@/core/db/prisma";
import { AppError } from "@/core/errors/app-error";
import {
  CreateClientSchema,
  CreateLeadSchema,
  UpdateClientSchema,
  UpdateLeadSchema,
} from "./crm.schemas";

type TxClient = DbTransactionClient;

export {
  createCrmActivity,
  createOpportunity,
  updateOpportunity,
} from "./opportunities.service";

export async function getCrmOverview(organizationId: string) {
  const [stages, opportunities, leads, clients, activities] = await Promise.all([
    prisma.pipelineStage.findMany({
      where: { organizationId },
      orderBy: { position: "asc" },
    }),
    prisma.opportunity.findMany({
      where: { organizationId },
      orderBy: { updatedAt: "desc" },
      include: {
        stage: { select: { id: true, name: true, isWon: true, isLost: true } },
        lead: { select: { id: true, name: true, companyName: true } },
        client: { select: { id: true, name: true } },
      },
    }),
    prisma.lead.findMany({
      where: { organizationId },
      orderBy: { createdAt: "desc" },
      include: {
        convertedClient: { select: { id: true, name: true } },
      },
    }),
    prisma.client.findMany({
      where: { organizationId },
      orderBy: { name: "asc" },
      include: {
        _count: { select: { contracts: true, opportunities: true } },
      },
    }),
    prisma.activityLog.findMany({
      where: { organizationId },
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
  ]);

  return { stages, opportunities, leads, clients, activities };
}

export async function createLead(ctx: AuthContext, rawInput: unknown) {
  const input = CreateLeadSchema.parse(rawInput);
  return prisma.$transaction(async (tx) => {
    const lead = await tx.lead.create({
      data: {
        organizationId: ctx.organizationId,
        name: input.name,
        email: input.email || null,
        phone: input.phone || null,
        companyName: input.companyName || null,
        origin: input.origin || "Manual",
        ownerId: ctx.userId,
        status: "NEW",
      },
    });
    await tx.activityLog.create({
      data: {
        organizationId: ctx.organizationId,
        actorUserId: ctx.userId,
        leadId: lead.id,
        type: "LEAD_CREATED",
        summary: `Lead "${lead.name}" cadastrado manualmente.`,
      },
    });
    await recordAuditLog(tx, {
      organizationId: ctx.organizationId,
      actorUserId: ctx.userId,
      action: "lead.created",
      entityType: "Lead",
      entityId: lead.id,
      after: { name: lead.name, status: lead.status },
    });
    return lead;
  });
}

export async function updateLead(
  ctx: AuthContext,
  leadId: string,
  rawInput: unknown,
) {
  const input = UpdateLeadSchema.parse(rawInput);
  const existing = await prisma.lead.findFirst({
    where: { id: leadId, organizationId: ctx.organizationId },
  });
  if (!existing) throw new AppError("NOT_FOUND", "Lead nao encontrado.");

  return prisma.lead.update({
    where: { id: existing.id, organizationId: ctx.organizationId },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.email !== undefined ? { email: input.email || null } : {}),
      ...(input.phone !== undefined ? { phone: input.phone } : {}),
      ...(input.companyName !== undefined
        ? { companyName: input.companyName }
        : {}),
      ...(input.origin !== undefined ? { origin: input.origin } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
    },
  });
}

export async function convertLeadInTx(
  tx: TxClient,
  ctx: AuthContext,
  leadId: string,
) {
  const lead = await tx.lead.findFirst({
    where: { id: leadId, organizationId: ctx.organizationId },
  });
  if (!lead) throw new AppError("NOT_FOUND", "Lead nao encontrado.");

  if (lead.convertedClientId) {
    const existingClient = await tx.client.findFirst({
      where: {
        id: lead.convertedClientId,
        organizationId: ctx.organizationId,
      },
    });
    if (existingClient) {
      return { client: existingClient, alreadyConverted: true };
    }
  }

  const client = await tx.client.create({
    data: {
      organizationId: ctx.organizationId,
      name: lead.companyName?.trim() || lead.name,
      tradeName: lead.companyName ? lead.name : null,
      email: lead.email,
      phone: lead.phone,
      customValuesJson: (lead.customValuesJson ?? {}) as Prisma.InputJsonValue,
    },
  });

  await tx.lead.update({
    where: { id: lead.id, organizationId: ctx.organizationId },
    data: { status: "CONVERTED", convertedClientId: client.id },
  });

  await tx.opportunity.updateMany({
    where: {
      organizationId: ctx.organizationId,
      leadId: lead.id,
      clientId: null,
    },
    data: { clientId: client.id },
  });

  await tx.activityLog.create({
    data: {
      organizationId: ctx.organizationId,
      actorUserId: ctx.userId,
      leadId: lead.id,
      clientId: client.id,
      type: "LEAD_CONVERTED",
      summary: `Lead "${lead.name}" convertido no cliente "${client.name}".`,
    },
  });

  await recordAuditLog(tx, {
    organizationId: ctx.organizationId,
    actorUserId: ctx.userId,
    action: "lead.converted",
    entityType: "Client",
    entityId: client.id,
    after: { leadId: lead.id, clientName: client.name },
  });

  return { client, alreadyConverted: false };
}

export async function convertLeadToClient(ctx: AuthContext, leadId: string) {
  return prisma.$transaction((tx) => convertLeadInTx(tx, ctx, leadId));
}

export async function createClient(ctx: AuthContext, rawInput: unknown) {
  const input = CreateClientSchema.parse(rawInput);
  return prisma.$transaction(async (tx) => {
    const client = await tx.client.create({
      data: {
        organizationId: ctx.organizationId,
        name: input.name,
        tradeName: input.tradeName || null,
        document: input.document || null,
        email: input.email || null,
        phone: input.phone || null,
        segment: input.segment || null,
      },
    });
    await recordAuditLog(tx, {
      organizationId: ctx.organizationId,
      actorUserId: ctx.userId,
      action: "client.created",
      entityType: "Client",
      entityId: client.id,
      after: { name: client.name },
    });
    return client;
  });
}

export async function updateClient(
  ctx: AuthContext,
  clientId: string,
  rawInput: unknown,
) {
  const input = UpdateClientSchema.parse(rawInput);
  const existing = await prisma.client.findFirst({
    where: { id: clientId, organizationId: ctx.organizationId },
  });
  if (!existing) throw new AppError("NOT_FOUND", "Cliente nao encontrado.");

  return prisma.client.update({
    where: { id: existing.id, organizationId: ctx.organizationId },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.tradeName !== undefined ? { tradeName: input.tradeName } : {}),
      ...(input.document !== undefined ? { document: input.document } : {}),
      ...(input.email !== undefined ? { email: input.email || null } : {}),
      ...(input.phone !== undefined ? { phone: input.phone } : {}),
      ...(input.segment !== undefined ? { segment: input.segment } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    },
  });
}
