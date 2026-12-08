import { NichePresetIdSchema, type NichePresetId } from "@/core/config/presets";

export const presetConfig: { presetId: NichePresetId } = {
  presetId: NichePresetIdSchema.parse("agency"),
};
