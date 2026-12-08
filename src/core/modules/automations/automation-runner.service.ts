import type { Prisma } from "@prisma/client";
import { clientManifest } from "@/client";
import type { AuthContext } from "@/core/auth/context";
import { prisma } from "@/core/db/prisma";
import { sendBrandedEmail } from "@/core/infra/email/resend.adapter";
import { escapeHtml } from "@/core/infra/email/templates/base-layout";
import { dispatchDurableJob } from "@/core/infra/jobs/trigger.client";
import { logger } from "@/core/infra/telemetry/logger";
import { formatCents } from "@/core/modules/finance/money";
import { createProject } from "@/core/modules/operations/projects.service";
import {
  buildOpportunityWonIdempotencyKey,
  buildOverdueIdempotencyKey,
  parseAutomationConfig,
} from "./automations.schemas";

async function deliverAutomationEmail(params: {
  organizationId: string;
  ruleId?: string;
  idempotencyKey: string;
  to: string;
  templateKey: string;
  subject: string;
  title: string;
  previewText: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaHref?: string;
}): Promise<boolean> {
  const alreadySent = await prisma.automationExecutionLog.findUnique({
    where: {
      idempotencyKey: params.idempotencyKey,
      organizationId: params.organizationId,
    },
    select: { status: true },
  });
  if (alreadySent?.status === "SUCCEEDED") {
    return false;
  }

  try {
    await dispatchDurableJob({
      organizationId: params.organizationId,
      ruleId: params.ruleId,
      jobName: "send-branded-email",
      idempotencyKey: params.idempotencyKey,
      payload: {
        to: params.to,
        templateKey: params.templateKey,
        subject: params.subject,
        title: params.title,
        previewText: params.previewText,
        bodyHtml: params.bodyHtml,
        ctaLabel: params.ctaLabel,
        ctaHref: params.ctaHref,
        idempotencyKey: params.idempotencyKey,
      },
    });
    return true;
  } catch {
    try {
      const direct = await sendBrandedEmail({
        organizationId: params.organizationId,
        to: params.to,
        templateKey: params.templateKey,
        subject: params.subject,
        content: {
          title: params.title,
          previewText: params.previewText,
          bodyHtml: params.bodyHtml,
          ctaLabel: params.ctaLabel,
          ctaHref: params.ctaHref,
        },
      });
      await prisma.automationExecutionLog.updateMany({
        where: {
          idempotencyKey: params.idempotencyKey,
          organizationId: params.organizationId,
        },
        data: {
          status: direct.status === "SENT" ? "SUCCEEDED" : "FAILED",
          executedAt: new Date(),
        },
      });
      return direct.status === "SENT";
    } catch (error) {
      logger.warn("automation_email_failed", {
        organizationId: params.organizationId,
        idempotencyKey: params.idempotencyKey,
        reason: error instanceof Error ? error.message : "unknown_error",
      });
      return false;
    }
  }
}

export async function runOpportunityWonAutomations(
  ctx: AuthContext,
  payload: {
    opportunityId: string;
    title: string;
    clientId: string | null;
    clientName: string | null;
  },
): Promise<void> {
  try {
    const rules = await prisma.automationRule.findMany({
      where: {
        organizationId: ctx.organizationId,
        eventKey: "opportunity.won",
        isActive: true,
      },
    });

    for (const rule of rules) {
      const cfg = parseAutomationConfig(rule.configJson);

      if (cfg.autoCreateProject && cfg.templateId && payload.clientId) {
        const projectKey = `${buildOpportunityWonIdempotencyKey(ctx.organizationId, rule.id, payload.opportunityId)}:project`;
        const existingLog = await prisma.automationExecutionLog.findUnique({
          where: { idempotencyKey: projectKey, organizationId: ctx.organizationId },
          select: { id: true },
        });
        if (!existingLog) {
          const created = await createProject(ctx, {
            clientId: payload.clientId,
            templateId: cfg.templateId,
            name: payload.title,
            status: "PLANNED",
          });
          await prisma.automationExecutionLog.create({
            data: {
              organizationId: ctx.organizationId,
              ruleId: rule.id,
              jobName: "auto-create-project",
              idempotencyKey: projectKey,
              status: "SUCCEEDED",
              payloadJson: {
                opportunityId: payload.opportunityId,
                projectId: created.id,
              } as Prisma.InputJsonValue,
            },
          });
        }
      }

      const recipients =
        cfg.recipientEmails.length > 0
          ? cfg.recipientEmails
          : [clientManifest.brand.supportEmail];

      for (const to of recipients) {
        await deliverAutomationEmail({
          organizationId: ctx.organizationId,
          ruleId: rule.id,
          idempotencyKey: `${buildOpportunityWonIdempotencyKey(ctx.organizationId, rule.id, payload.opportunityId)}:email:${to}`,
          to,
          templateKey: "opportunity-won",
          subject: `Negocio fechado: ${payload.title}`,
          title: "Oportunidade ganha",
          previewText: `${payload.title} foi marcada como ganha.`,
          bodyHtml: `<p>A oportunidade <strong>${escapeHtml(payload.title)}</strong> (${escapeHtml(payload.clientName ?? "Cliente")}) foi fechada.</p>`,
        });
      }
    }
  } catch (error) {
    logger.warn("opportunity_won_automation_skipped", {
      organizationId: ctx.organizationId,
      opportunityId: payload.opportunityId,
      reason: error instanceof Error ? error.message : "unknown_error",
    });
  }
}

