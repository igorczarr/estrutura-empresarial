import { hasPermission } from "@/core/auth/permissions";
import type { AuthContext } from "@/core/auth/context";
import { prisma } from "@/core/db/prisma";
import { AppError } from "@/core/errors/app-error";

export async function getProjectDetail(ctx: AuthContext, projectId: string) {
  const project = await prisma.project.findFirst({
    where: { id: projectId, organizationId: ctx.organizationId },
    include: {
      client: { select: { id: true, name: true } },
      service: { select: { id: true, name: true } },
      owner: { select: { id: true, name: true } },
      template: { select: { id: true, name: true } },
      tasks: {
        where: { organizationId: ctx.organizationId, parentTaskId: null },
        orderBy: [{ position: "asc" }, { createdAt: "asc" }],
        include: {
          assignee: { select: { id: true, name: true } },
          subtasks: {
            where: { organizationId: ctx.organizationId },
            orderBy: [{ position: "asc" }, { createdAt: "asc" }],
            include: { assignee: { select: { id: true, name: true } } },
          },
        },
      },
      comments: {
        where: { organizationId: ctx.organizationId },
        orderBy: { createdAt: "desc" },
        include: { author: { select: { id: true, name: true } } },
      },
      contracts: {
        where: { organizationId: ctx.organizationId },
        orderBy: { createdAt: "desc" },
        include: {
          installments: {
            where: {
              organizationId: ctx.organizationId,
              status: { not: "CANCELED" },
            },
            select: { amountCents: true, paidCents: true },
          },
        },
      },
      expenses: {
        where: { organizationId: ctx.organizationId },
        orderBy: { dueDate: "asc" },
        include: { category: { select: { id: true, name: true } } },
      },
    },
  });

  if (!project) {
    throw new AppError("NOT_FOUND", "Projeto nao encontrado.");
  }

  const canReadAll = hasPermission(ctx.role, "tasks:read_all");
  if (!canReadAll) {
    const hasAssignedTask = project.tasks.some(
      (t) =>
        t.assigneeId === ctx.userId ||
        t.subtasks.some((s) => s.assigneeId === ctx.userId),
    );
    if (project.ownerId !== ctx.userId && !hasAssignedTask) {
      throw new AppError("FORBIDDEN", "Sem permissao para visualizar este projeto.");
    }
  }

  const fileAssets = await prisma.fileAsset.findMany({
    where: {
      organizationId: ctx.organizationId,
      entityType: "project",
      entityId: project.id,
    },
    orderBy: { createdAt: "desc" },
    include: { uploadedBy: { select: { id: true, name: true } } },
  });

  const contractedCents = project.contracts.reduce(
    (acc, c) => acc + c.totalCents,
    0n,
  );
  const receivedCents = project.contracts.reduce(
    (acc, c) =>
      acc + c.installments.reduce((sum, inst) => sum + inst.paidCents, 0n),
    0n,
  );
  const expensesCents = project.expenses
    .filter((e) => e.status !== "CANCELED")
    .reduce((acc, e) => acc + e.amountCents, 0n);

  return {
    ...project,
    fileAssets,
    financialSummary: {
      contractedCents,
      receivedCents,
      expensesCents,
      marginCents: contractedCents - expensesCents,
    },
  };
}
