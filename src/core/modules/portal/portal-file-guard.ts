import type { AuthContext } from "@/core/auth/context";
import { hasModule } from "@/core/config/plans";
import { prisma } from "@/core/db/prisma";
import { AppError } from "@/core/errors/app-error";

export type ProjectOwnershipChecker = (
  organizationId: string,
  projectId: string,
  clientId: string,
) => Promise<boolean>;

async function defaultProjectOwnershipChecker(
  organizationId: string,
  projectId: string,
  clientId: string,
): Promise<boolean> {
  const project = await prisma.project.findFirst({
    where: { id: projectId, organizationId, clientId },
    select: { id: true },
  });
  return Boolean(project);
}

export async function assertFileDownloadAllowed(
  ctx: AuthContext,
  asset: {
    entityType: string;
    entityId: string;
    isClientVisible: boolean;
  },
  verifyProjectOwnedByClient: ProjectOwnershipChecker = defaultProjectOwnershipChecker,
): Promise<void> {
  if (ctx.role !== "CLIENT_PORTAL") {
    return;
  }

  if (!hasModule(ctx.plan, "client_portal", ctx.extraModules)) {
    throw new AppError(
      "PLAN_UPGRADE_REQUIRED",
      "O Portal do Cliente nao esta habilitado no plano atual.",
    );
  }

  if (!ctx.clientId) {
    throw new AppError(
      "FORBIDDEN",
      "Acesso ao portal sem cliente vinculado.",
    );
  }

  if (!asset.isClientVisible) {
    throw new AppError(
      "FORBIDDEN",
      "Este arquivo e restrito a equipe interna.",
    );
  }

  if (asset.entityType === "client") {
    if (asset.entityId !== ctx.clientId) {
      throw new AppError("FORBIDDEN", "Arquivo pertence a outro cliente.");
    }
    return;
  }

  if (asset.entityType === "project") {
    const owned = await verifyProjectOwnedByClient(
      ctx.organizationId,
      asset.entityId,
      ctx.clientId,
    );
    if (!owned) {
      throw new AppError(
        "FORBIDDEN",
        "Arquivo pertence a projeto de outro cliente.",
      );
    }
    return;
  }

  throw new AppError(
    "FORBIDDEN",
    "Tipo de anexo nao disponivel para download pelo Portal do Cliente.",
  );
}
