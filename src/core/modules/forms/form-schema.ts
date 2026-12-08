import { z } from "zod";
import { AppError } from "@/core/errors/app-error";

export const FormFieldTypeSchema = z.enum([
  "text",
  "email",
  "tel",
  "textarea",
  "select",
  "number",
  "url",
]);
export type FormFieldType = z.infer<typeof FormFieldTypeSchema>;

export const FormFieldDefinitionSchema = z.object({
  key: z
    .string()
    .trim()
    .regex(
      /^[a-zA-Z][a-zA-Z0-9_]{1,40}$/,
      "Chave do campo deve iniciar com letra e conter apenas letras, numeros ou _.",
    ),
  label: z.string().trim().min(1, "Rotulo obrigatorio").max(80),
  type: FormFieldTypeSchema,
  required: z.boolean().default(false),
  placeholder: z.string().trim().max(120).optional(),
  options: z.array(z.string().trim().min(1).max(80)).max(30).optional(),
});
export type FormFieldDefinition = z.infer<typeof FormFieldDefinitionSchema>;

export const FormSchemaJsonSchema = z.object({
  fields: z
    .array(FormFieldDefinitionSchema)
    .min(1, "O formulario precisa de pelo menos 1 campo.")
    .max(30),
});

export const FormSlugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Slug deve conter apenas letras minusculas, numeros e hifens.",
  )
  .min(2)
  .max(64);

export const CreateFormInputSchema = z.object({
  slug: FormSlugSchema,
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().max(300).optional(),
  defaultOrigin: z.string().trim().min(2).max(80).default("Formulario"),
  isActive: z.boolean().default(true),
  fields: FormSchemaJsonSchema.shape.fields,
});

export const UpdateFormInputSchema = z.object({
  title: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(300).nullable().optional(),
  defaultOrigin: z.string().trim().min(2).max(80).optional(),
  isActive: z.boolean().optional(),
  fields: FormSchemaJsonSchema.shape.fields.optional(),
});

export interface ValidatedDynamicSubmission {
  normalizedPayload: Record<string, string>;
  lead: {
    name: string;
    email: string | null;
    phone: string | null;
    companyName: string | null;
    notes: string | null;
  };
  customValues: Record<string, string>;
}

const STANDARD_KEYS = new Set(["name", "email", "phone", "companyName", "notes"]);

export function validateDynamicSubmission(
  fields: readonly FormFieldDefinition[],
  rawPayload: Record<string, unknown>,
): ValidatedDynamicSubmission {
  const fieldErrors: Record<string, string> = {};
  const normalizedPayload: Record<string, string> = {};

  for (const field of fields) {
    const raw = rawPayload[field.key];
    const value =
      typeof raw === "string"
        ? raw.trim()
        : typeof raw === "number" && Number.isFinite(raw)
          ? String(raw)
          : "";

    if (field.required && !value) {
      fieldErrors[field.key] = `O campo "${field.label}" e obrigatorio.`;
      continue;
    }

    if (!value) {
      continue;
    }

    if (field.type === "email" && !z.string().email().safeParse(value).success) {
      fieldErrors[field.key] = `Informe um e-mail valido em "${field.label}".`;
      continue;
    }

    if (field.type === "url" && !z.string().url().safeParse(value).success) {
      fieldErrors[field.key] = `Informe uma URL valida em "${field.label}".`;
      continue;
    }

    if (field.type === "number" && Number.isNaN(Number(value))) {
      fieldErrors[field.key] = `Informe um numero valido em "${field.label}".`;
      continue;
    }

    if (
      field.type === "select" &&
      field.options &&
      field.options.length > 0 &&
      !field.options.includes(value)
    ) {
      fieldErrors[field.key] = `Opcao invalida selecionada em "${field.label}".`;
      continue;
    }

    normalizedPayload[field.key] = value;
  }

  if (Object.keys(fieldErrors).length > 0) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Verifique os campos obrigatorios do formulario.",
      { fieldErrors },
    );
  }

  const firstTextFallback = fields.find(
    (f) => f.type === "text" && normalizedPayload[f.key],
  );
  const name =
    normalizedPayload.name ||
    normalizedPayload.companyName ||
    (firstTextFallback ? normalizedPayload[firstTextFallback.key] : "") ||
    normalizedPayload.email ||
    "Lead sem nome";

  const customValues: Record<string, string> = {};
  for (const [k, v] of Object.entries(normalizedPayload)) {
    if (!STANDARD_KEYS.has(k)) {
      customValues[k] = v;
    }
  }

  return {
    normalizedPayload,
    lead: {
      name,
      email: normalizedPayload.email ?? null,
      phone: normalizedPayload.phone ?? null,
      companyName: normalizedPayload.companyName ?? null,
      notes: normalizedPayload.notes ?? null,
    },
    customValues,
  };
}
