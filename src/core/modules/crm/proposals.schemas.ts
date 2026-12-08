import { z } from "zod";

export const ProposalStatusSchema = z.enum([
  "DRAFT",
  "SENT",
  "ACCEPTED",
  "REJECTED",
  "EXPIRED",
]);

export const CreateProposalSchema = z.object({
  opportunityId: z.string().min(1, "Oportunidade obrigatoria."),
  title: z.string().trim().min(2, "Titulo obrigatorio.").max(160),
  totalBrl: z.string().trim().optional(),
  totalCents: z.number().int().nonnegative().optional(),
  validUntil: z.string().optional().or(z.literal("")),
  notes: z.string().trim().max(4000).optional(),
});

export const UpdateProposalSchema = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  totalBrl: z.string().trim().optional(),
  totalCents: z.number().int().nonnegative().optional(),
  validUntil: z.string().nullable().optional().or(z.literal("")),
  notes: z.string().trim().max(4000).nullable().optional(),
  status: ProposalStatusSchema.optional(),
});

export function formatProposalCode(year: number, seq: number): string {
  const safeSeq = Math.max(1, Math.trunc(seq));
  return `PROP-${year}-${String(safeSeq).padStart(3, "0")}`;
}

export function extractMaxProposalSeqForYear(
  codes: readonly string[],
  year: number,
): number {
  const prefix = `PROP-${year}-`;
  let max = 0;
  for (const code of codes) {
    if (!code.startsWith(prefix)) continue;
    const suffix = code.slice(prefix.length);
    const parsed = Number.parseInt(suffix, 10);
    if (Number.isFinite(parsed) && parsed > max) {
      max = parsed;
    }
  }
  return max;
}
