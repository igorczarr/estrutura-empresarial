"use client";

import { OrganizationSwitcher, UserButton } from "@clerk/nextjs";
import { Badge } from "@/core/ui/primitives/badge";

export interface TopbarProps {
  organizationName: string;
  roleLabel: string;
  planLabel: string;
}

export function Topbar({
  organizationName,
  roleLabel,
  planLabel,
}: TopbarProps) {
  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-border bg-surface px-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <span className="truncate text-sm font-semibold text-ink">
          {organizationName}
        </span>
        <Badge tone="accent" className="hidden sm:inline-flex">
          {planLabel}
        </Badge>
        <Badge tone="neutral" className="hidden md:inline-flex">
          {roleLabel}
        </Badge>
      </div>

      <div className="flex items-center gap-3">
        <OrganizationSwitcher
          hidePersonal
          afterSelectOrganizationUrl="/dashboard"
          appearance={{
            elements: {
              rootBox: "hidden sm:block",
            },
          }}
        />
        <UserButton afterSignOutUrl="/links" />
      </div>
    </header>
  );
}
