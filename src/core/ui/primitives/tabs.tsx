"use client";

import type { ReactNode } from "react";
import { cn } from "./cn";

export interface TabOption<T extends string> {
  id: T;
  label: string;
  badge?: string | number;
}

export interface TabsProps<T extends string> {
  items: readonly TabOption<T>[];
  active: T;
  onChange: (id: T) => void;
  rightSlot?: ReactNode;
  className?: string;
}

export function Tabs<T extends string>({
  items,
  active,
  onChange,
  rightSlot,
  className,
}: TabsProps<T>) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3",
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-1.5" role="tablist">
        {items.map((item) => {
          const isSelected = item.id === active;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => onChange(item.id)}
              className={cn(
                "inline-flex items-center gap-2 rounded-[var(--radius-brand)] px-3 py-1.5 text-sm font-medium transition-colors",
                isSelected
                  ? "bg-primary text-primary-foreground"
                  : "text-ink-muted hover:bg-surface-muted hover:text-ink",
              )}
            >
              <span>{item.label}</span>
              {item.badge !== undefined ? (
                <span
                  className={cn(
                    "rounded px-1.5 py-0.5 font-mono text-[11px] tabular-nums",
                    isSelected
                      ? "bg-white/15 text-primary-foreground"
                      : "bg-surface-muted text-ink-muted",
                  )}
                >
                  {item.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
      {rightSlot ? <div className="shrink-0">{rightSlot}</div> : null}
    </div>
  );
}
