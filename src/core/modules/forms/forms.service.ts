import type { Prisma } from "@prisma/client";
import { recordAuditLog } from "@/core/audit/audit.service";
import type { AuthContext } from "@/core/auth/context";
import { prisma } from "@/core/db/prisma";
import { AppError } from "@/core/errors/app-error";
import {
  CreateFormInputSchema,
  FormSchemaJsonSchema,
  UpdateFormInputSchema,
  type FormFieldDefinition,
} from "./form-schema";

export { getPublicFormBySlug, submitPublicForm } from "./public-forms.service";

export async function countOrganizationForms(
  organizationId: string,
): Promise<number> {
  return prisma.formDefinition.count({
    where: { organizationId },
  });
}

export async function listForms(organizationId: string) {
  return prisma.formDefinition.findMany({
    where: { organizationId },
    orderBy: { createdAt: "asc" },
    include: {
      _count: { select: { submissions: true } },
    },
  });
}

export async function createForm(ctx: AuthContext, rawInput: unknown) {
  const input = CreateFormInputSchema.parse(rawInput);

  const existing = await prisma.formDefinition.findUnique({
    where: {
      organizationId_slug: {
        organizationId: ctx.organizationId,
        slug: input.slug,
      },
    },
  });
  if (existing) {
    throw new AppError(
      "CONFLICT",
      `Ja existe um formulario com o slug '${input.slug}'.`,
    );
  }

  return prisma.$transaction(async (tx) => {
    const created = await tx.formDefinition.create({
      data: {
        organizationId: ctx.organizationId,
        slug: input.slug,
        title: input.title,
        description: input.description ?? null,
        defaultOrigin: input.defaultOrigin,
        isActive: input.isActive,
        schemaJson: JSON.parse(
          JSON.stringify({ fields: input.fields }),
        ) as Prisma.InputJsonValue,
      },
      include: { _count: { select: { submissions: true } } },
    });

    await recordAuditLog(tx, {
      organizationId: ctx.organizationId,
      actorUserId: ctx.userId,
      action: "form.created",
      entityType: "FormDefinition",
      entityId: created.id,
      after: { slug: created.slug, title: created.title },
    });

    return created;
  });
}

export async function updateForm(
  ctx: AuthContext,
  formId: string,
  rawInput: unknown,
) {
  const input = UpdateFormInputSchema.parse(rawInput);

  const existing = await prisma.formDefinition.findFirst({
    where: { id: formId, organizationId: ctx.organizationId },
  });
  if (!existing) {
    throw new AppError("NOT_FOUND", "Formulario nao encontrado.");
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.formDefinition.update({
      where: { id: existing.id, organizationId: ctx.organizationId },
      data: {
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.description !== undefined
          ? { description: input.description }
          : {}),
        ...(input.defaultOrigin !== undefined
          ? { defaultOrigin: input.defaultOrigin }
          : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        ...(input.fields !== undefined
          ? {
              schemaJson: JSON.parse(
                JSON.stringify({ fields: input.fields }),
              ) as Prisma.InputJsonValue,
            }
          : {}),
      },
      include: { _count: { select: { submissions: true } } },
    });

    await recordAuditLog(tx, {
      organizationId: ctx.organizationId,
      actorUserId: ctx.userId,
      action: "form.updated",
      entityType: "FormDefinition",
      entityId: updated.id,
      before: { title: existing.title, isActive: existing.isActive },
      after: { title: updated.title, isActive: updated.isActive },
    });

    return updated;
  });
}

export async function listFormSubmissions(
  organizationId: string,
  formId?: string,
) {
  if (formId) {
    const form = await prisma.formDefinition.findFirst({
      where: { id: formId, organizationId },
      select: { id: true },
    });
    if (!form) {
      throw new AppError("NOT_FOUND", "Formulario nao encontrado.");
    }
  }

  return prisma.formSubmission.findMany({
    where: {
      organizationId,
      ...(formId ? { formId } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      form: { select: { id: true, title: true, slug: true } },
      lead: { select: { id: true, name: true, email: true, status: true } },
    },
  });
}

export function extractFormFields(schemaJson: unknown): FormFieldDefinition[] {
  const parsed = FormSchemaJsonSchema.safeParse(schemaJson);
  return parsed.success ? parsed.data.fields : [];
}
