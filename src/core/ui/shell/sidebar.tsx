"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Briefcase,
  FileInput,
  FolderOpen,
  Kanban,
  LayoutDashboard,
  SlidersHorizontal,
  Users,
  Wallet,
} from "lucide-react";
import type { NavItemDefinition } from "@/core/config/plans";
import { cn } from "@/core/ui/primitives/cn";

const ICON_MAP = {
  "layout-dashboard": LayoutDashboard,
  kanban: Kanban,
  briefcase: Briefcase,
  wallet: Wallet,
  "file-input": FileInput,
  users: Users,
  "bar-chart-3": BarChart3,
  sliders: SlidersHorizontal,
  "folder-open": FolderOpen,
} as const;

export interface SidebarProps {
  commercialName: string;
  planLabel: string;
  coreVersion: string;
  items: readonly NavItemDefinition[];
}

export function Sidebar({
  commercialName,
  planLabel,
  coreVersion,
  items,
}: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-surface lg:flex">
      <div className="flex h-16 items-center justify-between border-b border-border px-5">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold tracking-tight text-ink">
            {commercialName}
          </p>
          <p className="text-[11px] font-medium text-ink-muted">
            Plano {planLabel}
          </p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 p-3" aria-label="Navegacao principal">
        {items.map((item) => {
          const Icon = ICON_MAP[item.icon];
          const isActive =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center justify-between rounded-[var(--radius-brand)] px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-ink-muted hover:bg-surface-muted hover:text-ink",
              )}
            >
              <span className="flex items-center gap-2.5">
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </span>
              {item.phaseBadge ? (
                <span
                  className={cn(
                    "rounded px-1.5 py-0.5 font-mono text-[10px]",
                    isActive
                      ? "bg-white/15 text-primary-foreground"
                      : "bg-surface-muted text-ink-muted",
                  )}
                >
                  {item.phaseBadge}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-border px-5 py-3 text-[11px] text-ink-muted">
        <span className="font-mono">core v{coreVersion}</span> · White Label
      </div>
    </aside>
  );
}
