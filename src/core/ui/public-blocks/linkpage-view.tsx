import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import { clientManifest } from "@/client";
import { Badge } from "@/core/ui/primitives/badge";
import { Button } from "@/core/ui/primitives/button";

export function LinkpageView() {
  const { brand, pages } = clientManifest;
  const page = pages.linkpage;

  return (
    <div className="min-h-screen bg-canvas px-4 py-12 text-ink sm:py-16">
      <main className="mx-auto w-full max-w-xl space-y-8">
        <header className="space-y-4">
          <Badge tone="neutral">{page.badgeText}</Badge>
          <div className="space-y-2">
            <h1 className="text-3xl font-semibold tracking-tight text-ink">
              {page.headline}
            </h1>
            <p className="text-sm leading-relaxed text-ink-muted">{page.bio}</p>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-ink-muted">
            <MapPin className="h-3.5 w-3.5" />
            <span>{page.locationLabel}</span>
          </div>
          <div className="pt-1">
            <Button asChild size="lg" className="w-full sm:w-auto">
              <Link href={page.primaryCta.href}>{page.primaryCta.label}</Link>
            </Button>
          </div>
        </header>

        <section aria-label="Links institucionais" className="space-y-3">
          {page.links.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              target={item.external ? "_blank" : undefined}
              rel={item.external ? "noopener noreferrer" : undefined}
              className="group flex items-center justify-between gap-4 rounded-[var(--radius-brand)] border border-border bg-surface p-4 transition-colors hover:border-ink/30 hover:bg-surface-muted/40"
            >
              <div className="min-w-0 space-y-0.5">
                <p className="text-sm font-semibold text-ink">{item.label}</p>
                <p className="text-xs text-ink-muted">{item.description}</p>
              </div>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink" />
            </Link>
          ))}
        </section>

        <footer className="border-t border-border pt-6 text-xs text-ink-muted">
          <p className="font-medium text-ink">{brand.legalName}</p>
          <p className="mt-1">{page.footerNote}</p>
        </footer>
      </main>
    </div>
  );
}
