import type { Prisma } from "@prisma/client";
import { recordAuditLog } from "@/core/audit/audit.service";
import type { AuthContext } from "@/core/auth/context";
import { assertQuota } from "@/core/config/plans";
import { prisma } from "@/core/db/prisma";
import { AppError } from "@/core/errors/app-error";
import {
  CreateAutomationRuleSchema,
  UpdateAutomationRuleSchema,
} from "./automations.schemas";

export async function listAutomationsOverview(
  organizationId: string,
  activeLimit: number,
) {
  const [rules, executions, notifications, templates] = await Promise.all([
    prisma.automationRule.findMany({
      where: { organizationId },
      orderBy: { createdAt: "desc" },
    }),
    prisma.automationExecutionLog.findMany({
      where: { organizationId },
      orderBy: { createdAt: "desc" },
      take: 40,
      include: { rule: { select: { name: true, eventKey: true } } },
    }),
    prisma.notificationLog.findMany({
      where: { organizationId },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.projectTemplate.findMany({
      where: { organizationId },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  const activeCount = rules.filter((r) => r.isActive).length;

  return {
    rules,
    executions,
    notifications,
    templates,
    quota: { used: activeCount, limit: activeLimit },
  };
}

export async function createAutomationRule(ctx: AuthContext, rawInput: unknown) {
  const input = CreateAutomationRuleSchema.parse(rawInput);

  if (input.config.templateId) {
    const tpl = await prisma.projectTemplate.findFirst({
      where: { id: input.config.templateId, organizationId: ctx.organizationId },
      select: { id: true },
    });
    if (!tpl) {
      throw new AppError("NOT_FOUND", "Template de projeto nao encontrado.");
    }
  }

  return prisma.$transaction(async (tx) => {
    const rule = await tx.automationRule.create({
      data: {
        organizationId: ctx.organizationId,
        name: input.name,
        eventKey: input.eventKey,
        isActive: input.isActive,
        configJson: {
          ...input.config,
          templateId: input.config.templateId || undefined,
        } as Prisma.InputJsonValue,
      },
    });

    await recordAuditLog(tx, {
      organizationId: ctx.organizationId,
      actorUserId: ctx.userId,
      action: "automation_rule.created",
      entityType: "AutomationRule",
      entityId: rule.id,
      after: { name: rule.name, eventKey: rule.eventKey, isActive: rule.isActive },
    });

    return rule;
  });
}

export async function updateAutomationRule(
  ctx: AuthContext,
  ruleId: string,
  rawInput: unknown,
) {
  const input = UpdateAutomationRuleSchema.parse(rawInput);
  const existing = await prisma.automationRule.findFirst({
    where: { id: ruleId, organizationId: ctx.organizationId },
  });
  if (!existing) {
    throw new AppError("NOT_FOUND", "Regra de automacao nao encontrada.");
  }

  if (!existing.isActive && input.isActive === true) {
    const activeCount = await prisma.automationRule.count({
      where: { organizationId: ctx.organizationId, isActive: true },
    });
    assertQuota("activeAutomations", activeCount, ctx.quotas.activeAutomations, 1);
  }

  if (input.config?.templateId) {
    const tpl = await prisma.projectTemplate.findFirst({
      where: { id: input.config.templateId, organizationId: ctx.organizationId },
      select: { id: true },
    });
    if (!tpl) {
      throw new AppError("NOT_FOUND", "Template de projeto nao encontrado.");
    }
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.automationRule.update({
      where: { id: existing.id, organizationId: ctx.organizationId },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        ...(input.config !== undefined
          ? {
              configJson: {
                ...input.config,
                templateId: input.config.templateId || undefined,
              } as Prisma.InputJsonValue,
            }
          : {}),
      },
    });

    await recordAuditLog(tx, {
      organizationId: ctx.organizationId,
      actorUserId: ctx.userId,
      action: "automation_rule.updated",
      entityType: "AutomationRule",
      entityId: updated.id,
      after: { isActive: updated.isActive, name: updated.name },
    });

    return updated;
  });
}

export async function deleteAutomationRule(ctx: AuthContext, ruleId: string) {
  const existing = await prisma.automationRule.findFirst({
    where: { id: ruleId, organizationId: ctx.organizationId },
  });
  if (!existing) {
    throw new AppError("NOT_FOUND", "Regra de automacao nao encontrada.");
  }

  await prisma.$transaction(async (tx) => {
    await tx.automationRule.delete({
      where: { id: existing.id, organizationId: ctx.organizationId },
    });
    await recordAuditLog(tx, {
      organizationId: ctx.organizationId,
      actorUserId: ctx.userId,
      action: "automation_rule.deleted",
      entityType: "AutomationRule",
      entityId: existing.id,
    });
  });

  return { deletedId: existing.id };
}
