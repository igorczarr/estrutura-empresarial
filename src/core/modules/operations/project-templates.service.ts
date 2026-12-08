import { recordAuditLog } from "@/core/audit/audit.service";
import type { AuthContext } from "@/core/auth/context";
import { prisma } from "@/core/db/prisma";
import { AppError } from "@/core/errors/app-error";
import {
  CreateProjectTemplateSchema,
  UpdateProjectTemplateSchema,
} from "./projects.schemas";

export async function listProjectTemplates(organizationId: string) {
  return prisma.projectTemplate.findMany({
    where: { organizationId },
    orderBy: { name: "asc" },
    include: {
      service: { select: { id: true, name: true } },
      tasks: { orderBy: [{ position: "asc" }, { relativeDueDays: "asc" }] },
    },
  });
}

export async function createProjectTemplate(ctx: AuthContext, rawInput: unknown) {
  const input = CreateProjectTemplateSchema.parse(rawInput);

  if (input.serviceId) {
    const svc = await prisma.serviceCatalog.findFirst({
      where: { id: input.serviceId, organizationId: ctx.organizationId },
      select: { id: true },
    });
    if (!svc) {
      throw new AppError("NOT_FOUND", "Servico vinculado nao encontrado.");
    }
  }

  return prisma.$transaction(async (tx) => {
    const template = await tx.projectTemplate.create({
      data: {
        organizationId: ctx.organizationId,
        name: input.name,
        description: input.description || null,
        serviceId: input.serviceId || null,
        tasks: {
          create: input.tasks.map((t, index) => ({
            title: t.title,
            description: t.description || null,
            relativeDueDays: t.relativeDueDays,
            position: t.position ?? index,
          })),
        },
      },
      include: {
        service: { select: { id: true, name: true } },
        tasks: { orderBy: { position: "asc" } },
      },
    });

    await recordAuditLog(tx, {
      organizationId: ctx.organizationId,
      actorUserId: ctx.userId,
      action: "project_template.created",
      entityType: "ProjectTemplate",
      entityId: template.id,
      after: { name: template.name, tasksCount: template.tasks.length },
    });

    return template;
  });
}

export async function updateProjectTemplate(
  ctx: AuthContext,
  templateId: string,
  rawInput: unknown,
) {
  const input = UpdateProjectTemplateSchema.parse(rawInput);
  const existing = await prisma.projectTemplate.findFirst({
    where: { id: templateId, organizationId: ctx.organizationId },
  });
  if (!existing) {
    throw new AppError("NOT_FOUND", "Template de projeto nao encontrado.");
  }

  const nextServiceId =
    input.serviceId !== undefined ? input.serviceId || null : undefined;
  if (nextServiceId) {
    const svc = await prisma.serviceCatalog.findFirst({
      where: { id: nextServiceId, organizationId: ctx.organizationId },
      select: { id: true },
    });
    if (!svc) {
      throw new AppError("NOT_FOUND", "Servico vinculado nao encontrado.");
    }
  }

  return prisma.$transaction(async (tx) => {
    // Valida posse do pai antes de substituir ProjectTemplateTask (que nao possui organizationId)
    if (input.tasks !== undefined) {
      await tx.projectTemplateTask.deleteMany({
        where: { templateId: existing.id },
      });
      if (input.tasks.length > 0) {
        await tx.projectTemplateTask.createMany({
          data: input.tasks.map((t, index) => ({
            templateId: existing.id,
            title: t.title,
            description: t.description || null,
            relativeDueDays: t.relativeDueDays,
            position: t.position ?? index,
          })),
        });
      }
    }

    const updated = await tx.projectTemplate.update({
      where: { id: existing.id, organizationId: ctx.organizationId },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.description !== undefined
          ? { description: input.description }
          : {}),
        ...(nextServiceId !== undefined ? { serviceId: nextServiceId } : {}),
      },
      include: {
        service: { select: { id: true, name: true } },
        tasks: { orderBy: { position: "asc" } },
      },
    });

    await recordAuditLog(tx, {
      organizationId: ctx.organizationId,
      actorUserId: ctx.userId,
      action: "project_template.updated",
      entityType: "ProjectTemplate",
      entityId: updated.id,
      after: { name: updated.name, tasksCount: updated.tasks.length },
    });

    return updated;
  });
}

export async function deleteProjectTemplate(
  ctx: AuthContext,
  templateId: string,
) {
  const existing = await prisma.projectTemplate.findFirst({
    where: { id: templateId, organizationId: ctx.organizationId },
  });
  if (!existing) {
    throw new AppError("NOT_FOUND", "Template de projeto nao encontrado.");
  }

  await prisma.$transaction(async (tx) => {
    await tx.projectTemplate.delete({
      where: { id: existing.id, organizationId: ctx.organizationId },
    });
    await recordAuditLog(tx, {
      organizationId: ctx.organizationId,
      actorUserId: ctx.userId,
      action: "project_template.deleted",
      entityType: "ProjectTemplate",
      entityId: existing.id,
    });
  });

  return { deletedId: existing.id };
}
