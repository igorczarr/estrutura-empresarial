import { z } from "zod";
import { AppError } from "@/core/errors/app-error";

export const ProjectStatusSchema = z.enum([
  "PLANNED",
  "IN_PROGRESS",
  "AWAITING_APPROVAL",
  "COMPLETED",
  "PAUSED",
  "CANCELED",
]);

export const CreateProjectSchema = z.object({
  clientId: z.string().min(1, "Cliente obrigatorio."),
  serviceId: z.string().min(1).optional().or(z.literal("")),
  templateId: z.string().min(1).optional().or(z.literal("")),
  ownerId: z.string().min(1).optional().or(z.literal("")),
  name: z.string().trim().min(2).max(160),
  status: ProjectStatusSchema.default("PLANNED"),
  startDate: z.string().optional().or(z.literal("")),
  dueDate: z.string().optional().or(z.literal("")),
});

export const UpdateProjectSchema = z.object({
  name: z.string().trim().min(2).max(160).optional(),
  status: ProjectStatusSchema.optional(),
  ownerId: z.string().min(1).nullable().optional().or(z.literal("")),
  startDate: z.string().nullable().optional().or(z.literal("")),
  dueDate: z.string().nullable().optional().or(z.literal("")),
});

export const TemplateTaskInputSchema = z.object({
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(500).optional(),
  relativeDueDays: z.coerce.number().int().min(0).max(365).default(7),
  position: z.coerce.number().int().min(0).default(0),
});

export const CreateProjectTemplateSchema = z.object({
  name: z.string().trim().min(2).max(140),
  description: z.string().trim().max(500).optional(),
  serviceId: z.string().min(1).optional().or(z.literal("")),
  tasks: z.array(TemplateTaskInputSchema).max(50).default([]),
});

export const UpdateProjectTemplateSchema = z.object({
  name: z.string().trim().min(2).max(140).optional(),
  description: z.string().trim().max(500).nullable().optional(),
  serviceId: z.string().min(1).nullable().optional().or(z.literal("")),
  tasks: z.array(TemplateTaskInputSchema).max(50).optional(),
});

export const CreateCommentSchema = z
  .object({
    projectId: z.string().min(1).optional(),
    taskId: z.string().min(1).optional(),
    body: z.string().trim().min(1, "Comentario obrigatorio.").max(2000),
    isClientVisible: z.boolean().default(false),
  })
  .refine((data) => Boolean(data.projectId || data.taskId), {
    message: "Informe projectId ou taskId.",
  });

export const FileEntityTypeSchema = z.enum([
  "project",
  "task",
  "client",
  "proposal",
]);

export const RegisterFileAssetSchema = z.object({
  storageKey: z.string().min(5),
  fileName: z.string().trim().min(1).max(180),
  mimeType: z.string().trim().min(3).max(120),
  sizeBytes: z.number().int().positive().max(50 * 1024 * 1024),
  entityType: FileEntityTypeSchema,
  entityId: z.string().min(1),
  isClientVisible: z.boolean().default(false),
});

export function parseOptionalProjectDate(
  raw?: string | null,
): Date | null | undefined {
  if (raw === undefined) return undefined;
  if (!raw || raw.trim() === "") return null;
  const trimmed = raw.trim();
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(trimmed)
    ? new Date(`${trimmed}T00:00:00.000Z`)
    : new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    throw new AppError("VALIDATION_ERROR", "Data informada e invalida.");
  }
  return parsed;
}

export function addDaysUtc(baseDate: Date, days: number): Date {
  const result = new Date(baseDate.getTime());
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}
