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
