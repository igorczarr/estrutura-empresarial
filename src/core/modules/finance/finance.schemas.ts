import { z } from "zod";

export const CreateContractSchema = z.object({
  clientId: z.string().min(1, "Cliente obrigatorio."),
  projectId: z.string().min(1).optional().or(z.literal("")),
  serviceId: z.string().min(1).optional().or(z.literal("")),
  categoryId: z.string().min(1).optional().or(z.literal("")),
  title: z.string().trim().min(2).max(160),
  totalBrl: z.string().trim().min(1, "Valor obrigatorio."),
  billingMode: z
    .enum(["split_total", "monthly_recurring"])
    .default("split_total"),
  installmentsCount: z.coerce.number().int().min(1).max(60).default(1),
  firstDueDate: z.string().min(8, "Primeiro vencimento obrigatorio."),
});

export const InstallmentActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("bill") }),
  z.object({
    action: z.literal("pay"),
    amountBrl: z.string().trim().min(1, "Valor do pagamento obrigatorio."),
    occurredAt: z.string().optional(),
    notes: z.string().trim().max(300).optional(),
    idempotencyKey: z.string().trim().min(8).max(120).optional(),
  }),
  z.object({ action: z.literal("cancel") }),
]);

export const CreateExpenseSchema = z.object({
  description: z.string().trim().min(2).max(160),
  amountBrl: z.string().trim().min(1, "Valor da despesa obrigatorio."),
  dueDate: z.string().min(8, "Vencimento obrigatorio."),
  categoryId: z.string().min(1).optional().or(z.literal("")),
  projectId: z.string().min(1).optional().or(z.literal("")),
});

export const PayExpenseSchema = z.object({
  occurredAt: z.string().optional(),
  notes: z.string().trim().max(300).optional(),
  idempotencyKey: z.string().trim().min(8).max(120).optional(),
});
