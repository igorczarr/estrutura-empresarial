import { AGENCY_PRESET } from "./agency";
import { CONSULTING_PRESET } from "./consulting";
import { DESIGN_STUDIO_PRESET } from "./design-studio";
import {
  NichePresetIdSchema,
  type NichePresetDefinition,
  type NichePresetId,
} from "./types";

export { NichePresetIdSchema };
export type {
  NichePresetDefinition,
  NichePresetId,
  PresetFinancialCategory,
  PresetFormField,
  PresetPipelineStage,
  PresetProjectTemplate,
  PresetServiceItem,
} from "./types";

const PRESET_REGISTRY: Record<NichePresetId, NichePresetDefinition> = {
  agency: AGENCY_PRESET,
  consulting: CONSULTING_PRESET,
  "design-studio": DESIGN_STUDIO_PRESET,
};

export function getNichePreset(id: NichePresetId): NichePresetDefinition {
  return PRESET_REGISTRY[id];
}

export function listNichePresets(): readonly NichePresetDefinition[] {
  return [AGENCY_PRESET, CONSULTING_PRESET, DESIGN_STUDIO_PRESET];
}
