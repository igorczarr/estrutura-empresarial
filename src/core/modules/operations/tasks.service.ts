import { z } from "zod";
import { recordAuditLog } from "@/core/audit/audit.service";
import type { AuthContext } from "@/core/auth/context";
import { hasPermission } from "@/core/auth/permissions";
import { prisma } from "@/core/db/prisma";
import { AppError } from "@/core/errors/app-error";

export const TaskStatusSchema = z.enum([
  "TODO",
  "IN_PROGRESS",
  "BLOCKED",
  "IN_REVIEW",
  "DONE",
]);

export const TaskPrioritySchema = z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]);

export const CreateTaskSchema = z.object({
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(1000).optional(),
  status: TaskStatusSchema.default("TODO"),
  priority: TaskPrioritySchema.default("MEDIUM"),
  assigneeId: z.string().min(1).optional().or(z.literal("")),
  projectId: z.string().min(1).optional().or(z.literal("")),
  parentTaskId: z.string().min(1).optional().or(z.literal("")),
  dueDate: z.string().optional().or(z.literal("")),
});

export const UpdateTaskSchema = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  description: z.string().trim().max(1000).nullable().optional(),
  status: TaskStatusSchema.optional(),
  priority: TaskPrioritySchema.optional(),
  assigneeId: z.string().min(1).nullable().optional().or(z.literal("")),
  projectId: z.string().min(1).nullable().optional().or(z.literal("")),
  dueDate: z.string().nullable().optional().or(z.literal("")),
});

function parseOptionalDate(raw?: string | null): Date | null | undefined {
  if (raw === undefined) return undefined;
  if (!raw || raw.trim() === "") return null;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    throw new AppError("VALIDATION_ERROR", "Data de vencimento invalida.");
  }
  return parsed;
}

async function assertMemberBelongsToOrg(
  organizationId: string,
  assigneeId: string,
): Promise<void> {
  const member = await prisma.membership.findFirst({
    where: { organizationId, userId: assigneeId, isActive: true },
    select: { id: true },
  });
  if (!member) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Responsavel informado nao pertence a organizacao ativa.",
    );
  }
}

export async function listAssignableMembers(organizationId: string) {
  const memberships = await prisma.membership.findMany({
    where: { organizationId, isActive: true },
    include: { user: { select: { id: true, name: true, email: true } } },
    orderBy: { user: { name: "asc" } },
  });
  return memberships.map((m) => ({
    id: m.user.id,
    name: m.user.name,
    email: m.user.email,
    role: m.role,
  }));
}

export async function listTasks(ctx: AuthContext) {
  const canReadAll = hasPermission(ctx.role, "tasks:read_all");
  return prisma.task.findMany({
    where: {
      organizationId: ctx.organizationId,
      ...(canReadAll ? {} : { assigneeId: ctx.userId }),
    },
    orderBy: [{ status: "asc" }, { dueDate: "asc" }, { createdAt: "desc" }],
    include: {
      assignee: { select: { id: true, name: true } },
      project: { select: { id: true, name: true } },
    },
  });
}

