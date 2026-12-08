import { auth } from "@clerk/nextjs/server";
import { clientManifest } from "@/client";
import type { MemberRole } from "@/core/auth/permissions";
import {
  resolveActivePlan,
  resolveQuotas,
  type ModuleKey,
  type PlanQuotas,
  type PlanTier,
} from "@/core/config/plans";
import { prisma } from "@/core/db/prisma";
import { AppError } from "@/core/errors/app-error";

export interface AuthContext {
  userId: string;
  clerkUserId: string;
  userEmail: string;
  userName: string;
  organizationId: string;
  clerkOrgId: string;
  organizationName: string;
  organizationSlug: string;
  role: MemberRole;
  plan: PlanTier;
  quotas: PlanQuotas;
  extraModules: readonly ModuleKey[];
}

export async function resolveAuthContext(): Promise<AuthContext> {
  const session = await auth();
  if (!session.userId) {
    throw new AppError("UNAUTHENTICATED", "Sessao nao autenticada.");
  }
  if (!session.orgId) {
    throw new AppError(
      "FORBIDDEN",
      "Nenhuma organizacao ativa selecionada na sessao.",
    );
  }

  const membership = await prisma.membership.findFirst({
    where: {
      isActive: true,
      user: { clerkUserId: session.userId },
      organization: { clerkOrgId: session.orgId, isActive: true },
    },
    include: {
      user: true,
      organization: true,
    },
  });

  if (!membership) {
    throw new AppError(
      "FORBIDDEN",
      "Usuario nao possui vinculo ativo com esta organizacao.",
    );
  }

  const plan = resolveActivePlan(
    clientManifest.plan,
    process.env.CLIENT_PLAN_OVERRIDE,
  );
  const quotas = resolveQuotas(plan, clientManifest.plan.quotaOverrides);

  return {
    userId: membership.user.id,
    clerkUserId: membership.user.clerkUserId,
    userEmail: membership.user.email,
    userName: membership.user.name,
    organizationId: membership.organization.id,
    clerkOrgId: membership.organization.clerkOrgId,
    organizationName: membership.organization.name,
    organizationSlug: membership.organization.slug,
    role: membership.role,
    plan,
    quotas,
    extraModules: clientManifest.plan.enabledModulesOverride,
  };
}
