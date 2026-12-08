import { z } from "zod";
import { recordAuditLog } from "@/core/audit/audit.service";
import type { AuthContext } from "@/core/auth/context";
import { prisma } from "@/core/db/prisma";
import { AppError } from "@/core/errors/app-error";
import { parseBrlToCents } from "@/core/modules/finance/money";

export const CreateServiceSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .min(2)
    .max(64),
  description: z.string().trim().max(400).optional(),
  defaultPriceBrl: z.string().trim().default("0"),
  isRecurring: z.boolean().default(false),
});

export const UpdateServiceSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(400).nullable().optional(),
  defaultPriceBrl: z.string().trim().optional(),
  isRecurring: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export async function listServices(organizationId: string) {
  return prisma.serviceCatalog.findMany({
    where: { organizationId },
    orderBy: [{ isActive: "desc" }, { name: "asc" }],
  });
}

export async function createService(ctx: AuthContext, rawInput: unknown) {
  const input = CreateServiceSchema.parse(rawInput);
  const priceCents = parseBrlToCents(input.defaultPriceBrl || "0");
  if (priceCents < 0n) {
    throw new AppError("VALIDATION_ERROR", "Preco do servico nao pode ser negativo.");
  }

  const existing = await prisma.serviceCatalog.findUnique({
    where: {
      organizationId_slug: {
        organizationId: ctx.organizationId,
        slug: input.slug,
      },
    },
  });
  if (existing) {
    throw new AppError("CONFLICT", `Ja existe um servico com slug '${input.slug}'.`);
  }

  return prisma.$transaction(async (tx) => {
    const created = await tx.serviceCatalog.create({
      data: {
        organizationId: ctx.organizationId,
        name: input.name,
        slug: input.slug,
        description: input.description || null,
        defaultPriceCents: priceCents,
        isRecurring: input.isRecurring,
      },
    });
    await recordAuditLog(tx, {
      organizationId: ctx.organizationId,
      actorUserId: ctx.userId,
      action: "service.created",
      entityType: "ServiceCatalog",
      entityId: created.id,
      after: { name: created.name, defaultPriceCents: priceCents.toString() },
    });
    return created;
  });
}

export async function updateService(
  ctx: AuthContext,
  serviceId: string,
  rawInput: unknown,
) {
  const input = UpdateServiceSchema.parse(rawInput);
  const existing = await prisma.serviceCatalog.findFirst({
    where: { id: serviceId, organizationId: ctx.organizationId },
  });
  if (!existing) {
    throw new AppError("NOT_FOUND", "Servico nao encontrado.");
  }

  const nextPrice =
    input.defaultPriceBrl !== undefined
      ? parseBrlToCents(input.defaultPriceBrl || "0")
      : undefined;
  if (nextPrice !== undefined && nextPrice < 0n) {
    throw new AppError("VALIDATION_ERROR", "Preco do servico nao pode ser negativo.");
  }

  return prisma.serviceCatalog.update({
    where: { id: existing.id, organizationId: ctx.organizationId },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.description !== undefined
        ? { description: input.description }
        : {}),
      ...(nextPrice !== undefined ? { defaultPriceCents: nextPrice } : {}),
      ...(input.isRecurring !== undefined
        ? { isRecurring: input.isRecurring }
        : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    },
  });
}
