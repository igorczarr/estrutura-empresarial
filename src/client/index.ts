import { brandConfig } from "./brand.config";
import { clientExtensions } from "./extensions";
import { campaignLandingPages, landingConfig } from "./pages/landing.config";
import { linkpageConfig } from "./pages/linkpage.config";
import { planConfig } from "./plan.config";
import { presetConfig } from "./preset.config";

export const clientManifest = {
  brand: brandConfig,
  plan: planConfig,
  presetId: presetConfig.presetId,
  pages: {
    linkpage: linkpageConfig,
    landing: landingConfig,
    campaignLandings: campaignLandingPages,
  },
  extensions: clientExtensions,
} as const;

export type ClientManifest = typeof clientManifest;
