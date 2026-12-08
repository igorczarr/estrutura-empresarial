import { getPublicFormBySlug } from "@/core/modules/forms/forms.service";
import { resolvePrimaryLandingPage } from "@/core/modules/public-pages/landing-resolver";
import { LandingPageView } from "@/core/ui/public-blocks/landing-page-view";
import { LinkpageView } from "@/core/ui/public-blocks/linkpage-view";

export const dynamic = "force-dynamic";

const UTM_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
] as const;

function extractUtm(
  query: Record<string, string | string[] | undefined>,
): Record<string, string> {
  const utm: Record<string, string> = {};
  for (const key of UTM_KEYS) {
    const val = query[key];
    if (typeof val === "string" && val.trim().length > 0) {
      utm[key] = val.trim().slice(0, 120);
    }
  }
  return utm;
}

export default async function HomePage(props: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const landing = resolvePrimaryLandingPage();
  if (!landing) {
    return <LinkpageView />;
  }

  const query = await props.searchParams;
  const utm = extractUtm(query);

  let embeddedForm = null;
  if (landing.embeddedFormSlug) {
    try {
      embeddedForm = await getPublicFormBySlug(landing.embeddedFormSlug);
    } catch {
      embeddedForm = null;
    }
  }

  return (
    <LandingPageView
      page={landing}
      embeddedForm={embeddedForm}
      utm={utm}
    />
  );
}
