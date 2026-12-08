import { z } from "zod";
import { clientManifest } from "@/client";
import { prisma } from "@/core/db/prisma";
import { sendBrandedEmail } from "@/core/infra/email/resend.adapter";
import { dispatchDurableJob } from "@/core/infra/jobs/trigger.client";
import { logger } from "@/core/infra/telemetry/logger";

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function resolveNotificationRecipients(metadataJson: unknown): string[] {
  if (metadataJson && typeof metadataJson === "object") {
    const rawList = (metadataJson as Record<string, unknown>)
      .leadNotificationEmails;
    if (Array.isArray(rawList)) {
      const valid = rawList.filter(
        (item): item is string =>
          typeof item === "string" && z.string().email().safeParse(item).success,
      );
      if (valid.length > 0) {
        return Array.from(new Set(valid));
      }
    }
  }
  return [clientManifest.brand.supportEmail];
}

export interface LeadNotificationInput {
  organizationId: string;
  leadId: string;
  leadName: string;
  leadEmail: string | null;
  leadPhone: string | null;
  companyName: string | null;
  formTitle: string;
  origin: string;
}

export async function notifyNewLeadCaptured(
  input: LeadNotificationInput,
): Promise<void> {
  try {
    const [settings, activeLeadRules] = await Promise.all([
      prisma.organizationSettings.findUnique({
        where: { organizationId: input.organizationId },
        select: { metadataJson: true },
      }),
      prisma.automationRule.findMany({
        where: {
          organizationId: input.organizationId,
          eventKey: "lead.created",
          isActive: true,
        },
        select: { configJson: true },
      }),
    ]);

    const ruleEmails = activeLeadRules.flatMap((rule) =>
      resolveNotificationRecipients(
        rule.configJson && typeof rule.configJson === "object"
          ? {
              leadNotificationEmails: (rule.configJson as Record<string, unknown>)
                .recipientEmails,
            }
          : null,
      ),
    );
    const recipients =
      ruleEmails.length > 0
        ? Array.from(new Set(ruleEmails))
        : resolveNotificationRecipients(settings?.metadataJson);
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, "");
    const ctaHref = baseUrl ? `${baseUrl}/crm` : undefined;

    const bodyHtml = [
      `<p>Um novo lead foi capturado atraves do formulario <strong>${escapeHtml(input.formTitle)}</strong>.</p>`,
      `<ul style="padding-left:18px;margin:12px 0;">`,
      `<li><strong>Nome:</strong> ${escapeHtml(input.leadName)}</li>`,
      input.companyName
        ? `<li><strong>Empresa:</strong> ${escapeHtml(input.companyName)}</li>`
        : "",
      input.leadEmail
        ? `<li><strong>E-mail:</strong> ${escapeHtml(input.leadEmail)}</li>`
        : "",
      input.leadPhone
        ? `<li><strong>Telefone:</strong> ${escapeHtml(input.leadPhone)}</li>`
        : "",
      `<li><strong>Origem:</strong> ${escapeHtml(input.origin)}</li>`,
      `</ul>`,
      `<p>Uma oportunidade ja foi criada automaticamente no primeiro estagio do funil comercial.</p>`,
    ]
      .filter(Boolean)
      .join("");

    const subject = `Novo lead: ${input.leadName} (${input.formTitle})`;
    const title = "Novo lead capturado";
    const previewText = `${input.leadName} enviou o formulario ${input.formTitle}.`;

    for (const recipient of recipients) {
      const idempotencyKey = `lead-captured:${input.organizationId}:${input.leadId}:${recipient}`;
      try {
        await dispatchDurableJob({
          organizationId: input.organizationId,
          jobName: "send-branded-email",
          idempotencyKey,
          payload: {
            to: recipient,
            templateKey: "lead-captured",
            subject,
            title,
            previewText,
            bodyHtml,
            ctaLabel: ctaHref ? "Abrir CRM" : undefined,
            ctaHref,
            idempotencyKey,
          },
        });
      } catch (triggerError) {
        logger.warn("lead_notification_trigger_fallback", {
          organizationId: input.organizationId,
          leadId: input.leadId,
          reason:
            triggerError instanceof Error
              ? triggerError.message
              : "trigger_unavailable",
        });

        try {
          const direct = await sendBrandedEmail({
            organizationId: input.organizationId,
            to: recipient,
            templateKey: "lead-captured",
            subject,
            content: {
              title,
              previewText,
              bodyHtml,
              ctaLabel: ctaHref ? "Abrir CRM" : undefined,
              ctaHref,
            },
          });

          await prisma.automationExecutionLog.updateMany({
            where: {
              idempotencyKey,
              organizationId: input.organizationId,
            },
            data: {
              status: direct.status === "SENT" ? "SUCCEEDED" : "FAILED",
              executedAt: new Date(),
            },
          });
        } catch (directError) {
          logger.warn("lead_notification_direct_failed", {
            organizationId: input.organizationId,
            leadId: input.leadId,
            reason:
              directError instanceof Error
                ? directError.message
                : "resend_failed",
          });
        }
      }
    }
  } catch (error) {
    logger.warn("lead_notification_skipped", {
      organizationId: input.organizationId,
      leadId: input.leadId,
      reason: error instanceof Error ? error.message : "unknown_error",
    });
  }
}
