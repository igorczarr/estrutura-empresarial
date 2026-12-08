import { notFound } from "next/navigation";
import { clientManifest } from "@/client";
import { getPublicFormBySlug } from "@/core/modules/forms/forms.service";
import { PublicFormClient } from "@/core/ui/modules/forms/public-form-client";

export const dynamic = "force-dynamic";

const UTM_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
] as const;

export default async function PublicFormPage(props: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ slug }, query] = await Promise.all([
    props.params,
    props.searchParams,
  ]);

  const form = await getPublicFormBySlug(slug);
  if (!form) {
    notFound();
  }

  const utm: Record<string, string> = {};
  for (const key of UTM_KEYS) {
    const val = query[key];
    if (typeof val === "string" && val.trim().length > 0) {
      utm[key] = val.trim().slice(0, 120);
    }
  }

  return (
    <main className="min-h-screen bg-canvas px-4 py-10 sm:py-16">
      <div className="mx-auto max-w-2xl space-y-6">
        <PublicFormClient
          slug={form.slug}
          title={form.title}
          description={form.description}
          commercialName={clientManifest.brand.commercialName}
          fields={form.fields}
          utm={utm}
        />
        <p className="text-center text-xs text-ink-muted">
          {clientManifest.brand.commercialName} · Atendimento estruturado
        </p>
      </div>
    </main>
  );
}
