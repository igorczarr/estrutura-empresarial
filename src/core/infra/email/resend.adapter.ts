import { Resend } from "resend";
import { getServerEnv } from "@/core/config/env";
import { prisma } from "@/core/db/prisma";
import { logger } from "@/core/infra/telemetry/logger";
import {
  renderBrandedEmailHtml,
  type BrandedEmailContent,
} from "./templates/base-layout";

export interface EmailClient {
  send(payload: {
    from: string;
    to: string;
    subject: string;
    html: string;
  }): Promise<{ id: string | null; error: string | null }>;
}

function createResendClient(apiKey: string): EmailClient {
  const resend = new Resend(apiKey);
  return {
    async send(payload) {
      const response = await resend.emails.send(payload);
      if (response.error) {
        return { id: null, error: response.error.message };
      }
      return { id: response.data?.id ?? null, error: null };
    },
  };
}

export interface SendBrandedEmailInput {
  organizationId: string;
  to: string;
  templateKey: string;
  subject: string;
  content: BrandedEmailContent;
  clientOverride?: EmailClient;
}

export async function sendBrandedEmail(
  input: SendBrandedEmailInput,
): Promise<{ messageId: string | null; status: "SENT" | "FAILED" }> {
  const env = getServerEnv();
  const emailClient = input.clientOverride ?? createResendClient(env.RESEND_API_KEY);
  const html = renderBrandedEmailHtml(input.content);

  const result = await emailClient.send({
    from: env.EMAIL_FROM,
    to: input.to,
    subject: input.subject,
    html,
  });

  const status = result.error ? "FAILED" : "SENT";

  await prisma.notificationLog.create({
    data: {
      organizationId: input.organizationId,
      recipientEmail: input.to,
      templateKey: input.templateKey,
      subject: input.subject,
      providerMessageId: result.id,
      status,
      errorMessage: result.error,
    },
  });

  if (result.error) {
    logger.warn("email_send_failed", {
      organizationId: input.organizationId,
      templateKey: input.templateKey,
      error: result.error,
    });
  }

  return { messageId: result.id, status };
}
