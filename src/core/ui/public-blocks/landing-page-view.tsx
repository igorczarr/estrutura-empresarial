import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { clientManifest } from "@/client";
import type { FormFieldDefinition } from "@/core/modules/forms/form-schema";
import { PublicFormClient } from "@/core/ui/modules/forms/public-form-client";
import { Badge } from "@/core/ui/primitives/badge";
import { Button } from "@/core/ui/primitives/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/primitives/card";

type LandingConfig = (typeof clientManifest.pages)["landing"];

export interface EmbeddedFormData {
  slug: string;
  title: string;
  description: string | null;
  fields: readonly FormFieldDefinition[];
}

interface LandingPageViewProps {
  page: LandingConfig;
  embeddedForm?: EmbeddedFormData | null;
  utm?: Record<string, string>;
}

export function LandingPageView({
  page,
  embeddedForm,
  utm = {},
}: LandingPageViewProps) {
  const { brand } = clientManifest;

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="border-b border-border bg-surface/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="text-sm font-semibold tracking-tight text-ink">
              {brand.commercialName}
            </span>
            <Badge tone="neutral" className="hidden sm:inline-flex">
              {brand.tagline}
            </Badge>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/links"
              className="text-xs font-medium text-ink-muted hover:text-ink"
            >
              Canais
            </Link>
            <Button asChild size="sm" variant="secondary">
              <Link href="/sign-in">Area do cliente / equipe</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-16 px-4 py-14 sm:px-6 sm:py-20">
        <section className="max-w-3xl space-y-6">
          <Badge tone="accent">{page.eyebrow}</Badge>
          <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-5xl sm:leading-[1.1]">
            {page.headline}
          </h1>
          <p className="text-base leading-relaxed text-ink-muted sm:text-lg">
            {page.subheadline}
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button asChild size="lg">
              <Link href={page.primaryCtaHref}>
                {page.primaryCtaLabel}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            {page.secondaryCtaLabel && page.secondaryCtaHref ? (
              <Button asChild size="lg" variant="secondary">
                <Link href={page.secondaryCtaHref}>{page.secondaryCtaLabel}</Link>
              </Button>
            ) : null}
          </div>
        </section>

        {page.metrics && page.metrics.length > 0 ? (
          <section className="grid gap-4 rounded-[var(--radius-brand)] border border-border bg-surface p-6 sm:grid-cols-3">
            {page.metrics.map((metric) => (
              <div key={metric.label} className="space-y-1">
                <p className="font-mono text-2xl font-semibold text-ink">
                  {metric.value}
                </p>
                <p className="text-xs text-ink-muted">{metric.label}</p>
              </div>
            ))}
          </section>
        ) : null}

        <section className="space-y-5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Pilares de Execucao
          </h2>
          <div className="grid gap-4 md:grid-cols-3">
            {page.pillars.map((pillar) => (
              <Card key={pillar.title}>
                <CardHeader>
                  <CardTitle className="text-base">{pillar.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-ink-muted">
                    {pillar.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {page.offerings && page.offerings.length > 0 ? (
          <section className="space-y-5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Frentes de Atuacao
            </h2>
            <div className="grid gap-4 md:grid-cols-2">
              {page.offerings.map((offer) => (
                <Card key={offer.title}>
                  <CardHeader>
                    <CardTitle className="text-base">{offer.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="text-sm text-ink-muted">{offer.summary}</p>
                    <ul className="space-y-1.5 text-xs text-ink">
                      {offer.highlights.map((item) => (
                        <li key={item} className="flex items-center gap-2">
                          <Check className="h-3.5 w-3.5 shrink-0 text-positive" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        ) : null}

        {page.faq && page.faq.length > 0 ? (
          <section className="space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Perguntas Frequentes
            </h2>
            <div className="grid gap-3 md:grid-cols-2">
              {page.faq.map((item) => (
                <Card key={item.question}>
                  <CardContent className="space-y-1.5 pt-4">
                    <p className="text-sm font-semibold text-ink">
                      {item.question}
                    </p>
                    <p className="text-xs leading-relaxed text-ink-muted">
                      {item.answer}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        ) : null}

        {embeddedForm ? (
          <section id="diagnostico" className="mx-auto max-w-2xl scroll-mt-10">
            <PublicFormClient
              slug={embeddedForm.slug}
              title={embeddedForm.title}
              description={embeddedForm.description}
              commercialName={brand.commercialName}
              fields={embeddedForm.fields}
              utm={utm}
            />
          </section>
        ) : page.finalCta ? (
          <section
            id="diagnostico"
            className="flex flex-col items-start justify-between gap-4 rounded-[var(--radius-brand)] border border-border bg-surface p-8 sm:flex-row sm:items-center"
          >
            <div className="space-y-1">
              <h2 className="text-xl font-semibold text-ink">
                {page.finalCta.headline}
              </h2>
              <p className="text-sm text-ink-muted">
                {page.finalCta.description}
              </p>
            </div>
            <Button asChild size="lg">
              <Link href={page.finalCta.buttonHref}>
                {page.finalCta.buttonLabel}
              </Link>
            </Button>
          </section>
        ) : null}
      </main>

      <footer className="border-t border-border bg-surface py-8 text-xs text-ink-muted">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 sm:px-6">
          <span>
            {brand.legalName} · {brand.supportEmail}
          </span>
          <span>{brand.emailFooter}</span>
        </div>
      </footer>
    </div>
  );
}
