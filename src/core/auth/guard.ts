import { resolveAuthContext, type AuthContext } from "@/core/auth/context";
import { hasPermission, type PermissionKey } from "@/core/auth/permissions";
import {
  assertQuota,
  hasModule,
  type ModuleKey,
  type QuotaResource,
} from "@/core/config/plans";
import { AppError } from "@/core/errors/app-error";

export interface GuardOptions {
  module: ModuleKey;
  permission: PermissionKey;
  quotaCheck?: {
    resource: QuotaResource;
    increment?: number;
  };
}

export type QuotaCounter = (
  organizationId: string,
  resource: QuotaResource,
) => Promise<number>;

export async function authorizeRequest(
  ctx: AuthContext,
  options: GuardOptions,
  quotaCounter?: QuotaCounter,
): Promise<AuthContext> {
  if (!hasModule(ctx.plan, options.module, ctx.extraModules)) {
    throw new AppError(
      "PLAN_UPGRADE_REQUIRED",
      `O modulo '${options.module}' nao esta disponivel no plano atual (${ctx.plan}).`,
      { module: options.module, plan: ctx.plan },
    );
  }

  if (!hasPermission(ctx.role, options.permission)) {
    throw new AppError(
      "FORBIDDEN",
      `Papel '${ctx.role}' nao possui permissao '${options.permission}'.`,
      { role: ctx.role, permission: options.permission },
    );
  }

  if (options.quotaCheck) {
    if (!quotaCounter) {
      throw new AppError(
        "INTERNAL_ERROR",
        "Verificador de cota nao informado para operacao protegida.",
      );
    }
    const currentUsage = await quotaCounter(
      ctx.organizationId,
      options.quotaCheck.resource,
    );
    const limit = ctx.quotas[options.quotaCheck.resource];
    assertQuota(
      options.quotaCheck.resource,
      currentUsage,
      limit,
      options.quotaCheck.increment ?? 1,
    );
  }

  return ctx;
}

export async function withAuthorizedContext<T>(
  options: GuardOptions,
  handler: (ctx: AuthContext) => Promise<T>,
  quotaCounter?: QuotaCounter,
): Promise<T> {
  const ctx = await resolveAuthContext();
  await authorizeRequest(ctx, options, quotaCounter);
  return handler(ctx);
}
