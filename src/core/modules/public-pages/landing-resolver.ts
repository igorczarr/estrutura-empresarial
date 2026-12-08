import { clientManifest } from "@/client";
import {
  assertQuota,
  hasModule,
  resolveActivePlan,
  resolveQuotas,
  type ClientPlanConfig,
  type ModuleKey,
  type PlanTier,
} from "@/core/config/plans";

export function countDeclaredPublicPages(
  campaignCount: number,
  hasLandingModule: boolean,
): number {
  const safeCampaigns = Math.max(0, Math.trunc(campaignCount));
  return 1 + (hasLandingModule ? 1 + safeCampaigns : 0);
}

export function assertPublicPagesWithinQuota(
  plan: PlanTier,
  quotaOverrides: ClientPlanConfig["quotaOverrides"],
  extraModules: readonly ModuleKey[],
  campaignCount: number,
): void {
  const hasLandingModule = hasModule(plan, "landing_pages", extraModules);
  const quotas = resolveQuotas(plan, quotaOverrides);
  const declared = countDeclaredPublicPages(campaignCount, hasLandingModule);
  assertQuota("publicPages", declared, quotas.publicPages, 0);
}

export function resolvePrimaryLandingPage() {
  const plan = resolveActivePlan(
    clientManifest.plan,
    process.env.CLIENT_PLAN_OVERRIDE,
  );
  if (!hasModule(plan, "landing_pages", clientManifest.plan.enabledModulesOverride)) {
    return null;
  }
  return clientManifest.pages.landing;
}

export function resolveCampaignLandingPage(slug: string) {
  const plan = resolveActivePlan(
    clientManifest.plan,
    process.env.CLIENT_PLAN_OVERRIDE,
  );
  const extraModules = clientManifest.plan.enabledModulesOverride;
  if (!hasModule(plan, "landing_pages", extraModules)) {
    return null;
  }

  const quotas = resolveQuotas(plan, clientManifest.plan.quotaOverrides);
  const maxCampaignSlots = Math.max(0, quotas.publicPages - 2);
  const allowedCampaigns = clientManifest.pages.campaignLandings.slice(
    0,
    maxCampaignSlots,
  );
  return allowedCampaigns.find((page) => page.slug === slug) ?? null;
}
