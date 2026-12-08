import { recordAuditLog } from "@/core/audit/audit.service";
import type { AuthContext } from "@/core/auth/context";
import { prisma } from "@/core/db/prisma";
import { AppError } from "@/core/errors/app-error";
import { CreateExpenseSchema, PayExpenseSchema } from "./finance.schemas";
import { parseDateOnlyUtc } from "./installment-status";
import { parseBrlToCents } from "./money";

export async function createExpense(ctx: AuthContext, rawInput: unknown) {
  const input = CreateExpenseSchema.parse(rawInput);
  const amountCents = parseBrlToCents(input.amountBrl);
  if (amountCents <= 0n) {
    throw new AppError("VALIDATION_ERROR", "Valor da despesa deve ser positivo.");
  }

  if (input.categoryId) {
    const cat = await prisma.financialCategory.findFirst({
      where: { id: input.categoryId, organizationId: ctx.organizationId },
    });
    if (!cat) throw new AppError("NOT_FOUND", "Categoria nao encontrada.");
  }

  if (input.projectId) {
    const project = await prisma.project.findFirst({
      where: { id: input.projectId, organizationId: ctx.organizationId },
      select: { id: true },
    });
    if (!project) throw new AppError("NOT_FOUND", "Projeto nao encontrado.");
  }

  return prisma.payableExpense.create({
    data: {
      organizationId: ctx.organizationId,
      description: input.description,
      amountCents,
      dueDate: parseDateOnlyUtc(input.dueDate),
      categoryId: input.categoryId || null,
      projectId: input.projectId || null,
      status: "SCHEDULED",
    },
  });
}

export async function payExpense(
  ctx: AuthContext,
  expenseId: string,
  rawInput: unknown,
) {
  const input = PayExpenseSchema.parse(rawInput);

  return prisma.$transaction(async (tx) => {
    const expense = await tx.payableExpense.findFirst({
      where: { id: expenseId, organizationId: ctx.organizationId },
    });
    if (!expense) {
      throw new AppError("NOT_FOUND", "Despesa nao encontrada.");
    }
    if (expense.status === "PAID" || expense.status === "CANCELED") {
      throw new AppError("CONFLICT", "Despesa ja paga ou cancelada.");
    }

    const idempotencyKey =
      input.idempotencyKey ?? `exp-pay:${ctx.organizationId}:${expense.id}`;
    const existingTx = await tx.financialTransaction.findUnique({
      where: { idempotencyKey, organizationId: ctx.organizationId },
    });
    if (existingTx) {
      return expense;
    }

    const occurredAt = input.occurredAt
      ? parseDateOnlyUtc(input.occurredAt)
      : new Date();

    await tx.financialTransaction.create({
      data: {
        organizationId: ctx.organizationId,
        type: "OUTFLOW",
        amountCents: expense.amountCents,
        occurredAt,
        expenseId: expense.id,
        idempotencyKey,
        notes: input.notes || expense.description,
        createdById: ctx.userId,
      },
    });

    const updated = await tx.payableExpense.update({
      where: { id: expense.id, organizationId: ctx.organizationId },
      data: { status: "PAID", paidAt: occurredAt },
    });

    await recordAuditLog(tx, {
      organizationId: ctx.organizationId,
      actorUserId: ctx.userId,
      action: "expense.paid",
      entityType: "PayableExpense",
      entityId: expense.id,
      after: { amountCents: expense.amountCents.toString(), status: "PAID" },
    });

    return updated;
  });
}