export async function runProjectCompletedAutomations(
  organizationId: string,
  payload: {
    projectId: string;
    projectName: string;
    clientName: string;
    clientEmail: string | null;
  },
): Promise<void> {
  try {
    const rules = await prisma.automationRule.findMany({
      where: {
        organizationId,
        eventKey: "project.completed",
        isActive: true,
      },
    });

    for (const rule of rules) {
      const cfg = parseAutomationConfig(rule.configJson);
      const recipients = new Set<string>(
        cfg.recipientEmails.length > 0
          ? cfg.recipientEmails
          : [clientManifest.brand.supportEmail],
      );
      if (cfg.notifyClient && payload.clientEmail) {
        recipients.add(payload.clientEmail);
      }

      for (const to of recipients) {
        await deliverAutomationEmail({
          organizationId,
          ruleId: rule.id,
          idempotencyKey: `auto:proj-done:${organizationId}:${rule.id}:${payload.projectId}:${to}`,
          to,
          templateKey: "project-completed",
          subject: `Projeto concluido: ${payload.projectName}`,
          title: "Projeto concluido",
          previewText: `O projeto ${payload.projectName} foi concluido.`,
          bodyHtml: `<p>O projeto <strong>${escapeHtml(payload.projectName)}</strong> (${escapeHtml(payload.clientName)}) foi marcado como concluido.</p>`,
        });
      }
    }
  } catch (error) {
    logger.warn("project_completed_automation_skipped", {
      organizationId,
      projectId: payload.projectId,
      reason: error instanceof Error ? error.message : "unknown_error",
    });
  }
}

export async function runOverdueInstallmentsCheckForOrg(
  organizationId: string,
  now = new Date(),
): Promise<{ organizationId: string; checkedRules: number; alertsTriggered: number }> {
  const rules = await prisma.automationRule.findMany({
    where: {
      organizationId,
      eventKey: "installment.overdue",
      isActive: true,
    },
  });

  if (rules.length === 0) {
    return { organizationId, checkedRules: 0, alertsTriggered: 0 };
  }

  let alertsTriggered = 0;
  const startOfToday = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );

  for (const rule of rules) {
    const cfg = parseAutomationConfig(rule.configJson);
    const cutoff = new Date(startOfToday.getTime());
    cutoff.setUTCDate(cutoff.getUTCDate() - (cfg.minDaysOverdue ?? 1));

    const overdue = await prisma.receivableInstallment.findMany({
      where: {
        organizationId,
        status: { in: ["SCHEDULED", "BILLED", "PARTIAL", "OVERDUE"] },
        dueDate: { lt: cutoff },
      },
      include: {
        contract: {
          select: { title: true, client: { select: { name: true } } },
        },
      },
      take: 30,
    });

    const recipients =
      cfg.recipientEmails.length > 0
        ? cfg.recipientEmails
        : [clientManifest.brand.supportEmail];

    for (const inst of overdue) {
      const openCents = inst.amountCents - inst.paidCents;
      if (openCents <= 0n) continue;

      for (const to of recipients) {
        const sent = await deliverAutomationEmail({
          organizationId,
          ruleId: rule.id,
          idempotencyKey: `${buildOverdueIdempotencyKey(organizationId, rule.id, inst.id, now)}:${to}`,
          to,
          templateKey: "installment-overdue",
          subject: `Parcela em atraso: ${inst.contract.client.name}`,
          title: "Alerta de parcela em atraso",
          previewText: `${inst.contract.title} (#${inst.installmentNumber}) em aberto.`,
          bodyHtml: `<p>Parcela <strong>#${inst.installmentNumber}</strong> de <strong>${escapeHtml(inst.contract.client.name)}</strong> (${escapeHtml(inst.contract.title)}) vencida em ${inst.dueDate.toISOString().slice(0, 10)}, saldo de <strong>${escapeHtml(formatCents(openCents))}</strong>.</p>`,
        });
        if (sent) alertsTriggered += 1;
      }
    }
  }

  return { organizationId, checkedRules: rules.length, alertsTriggered };
}
