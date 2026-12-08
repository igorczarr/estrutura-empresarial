import { recordAuditLog } from "@/core/audit/audit.service";
import type { AuthContext } from "@/core/auth/context";
import { hasPermission } from "@/core/auth/permissions";
import { prisma } from "@/core/db/prisma";
import { AppError } from "@/core/errors/app-error";
import { runAfterResponse } from "@/core/infra/jobs/schedule-after";
import { runProjectCompletedAutomations } from "@/core/modules/automations/automation-runner.service";
import {
  addDaysUtc,
  CreateProjectSchema,
  parseOptionalProjectDate,
  UpdateProjectSchema,
} from "./projects.schemas";

export { getProjectDetail } from "./project-detail.service";

export async function listProjects(ctx: AuthContext) {
  const canReadAll = hasPermission(ctx.role, "tasks:read_all");
  const projects = await prisma.project.findMany({
    where: {
      organizationId: ctx.organizationId,
      ...(canReadAll
        ? {}
        : {
            OR: [
              { ownerId: ctx.userId },
              {
                tasks: {
                  some: {
                    assigneeId: ctx.userId,
                    organizationId: ctx.organizationId,
                  },
                },
              },
            ],
          }),
    },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    include: {
      client: { select: { id: true, name: true } },
      service: { select: { id: true, name: true } },
      owner: { select: { id: true, name: true } },
      template: { select: { id: true, name: true } },
      tasks: {
        where: { organizationId: ctx.organizationId },
        select: { id: true, status: true, dueDate: true },
      },
      contracts: {
        where: { organizationId: ctx.organizationId },
        select: { totalCents: true },
      },
      expenses: {
        where: { organizationId: ctx.organizationId, status: { not: "CANCELED" } },
        select: { amountCents: true },
      },
    },
  });

  const now = new Date();
  const startOfToday = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );

  return projects.map((project) => {
    const totalTasks = project.tasks.length;
    const doneTasks = project.tasks.filter((t) => t.status === "DONE").length;
    const overdueTasks = project.tasks.filter(
      (t) => t.status !== "DONE" && t.dueDate !== null && t.dueDate < startOfToday,
    ).length;
    const contractedCents = project.contracts.reduce(
      (acc, c) => acc + c.totalCents,
      0n,
    );
    const expensesCents = project.expenses.reduce(
      (acc, e) => acc + e.amountCents,
      0n,
    );

    return {
      id: project.id,
      name: project.name,
      status: project.status,
      startDate: project.startDate,
      dueDate: project.dueDate,
      completedAt: project.completedAt,
      createdAt: project.createdAt,
      client: project.client,
      service: project.service,
      owner: project.owner,
      template: project.template,
      taskSummary: {
        total: totalTasks,
        done: doneTasks,
        overdue: overdueTasks,
      },
      financialSummary: {
        contractedCents,
        expensesCents,
      },
    };
  });
}

