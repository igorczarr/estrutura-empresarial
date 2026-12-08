import type { ReactNode } from "react";
import type { NavItemDefinition } from "@/core/config/plans";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";

export interface AppShellProps {
  commercialName: string;
  organizationName: string;
  planLabel: string;
  roleLabel: string;
  coreVersion: string;
  navItems: readonly NavItemDefinition[];
  children: ReactNode;
}

export function AppShell({
  commercialName,
  organizationName,
  planLabel,
  roleLabel,
  coreVersion,
  navItems,
  children,
}: AppShellProps) {
  return (
    <div className="flex min-h-screen bg-canvas text-ink">
      <Sidebar
        commercialName={commercialName}
        planLabel={planLabel}
        coreVersion={coreVersion}
        items={navItems}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          organizationName={organizationName}
          roleLabel={roleLabel}
          planLabel={planLabel}
        />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
