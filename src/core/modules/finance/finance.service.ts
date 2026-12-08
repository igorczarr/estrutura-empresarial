import { recordAuditLog } from "@/core/audit/audit.service";
import type { AuthContext } from "@/core/auth/context";
import { prisma } from "@/core/db/prisma";
import { AppError } from "@/core/errors/app-error";
import {
  CreateContractSchema,
  InstallmentActionSchema,
} from "./finance.schemas";
import { addMonthsClamped, parseDateOnlyUtc } from "./installment-status";
import { parseBrlToCents, splitInstallments } from "./money";

export { createExpense, payExpense } from "./expenses.service";
export { getFinanceOverview } from "./finance-overview.service";

export async function createContractWithInstallments(
  ctx: AuthContext,
  rawInput: unknown,
) {
  const input = CreateContractSchema.parse(rawInput);
  const inputAmountCents = parseBrlToCents(input.totalBrl);
  if (inputAmountCents <= 0n) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Valor do contrato deve ser maior que zero.",
    );
  }

  const client = await prisma.client.findFirst({
    where: { id: input.clientId, organizationId: ctx.organizationId },
  });
  if (!client) {
    throw new AppError("NOT_FOUND", "Cliente nao encontrado.");
  }

  if (input.projectId) {
    const project = await prisma.project.findFirst({
      where: { id: input.projectId, organizationId: ctx.organizationId },
      select: { id: true },
    });
    if (!project) throw new AppError("NOT_FOUND", "Projeto nao encontrado.");
  }

  if (input.serviceId) {
    const svc = await prisma.serviceCatalog.findFirst({
      where: { id: input.serviceId, organizationId: ctx.organizationId },
    });
    if (!svc) throw new AppError("NOT_FOUND", "Servico nao encontrado.");
  }

  if (input.categoryId) {
    const cat = await prisma.financialCategory.findFirst({
      where: { id: input.categoryId, organizationId: ctx.organizationId },
    });
    if (!cat) throw new AppError("NOT_FOUND", "Categoria nao encontrada.");
  }

  const firstDueDate = parseDateOnlyUtc(input.firstDueDate);
  const isRecurring = input.billingMode === "monthly_recurring";
  const parts = isRecurring
    ? Array.from({ length: input.installmentsCount }, () => inputAmountCents)
    : splitInstallments(inputAmountCents, input.installmentsCount);
  const totalCents = isRecurring
    ? inputAmountCents * BigInt(input.installmentsCount)
    : inputAmountCents;

  return prisma.$transaction(async (tx) => {
    const contract = await tx.contract.create({
      data: {
        organizationId: ctx.organizationId,
        clientId: client.id,
        projectId: input.projectId || null,
        serviceId: input.serviceId || null,
        title: input.title,
        totalCents,
        signedAt: new Date(),
      },
    });

    await tx.receivableInstallment.createMany({
      data: parts.map((amountCents, index) => ({
        organizationId: ctx.organizationId,
        contractId: contract.id,
        categoryId: input.categoryId || null,
        installmentNumber: index + 1,
        amountCents,
        paidCents: 0n,
        dueDate: addMonthsClamped(firstDueDate, index),
        status: "SCHEDULED",
      })),
    });

    await recordAuditLog(tx, {
      organizationId: ctx.organizationId,
      actorUserId: ctx.userId,
      action: "contract.created",
      entityType: "Contract",
      entityId: contract.id,
      after: {
        title: contract.title,
        totalCents: contract.totalCents.toString(),
        installmentsCount: input.installmentsCount,
      },
    });

    return contract;
  });
}

export async function handleInstallmentAction(
  ctx: AuthContext,
  installmentId: string,
  rawInput: unknown,
) {
  const input = InstallmentActionSchema.parse(rawInput);

  return prisma.$transaction(async (tx) => {
    const inst = await tx.receivableInstallment.findFirst({
      where: { id: installmentId, organizationId: ctx.organizationId },
    });
    if (!inst) {
      throw new AppError("NOT_FOUND", "Parcela nao encontrada.");
    }

    if (input.action === "bill") {
      if (inst.status !== "SCHEDULED") {
        throw new AppError(
          "CONFLICT",
          "Apenas parcelas previstas podem ser faturadas.",
        );
      }
      return tx.receivableInstallment.update({
        where: { id: inst.id, organizationId: ctx.organizationId },
        data: { status: "BILLED", billedAt: new Date() },
      });
    }

    if (input.action === "cancel") {
      if (inst.paidCents > 0n) {
        throw new AppError(
          "CONFLICT",
          "Nao e possivel cancelar parcela que ja recebeu pagamento.",
        );
      }
      return tx.receivableInstallment.update({
        where: { id: inst.id, organizationId: ctx.organizationId },
        data: { status: "CANCELED" },
      });
    }

    if (inst.status === "CANCELED" || inst.status === "PAID") {
      throw new AppError(
        "CONFLICT",
        "Parcela ja quitada ou cancelada nao aceita nova baixa.",
      );
    }

    const paymentCents = parseBrlToCents(input.amountBrl);
    const remaining = inst.amountCents - inst.paidCents;
    if (paymentCents <= 0n || paymentCents > remaining) {
      throw new AppError(
        "VALIDATION_ERROR",
        "Valor da baixa deve ser maior que zero e menor ou igual ao saldo em aberto.",
      );
    }

    const idempotencyKey =
      input.idempotencyKey ??
      `inst-pay:${ctx.organizationId}:${inst.id}:${crypto.randomUUID()}`;

    const existingTx = await tx.financialTransaction.findUnique({
      where: { idempotencyKey, organizationId: ctx.organizationId },
    });
    if (existingTx) {
      return inst;
    }

    const occurredAt = input.occurredAt
      ? parseDateOnlyUtc(input.occurredAt)
      : new Date();
    const nextPaid = inst.paidCents + paymentCents;
    const isFull = nextPaid >= inst.amountCents;

    await tx.financialTransaction.create({
      data: {
        organizationId: ctx.organizationId,
        type: "INFLOW",
        amountCents: paymentCents,
        occurredAt,
        installmentId: inst.id,
        idempotencyKey,
        notes: input.notes || null,
        createdById: ctx.userId,
      },
    });

    const updated = await tx.receivableInstallment.update({
      where: { id: inst.id, organizationId: ctx.organizationId },
      data: {
        paidCents: nextPaid,
        billedAt: inst.billedAt ?? occurredAt,
        status: isFull ? "PAID" : "PARTIAL",
        ...(isFull ? { paidAt: occurredAt } : {}),
      },
    });

    await recordAuditLog(tx, {
      organizationId: ctx.organizationId,
      actorUserId: ctx.userId,
      action: "installment.paid",
      entityType: "ReceivableInstallment",
      entityId: inst.id,
      after: {
        paymentCents: paymentCents.toString(),
        paidCents: nextPaid.toString(),
        status: updated.status,
      },
    });

    return updated;
  });
}
