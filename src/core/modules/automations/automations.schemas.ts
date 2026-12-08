import { z } from "zod";

export const AutomationEventKeySchema = z.enum([
  "lead.created",
  "opportunity.won",
  "project.completed",
  "installment.overdue",
]);
export type AutomationEventKey = z.infer<typeof AutomationEventKeySchema>;

export const AutomationConfigSchema = z.object({
  recipientEmails: z.array(z.string().trim().email()).max(10).default([]),
  templateId: z.string().min(1).optional().or(z.literal("")),
  autoCreateProject: z.boolean().default(false),
  notifyClient: z.boolean().default(false),
  minDaysOverdue: z.coerce.number().int().min(0).max(90).default(1),
});
export type AutomationRuleConfig = z.infer<typeof AutomationConfigSchema>;

export const CreateAutomationRuleSchema = z.object({
  name: z.string().trim().min(2, "Nome da regra obrigatorio.").max(120),
  eventKey: AutomationEventKeySchema,
  isActive: z.boolean().default(true),
  config: AutomationConfigSchema.default({}),
});

export const UpdateAutomationRuleSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  isActive: z.boolean().optional(),
  config: AutomationConfigSchema.optional(),
});

export function buildOverdueIdempotencyKey(
  organizationId: string,
  ruleId: string,
  installmentId: string,
  dateUtc: Date,
): string {
  const ymd = dateUtc.toISOString().slice(0, 10);
  return `auto:overdue:${organizationId}:${ruleId}:${installmentId}:${ymd}`;
}

export function buildOpportunityWonIdempotencyKey(
  organizationId: string,
  ruleId: string,
  opportunityId: string,
): string {
  return `auto:opp-won:${organizationId}:${ruleId}:${opportunityId}`;
}

export function parseAutomationConfig(raw: unknown): AutomationRuleConfig {
  const parsed = AutomationConfigSchema.safeParse(raw ?? {});
  return parsed.success
    ? parsed.data
    : {
        recipientEmails: [],
        autoCreateProject: false,
        notifyClient: false,
        minDaysOverdue: 1,
      };
}
