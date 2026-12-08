import type { Prisma } from "@prisma/client";
import { prisma } from "@/core/db/prisma";
import { resolveDeploymentOrganization } from "@/core/db/tenant-scope";
import { AppError } from "@/core/errors/app-error";
import { notifyNewLeadCaptured } from "@/core/infra/notifications/lead-notifications";
import { validateDynamicSubmission } from "./form-schema";
import { extractFormFields } from "./forms.service";

export async function getPublicFormBySlug(slug: string) {
  const org = await resolveDeploymentOrganization(prisma);
  const form = await prisma.formDefinition.findFirst({
    where: {
      organizationId: org.id,
      slug,
      isActive: true,
    },
  });

  if (!form) {
    return null;
  }

  return {
    id: form.id,
    organizationId: org.id,
    organizationName: org.name,
    slug: form.slug,
    title: form.title,
    description: form.description,
    fields: extractFormFields(form.schemaJson),
  };
}

export async function submitPublicForm(
  slug: string,
  rawPayload: Record<string, unknown>,
  meta: { originSource?: string; utm?: Record<string, string> },
) {
  const org = await resolveDeploymentOrganization(prisma);
  const form = await prisma.formDefinition.findFirst({
    where: {
      organizationId: org.id,
      slug,
      isActive: true,
    },
  });

  if (!form) {
    throw new AppError(
      "NOT_FOUND",
      "Formulario nao encontrado ou desativado.",
    );
  }

  const fields = extractFormFields(form.schemaJson);
  const validated = validateDynamicSubmission(fields, rawPayload);
  const origin =
    meta.originSource?.trim() ||
    meta.utm?.utm_source?.trim() ||
    form.defaultOrigin;

  const created = await prisma.$transaction(async (tx) => {
    const customValues: Record<string, string> = {
      ...validated.customValues,
      ...(validated.lead.notes ? { notes: validated.lead.notes } : {}),
    };

    const lead = await tx.lead.create({
      data: {
        organizationId: org.id,
        name: validated.lead.name,
        email: validated.lead.email,
        phone: validated.lead.phone,
        companyName: validated.lead.companyName,
        origin,
        status: "NEW",
        customValuesJson: customValues as Prisma.InputJsonValue,
      },
    });

    const submission = await tx.formSubmission.create({
      data: {
        organizationId: org.id,
        formId: form.id,
        leadId: lead.id,
        payloadJson: validated.normalizedPayload as Prisma.InputJsonValue,
        originSource: origin,
        utmJson:
          meta.utm && Object.keys(meta.utm).length > 0
            ? (meta.utm as Prisma.InputJsonValue)
            : undefined,
      },
    });

    const firstStage = await tx.pipelineStage.findFirst({
      where: {
        organizationId: org.id,
        isWon: false,
        isLost: false,
      },
      orderBy: { position: "asc" },
    });

    let opportunityId: string | null = null;
    if (firstStage) {
      const oppTitle = `${lead.companyName || lead.name} — ${form.title}`;
      const opportunity = await tx.opportunity.create({
        data: {
          organizationId: org.id,
          leadId: lead.id,
          stageId: firstStage.id,
          title: oppTitle.slice(0, 140),
          estimatedCents: 0n,
          status: "OPEN",
        },
      });
      opportunityId = opportunity.id;
    }

    await tx.activityLog.create({
      data: {
        organizationId: org.id,
        leadId: lead.id,
        opportunityId,
        type: "FORM_SUBMISSION",
        summary: `Lead capturado via formulario "${form.title}" (${origin}).`,
      },
    });

    return {
      submissionId: submission.id,
      leadId: lead.id,
      opportunityId,
      leadName: lead.name,
      leadEmail: lead.email,
      leadPhone: lead.phone,
      companyName: lead.companyName,
    };
  });

  await notifyNewLeadCaptured({
    organizationId: org.id,
    leadId: created.leadId,
    leadName: created.leadName,
    leadEmail: created.leadEmail,
    leadPhone: created.leadPhone,
    companyName: created.companyName,
    formTitle: form.title,
    origin,
  });

  return {
    submissionId: created.submissionId,
    leadId: created.leadId,
    opportunityId: created.opportunityId,
  };
}
