import { ClientPlanConfigSchema, type ClientPlanConfig } from "@/core/config/plans";

export const planConfig: ClientPlanConfig = ClientPlanConfigSchema.parse({
  plan: "management",
  quotaOverrides: {},
  enabledModulesOverride: [],
});