export async function createProject(ctx: AuthContext, rawInput: unknown) {
  const input = CreateProjectSchema.parse(rawInput);

  const client = await prisma.client.findFirst({
    where: { id: input.clientId, organizationId: ctx.organizationId },
    select: { id: true },
  });
  if (!client) {
    throw new AppError("NOT_FOUND", "Cliente nao encontrado.");
  }

  if (input.serviceId) {
    const svc = await prisma.serviceCatalog.findFirst({
      where: { id: input.serviceId, organizationId: ctx.organizationId },
      select: { id: true },
    });
    if (!svc) throw new AppError("NOT_FOUND", "Servico nao encontrado.");
  }

  if (input.ownerId) {
    const member = await prisma.membership.findFirst({
      where: {
        organizationId: ctx.organizationId,
        userId: input.ownerId,
        isActive: true,
      },
      select: { id: true },
    });
    if (!member) {
      throw new AppError("VALIDATION_ERROR", "Responsavel nao pertence a organizacao.");
    }
  }

  const template = input.templateId
    ? await prisma.projectTemplate.findFirst({
        where: { id: input.templateId, organizationId: ctx.organizationId },
        include: {
          tasks: { orderBy: [{ position: "asc" }, { relativeDueDays: "asc" }] },
        },
      })
    : null;

  if (input.templateId && !template) {
    throw new AppError("NOT_FOUND", "Template de projeto nao encontrado.");
  }

  const startDate = parseOptionalProjectDate(input.startDate) ?? new Date();
  const dueDate = parseOptionalProjectDate(input.dueDate) ?? null;

  return prisma.$transaction(async (tx) => {
    const project = await tx.project.create({
      data: {
        organizationId: ctx.organizationId,
        clientId: client.id,
        serviceId: input.serviceId || template?.serviceId || null,
        templateId: template?.id ?? null,
        ownerId: input.ownerId || ctx.userId,
        name: input.name,
        status: input.status,
        startDate,
        dueDate,
        completedAt: input.status === "COMPLETED" ? new Date() : null,
      },
    });

    if (template && template.tasks.length > 0) {
      await tx.task.createMany({
        data: template.tasks.map((tplTask) => ({
          organizationId: ctx.organizationId,
          projectId: project.id,
          title: tplTask.title,
          description: tplTask.description,
          status: "TODO",
          priority: "MEDIUM",
          position: tplTask.position,
          dueDate: addDaysUtc(startDate, tplTask.relativeDueDays),
        })),
      });
    }

    await recordAuditLog(tx, {
      organizationId: ctx.organizationId,
      actorUserId: ctx.userId,
      action: "project.created",
      entityType: "Project",
      entityId: project.id,
      after: {
        name: project.name,
        templateId: project.templateId,
        generatedTasks: template?.tasks.length ?? 0,
      },
    });

    return project;
  });
}

export async function updateProject(
  ctx: AuthContext,
  projectId: string,
  rawInput: unknown,
) {
  const input = UpdateProjectSchema.parse(rawInput);
  const existing = await prisma.project.findFirst({
    where: { id: projectId, organizationId: ctx.organizationId },
  });
  if (!existing) {
    throw new AppError("NOT_FOUND", "Projeto nao encontrado.");
  }

  const nextOwnerId =
    input.ownerId !== undefined ? input.ownerId || null : undefined;
  if (nextOwnerId) {
    const member = await prisma.membership.findFirst({
      where: {
        organizationId: ctx.organizationId,
        userId: nextOwnerId,
        isActive: true,
      },
      select: { id: true },
    });
    if (!member) {
      throw new AppError("VALIDATION_ERROR", "Responsavel nao pertence a organizacao.");
    }
  }

  const nextStart = parseOptionalProjectDate(input.startDate);
  const nextDue = parseOptionalProjectDate(input.dueDate);
  const nextCompletedAt =
    input.status === undefined
      ? undefined
      : input.status === "COMPLETED"
        ? existing.completedAt ?? new Date()
        : null;

  const updated = await prisma.$transaction(async (tx) => {
    const project = await tx.project.update({
      where: { id: existing.id, organizationId: ctx.organizationId },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(nextOwnerId !== undefined ? { ownerId: nextOwnerId } : {}),
        ...(nextStart !== undefined ? { startDate: nextStart } : {}),
        ...(nextDue !== undefined ? { dueDate: nextDue } : {}),
        ...(nextCompletedAt !== undefined ? { completedAt: nextCompletedAt } : {}),
      },
      include: { client: { select: { name: true, email: true } } },
    });

    await recordAuditLog(tx, {
      organizationId: ctx.organizationId,
      actorUserId: ctx.userId,
      action: "project.updated",
      entityType: "Project",
      entityId: project.id,
      after: { status: project.status, name: project.name },
    });

    return project;
  });

  if (existing.status !== "COMPLETED" && updated.status === "COMPLETED") {
    runAfterResponse(() =>
      runProjectCompletedAutomations(ctx.organizationId, {
        projectId: updated.id,
        projectName: updated.name,
        clientName: updated.client.name,
        clientEmail: updated.client.email,
      }),
    );
  }

  return updated;
}
