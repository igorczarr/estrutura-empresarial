import type { Organization } from "@prisma/client";
import { clientManifest } from "@/client";
import type { TenantGuardedPrismaClient } from "@/core/db/tenant-guard-extension";
import { AppError } from "@/core/errors/app-error";

export function assertOrganizationScope(
  recordOrganizationId: string | null | undefined,
  contextOrganizationId: string,
  entityLabel = "recurso",
): void {
  if (!recordOrganizationId || recordOrganizationId !== contextOrganizationId) {
    throw new AppError(
      "FORBIDDEN",
      `Acesso negado ao ${entityLabel}: violacao de isolamento organizacional.`,
    );
  }
}

export function assertDeploymentTenantMatch(
  organizationSlug: string | null | undefined,
  expectedClientSlug: string,
): void {
  if (!organizationSlug || organizationSlug !== expectedClientSlug) {
    throw new AppError(
      "FORBIDDEN",
      `Organizacao '${organizationSlug ?? "desconhecida"}' nao corresponde ao deploy configurado ('${expectedClientSlug}').`,
    );
  }
}

export async function resolveDeploymentOrganization(
  db: Pick<TenantGuardedPrismaClient, "organization">,
): Promise<Organization> {
  const org = await db.organization.findFirst({
    where: {
      slug: clientManifest.brand.clientSlug,
      isActive: true,
    },
  });

  if (!org) {
    throw new AppError(
      "NOT_FOUND",
      `Organizacao do deploy ('${clientManifest.brand.clientSlug}') nao encontrada ou inativa.`,
    );
  }

  return org;
}

export function scopedWhere<T extends Record<string, unknown>>(
  organizationId: string,
  extra?: T,
): T & { organizationId: string } {
  if (!organizationId) {
    throw new AppError(
      "FORBIDDEN",
      "Contexto organizacional ausente na consulta ao banco.",
    );
  }
  return {
    ...(extra ?? ({} as T)),
    organizationId,
  };
}
