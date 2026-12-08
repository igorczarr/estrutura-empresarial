import { z } from "zod";
import { cents, parseBrlToCents } from "@/core/modules/finance/money";

export const LeadStatusSchema = z.enum([
  "NEW",
  "QUALIFIED",
  "DISQUALIFIED",
  "CONVERTED",
]);

export const CreateLeadSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().optional().or(z.literal("")),
  phone: z.string().trim().max(40).optional(),
  companyName: z.string().trim().max(120).optional(),
  origin: z.string().trim().max(80).optional(),
});

export const UpdateLeadSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  email: z.string().trim().email().nullable().optional().or(z.literal("")),
  phone: z.string().trim().max(40).nullable().optional(),
  companyName: z.string().trim().max(120).nullable().optional(),
  origin: z.string().trim().max(80).nullable().optional(),
  status: LeadStatusSchema.optional(),
});

export const CreateClientSchema = z.object({
  name: z.string().trim().min(2).max(140),
  tradeName: z.string().trim().max(140).optional(),
  document: z.string().trim().max(32).optional(),
  email: z.string().trim().email().optional().or(z.literal("")),
  phone: z.string().trim().max(40).optional(),
  segment: z.string().trim().max(80).optional(),
});

export const UpdateClientSchema = z.object({
  name: z.string().trim().min(2).max(140).optional(),
  tradeName: z.string().trim().max(140).nullable().optional(),
  document: z.string().trim().max(32).nullable().optional(),
  email: z.string().trim().email().nullable().optional().or(z.literal("")),
  phone: z.string().trim().max(40).nullable().optional(),
  segment: z.string().trim().max(80).nullable().optional(),
  isActive: z.boolean().optional(),
});

export const CreateOpportunitySchema = z.object({
  title: z.string().trim().min(2).max(140),
  stageId: z.string().min(1).optional(),
  leadId: z.string().min(1).optional(),
  clientId: z.string().min(1).optional(),
  estimatedBrl: z.string().trim().optional(),
  estimatedCents: z.number().int().nonnegative().optional(),
  nextActionAt: z.string().datetime().optional().or(z.literal("")),
  nextActionNote: z.string().trim().max(240).optional(),
});

export const UpdateOpportunitySchema = z.object({
  title: z.string().trim().min(2).max(140).optional(),
  stageId: z.string().min(1).optional(),
  clientId: z.string().min(1).nullable().optional(),
  estimatedBrl: z.string().trim().optional(),
  estimatedCents: z.number().int().nonnegative().optional(),
  lossReason: z.string().trim().max(240).nullable().optional(),
  nextActionAt: z.string().datetime().nullable().optional().or(z.literal("")),
  nextActionNote: z.string().trim().max(240).nullable().optional(),
});

export const CreateActivitySchema = z.object({
  leadId: z.string().min(1).optional(),
  clientId: z.string().min(1).optional(),
  opportunityId: z.string().min(1).optional(),
  type: z.string().trim().min(2).max(40).default("NOTE"),
  summary: z.string().trim().min(2).max(500),
});

export function parseOptionalMoneyCents(
  estimatedBrl?: string,
  estimatedCents?: number,
): bigint | undefined {
  if (typeof estimatedCents === "number") {
    return cents(estimatedCents);
  }
  if (estimatedBrl !== undefined) {
    const trimmed = estimatedBrl.trim();
    if (!trimmed) return 0n;
    return parseBrlToCents(trimmed);
  }
  return undefined;
}
