import { notFound } from "next/navigation";
import { getPublicFormBySlug } from "@/core/modules/forms/forms.service";
import { resolveCampaignLandingPage } from "@/core/modules/public-pages/landing-resolver";
import { LandingPageView } from "@/core/ui/public-blocks/landing-page-view";

export const dynamic = "force-dynamic";

const UTM_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
] as const;

export default async function CampaignLandingPage(props: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ slug }, query] = await Promise.all([
    props.params,
    props.searchParams,
  ]);

  const page = resolveCampaignLandingPage(slug);
  if (!page) {
    notFound();
  }

  const utm: Record<string, string> = {};
  for (const key of UTM_KEYS) {
    const val = query[key];
    if (typeof val === "string" && val.trim().length > 0) {
      utm[key] = val.trim().slice(0, 120);
    }
  }

  let embeddedForm = null;
  if (page.embeddedFormSlug) {
    try {
      embeddedForm = await getPublicFormBySlug(page.embeddedFormSlug);
    } catch {
      embeddedForm = null;
    }
  }

  return (
    <LandingPageView page={page} embeddedForm={embeddedForm} utm={utm} />
  );
}
