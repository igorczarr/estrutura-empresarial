import { z } from "zod";

export const NichePresetIdSchema = z.enum([
  "agency",
  "consulting",
  "design-studio",
]);
export type NichePresetId = z.infer<typeof NichePresetIdSchema>;

export interface PresetPipelineStage {
  name: string;
  slug: string;
  position: number;
  isWon: boolean;
  isLost: boolean;
  colorToken: "neutral" | "info" | "warning" | "positive" | "danger";
}

export interface PresetFinancialCategory {
  name: string;
  slug: string;
  type: "INCOME" | "EXPENSE";
}

export interface PresetServiceItem {
  name: string;
  slug: string;
  description: string;
  defaultPriceCents: number;
  isRecurring: boolean;
}

export interface PresetProjectTemplate {
  name: string;
  description: string;
  serviceSlug: string;
  tasks: ReadonlyArray<{
    title: string;
    description: string;
    relativeDueDays: number;
    position: number;
  }>;
}

export interface PresetFormField {
  key: string;
  label: string;
  type: "text" | "email" | "tel" | "textarea" | "select";
  required: boolean;
  options?: readonly string[];
}

export interface NichePresetDefinition {
  id: NichePresetId;
  label: string;
  description: string;
  pipelineStages: readonly PresetPipelineStage[];
  financialCategories: readonly PresetFinancialCategory[];
  services: readonly PresetServiceItem[];
  projectTemplates: readonly PresetProjectTemplate[];
  defaultLeadForm: {
    slug: string;
    title: string;
    description: string;
    defaultOrigin: string;
    fields: readonly PresetFormField[];
  };
}
