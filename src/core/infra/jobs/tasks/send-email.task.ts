import { task } from "@trigger.dev/sdk/v3";
import { z } from "zod";
import { prisma } from "@/core/db/prisma";
import { sendBrandedEmail } from "@/core/infra/email/resend.adapter";

const SendEmailJobPayloadSchema = z.object({
  organizationId: z.string().min(1),
  to: z.string().email(),
  templateKey: z.string().min(1),
  subject: z.string().min(1),
  title: z.string().min(1),
  previewText: z.string().min(1),
  bodyHtml: z.string().min(1),
  ctaLabel: z.string().optional(),
  ctaHref: z.string().optional(),
  idempotencyKey: z.string().min(1).optional(),
});

export const sendEmailTask = task({
  id: "send-branded-email",
  retry: {
    maxAttempts: 3,
  },
  run: async (rawPayload: unknown) => {
    const payload = SendEmailJobPayloadSchema.parse(rawPayload);

    const result = await sendBrandedEmail({
      organizationId: payload.organizationId,
      to: payload.to,
      templateKey: payload.templateKey,
      subject: payload.subject,
      content: {
        title: payload.title,
        previewText: payload.previewText,
        bodyHtml: payload.bodyHtml,
        ctaLabel: payload.ctaLabel,
        ctaHref: payload.ctaHref,
      },
    });

    if (payload.idempotencyKey) {
      await prisma.automationExecutionLog.updateMany({
        where: {
          idempotencyKey: payload.idempotencyKey,
          organizationId: payload.organizationId,
        },
        data: {
          status: result.status === "SENT" ? "SUCCEEDED" : "FAILED",
          executedAt: new Date(),
        },
      });
    }

    return result;
  },
});