export async function createTask(ctx: AuthContext, rawInput: unknown) {
  const input = CreateTaskSchema.parse(rawInput);
  const canReadAll = hasPermission(ctx.role, "tasks:read_all");
  const assigneeId = canReadAll
    ? input.assigneeId || null
    : ctx.userId;

  if (assigneeId) {
    await assertMemberBelongsToOrg(ctx.organizationId, assigneeId);
  }

  let resolvedProjectId = input.projectId || null;
  const parentTaskId = input.parentTaskId || null;

  if (parentTaskId) {
    const parent = await prisma.task.findFirst({
      where: { id: parentTaskId, organizationId: ctx.organizationId },
      select: { id: true, projectId: true, parentTaskId: true },
    });
    if (!parent) {
      throw new AppError("NOT_FOUND", "Tarefa pai nao encontrada.");
    }
    if (parent.parentTaskId) {
      throw new AppError(
        "VALIDATION_ERROR",
        "Subtarefas suportam no maximo 1 nivel de profundidade.",
      );
    }
    if (!resolvedProjectId && parent.projectId) {
      resolvedProjectId = parent.projectId;
    } else if (
      resolvedProjectId &&
      parent.projectId &&
      resolvedProjectId !== parent.projectId
    ) {
      throw new AppError(
        "VALIDATION_ERROR",
        "Subtarefa deve pertencer ao mesmo projeto da tarefa pai.",
      );
    }
  }

  if (resolvedProjectId) {
    const project = await prisma.project.findFirst({
      where: { id: resolvedProjectId, organizationId: ctx.organizationId },
      select: { id: true },
    });
    if (!project) {
      throw new AppError("NOT_FOUND", "Projeto vinculado nao encontrado.");
    }
  }

  const dueDate = parseOptionalDate(input.dueDate) ?? null;

  return prisma.$transaction(async (tx) => {
    const task = await tx.task.create({
      data: {
        organizationId: ctx.organizationId,
        projectId: resolvedProjectId,
        parentTaskId,
        title: input.title,
        description: input.description || null,
        status: input.status,
        priority: input.priority,
        assigneeId,
        dueDate,
        completedAt: input.status === "DONE" ? new Date() : null,
      },
      include: {
        assignee: { select: { id: true, name: true } },
        project: { select: { id: true, name: true } },
      },
    });
    await recordAuditLog(tx, {
      organizationId: ctx.organizationId,
      actorUserId: ctx.userId,
      action: "task.created",
      entityType: "Task",
      entityId: task.id,
      after: { title: task.title, status: task.status },
    });
    return task;
  });
}

export async function updateTask(
  ctx: AuthContext,
  taskId: string,
  rawInput: unknown,
) {
  const input = UpdateTaskSchema.parse(rawInput);
  const existing = await prisma.task.findFirst({
    where: { id: taskId, organizationId: ctx.organizationId },
  });
  if (!existing) {
    throw new AppError("NOT_FOUND", "Tarefa nao encontrada.");
  }

  const canReadAll = hasPermission(ctx.role, "tasks:read_all");
  if (!canReadAll && existing.assigneeId !== ctx.userId) {
    throw new AppError(
      "FORBIDDEN",
      "Voce so pode alterar tarefas atribuidas ao seu usuario.",
    );
  }

  const nextAssignee =
    input.assigneeId !== undefined ? input.assigneeId || null : undefined;
  if (nextAssignee) {
    await assertMemberBelongsToOrg(ctx.organizationId, nextAssignee);
  }

  const nextDueDate = parseOptionalDate(input.dueDate);
  const nextProjectId =
    input.projectId !== undefined ? input.projectId || null : undefined;
  if (nextProjectId) {
    const project = await prisma.project.findFirst({
      where: { id: nextProjectId, organizationId: ctx.organizationId },
      select: { id: true },
    });
    if (!project) {
      throw new AppError("NOT_FOUND", "Projeto vinculado nao encontrado.");
    }
  }
  const nextCompletedAt =
    input.status === undefined
      ? undefined
      : input.status === "DONE"
        ? existing.completedAt ?? new Date()
        : null;

  return prisma.task.update({
    where: { id: existing.id, organizationId: ctx.organizationId },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined
        ? { description: input.description }
        : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.priority !== undefined ? { priority: input.priority } : {}),
      ...(nextAssignee !== undefined ? { assigneeId: nextAssignee } : {}),
      ...(nextProjectId !== undefined ? { projectId: nextProjectId } : {}),
      ...(nextDueDate !== undefined ? { dueDate: nextDueDate } : {}),
      ...(nextCompletedAt !== undefined
        ? { completedAt: nextCompletedAt }
        : {}),
    },
    include: {
      assignee: { select: { id: true, name: true } },
      project: { select: { id: true, name: true } },
    },
  });
}

export async function deleteTask(ctx: AuthContext, taskId: string) {
  const existing = await prisma.task.findFirst({
    where: { id: taskId, organizationId: ctx.organizationId },
  });
  if (!existing) {
    throw new AppError("NOT_FOUND", "Tarefa nao encontrada.");
  }
  const canReadAll = hasPermission(ctx.role, "tasks:read_all");
  if (!canReadAll && existing.assigneeId !== ctx.userId) {
    throw new AppError(
      "FORBIDDEN",
      "Voce so pode remover tarefas atribuidas ao seu usuario.",
    );
  }

  await prisma.task.delete({
    where: { id: existing.id, organizationId: ctx.organizationId },
  });
  return { deletedId: existing.id };
}
