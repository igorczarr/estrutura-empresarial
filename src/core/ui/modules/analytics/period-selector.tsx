"use client";

import { useRouter } from "next/navigation";
import {
  DASHBOARD_PERIOD_OPTIONS,
  type DashboardPeriodKey,
} from "@/core/modules/analytics/period";
import { cn } from "@/core/ui/primitives/cn";

export function PeriodSelector({ active }: { active: DashboardPeriodKey }) {
  const router = useRouter();

  return (
    <div
      className="inline-flex flex-wrap items-center gap-1 rounded-[var(--radius-brand)] border border-border bg-surface p-1"
      role="group"
      aria-label="Seletor de periodo"
    >
      {DASHBOARD_PERIOD_OPTIONS.map((opt) => {
        const isCurrent = opt.key === active;
        return (
          <button
            key={opt.key}
            type="button"
            onClick={() => router.push(`/dashboard?period=${opt.key}`)}
            className={cn(
              "rounded-[calc(var(--radius-brand)-2px)] px-2.5 py-1 text-xs font-medium transition-colors",
              isCurrent
                ? "bg-primary text-primary-foreground"
                : "text-ink-muted hover:bg-surface-muted hover:text-ink",
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
