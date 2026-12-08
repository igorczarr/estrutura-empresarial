import type { ReactNode } from "react";
import { auth } from "@clerk/nextjs/server";
import { clientManifest } from "@/client";
import { resolveAuthContext } from "@/core/auth/context";
import { CORE_VERSION } from "@/core/config/env";
import { getVisibleNavItems, PLAN_LABELS } from "@/core/config/plans";
import { AppShell } from "@/core/ui/shell/app-shell";

export const dynamic = "force-dynamic";

export default async function ProtectedAppLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  await auth.protect();
  const ctx = await resolveAuthContext();
  const navItems = getVisibleNavItems(ctx.plan, ctx.role, ctx.extraModules);

  return (
    <AppShell
      commercialName={clientManifest.brand.commercialName}
      organizationName={ctx.organizationName}
      planLabel={PLAN_LABELS[ctx.plan]}
      roleLabel={ctx.role}
      coreVersion={CORE_VERSION}
      navItems={navItems}
    >
      {children}
    </AppShell>
  );
}
