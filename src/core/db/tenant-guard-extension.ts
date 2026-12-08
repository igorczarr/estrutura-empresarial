import type { PrismaClient } from "@prisma/client";
import { AppError } from "@/core/errors/app-error";

export const TENANT_SCOPED_MODELS: ReadonlySet<string> = new Set([
  "Membership",
  "OrganizationSettings",
  "CustomFieldDefinition",
  "PipelineStage",
  "FormDefinition",
  "FormSubmission",
  "Lead",
  "Client",
  "Opportunity",
  "Proposal",
  "ActivityLog",
  "ServiceCatalog",
  "ProjectTemplate",
  "Project",
  "Task",
  "Comment",
  "FileAsset",
  "FinancialCategory",
  "Contract",
  "ReceivableInstallment",
  "PayableExpense",
  "FinancialTransaction",
  "AutomationRule",
  "AutomationExecutionLog",
  "NotificationLog",
  "AuditLog",
]);

const WHERE_OPERATIONS = new Set([
  "findMany",
  "findFirst",
  "findFirstOrThrow",
  "findUnique",
  "findUniqueOrThrow",
  "count",
  "aggregate",
  "groupBy",
  "update",
  "updateMany",
  "updateManyAndReturn",
  "delete",
  "deleteMany",
]);

const CREATE_OPERATIONS = new Set([
  "create",
  "createMany",
  "createManyAndReturn",
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasNonEmptyString(value: unknown): boolean {
  return typeof value === "string" && value.trim().length > 0;
}

function hasValidOrgFilterValue(value: unknown): boolean {
  if (hasNonEmptyString(value)) return true;
  if (!isRecord(value)) return false;

  if (hasNonEmptyString(value.equals)) return true;
  if (
    Array.isArray(value.in) &&
    value.in.length > 0 &&
    value.in.every(hasNonEmptyString)
  ) {
    return true;
  }
  return false;
}

export function hasOrganizationScopeInWhere(
  where: unknown,
  model: string,
): boolean {
  if (!isRecord(where)) return false;

  if (hasValidOrgFilterValue(where.organizationId)) {
    return true;
  }

  for (const [key, val] of Object.entries(where)) {
    if (key.startsWith("organizationId_") && isRecord(val)) {
      if (hasNonEmptyString(val.organizationId)) {
        return true;
      }
    }
  }

  if (where.AND !== undefined) {
    const clauses = Array.isArray(where.AND) ? where.AND : [where.AND];
    if (clauses.some((clause) => hasOrganizationScopeInWhere(clause, model))) {
      return true;
    }
  }

  // Excecao controlada: autenticacao inicial por Clerk resolve Membership via organization.clerkOrgId/slug
  if (model === "Membership" && isRecord(where.organization)) {
    if (
      hasValidOrgFilterValue(where.organization.clerkOrgId) ||
      hasValidOrgFilterValue(where.organization.slug)
    ) {
      return true;
    }
  }

  return false;
}

export function hasOrganizationIdInData(data: unknown): boolean {
  if (Array.isArray(data)) {
    return (
      data.length > 0 &&
      data.every(
        (item) =>
          isRecord(item) &&
          (hasNonEmptyString(item.organizationId) ||
            (isRecord(item.organization) &&
              isRecord(item.organization.connect) &&
              hasNonEmptyString(item.organization.connect.id))),
      )
    );
  }

  if (!isRecord(data)) return false;
  if (hasNonEmptyString(data.organizationId)) return true;
  if (
    isRecord(data.organization) &&
    isRecord(data.organization.connect) &&
    hasNonEmptyString(data.organization.connect.id)
  ) {
    return true;
  }
  return false;
}

export function assertTenantQueryScoped(
  model: string | undefined,
  operation: string,
  args: unknown,
): void {
  if (!model || !TENANT_SCOPED_MODELS.has(model)) {
    return;
  }

  const recordArgs = isRecord(args) ? args : {};

  if (WHERE_OPERATIONS.has(operation)) {
    if (!hasOrganizationScopeInWhere(recordArgs.where, model)) {
      throw new AppError(
        "FORBIDDEN",
        `Query multi-tenant bloqueada: 'organizationId' obrigatorio em ${model}.${operation}.`,
        { model, operation },
      );
    }
    return;
  }

  if (CREATE_OPERATIONS.has(operation)) {
    if (!hasOrganizationIdInData(recordArgs.data)) {
      throw new AppError(
        "FORBIDDEN",
        `Query multi-tenant bloqueada: 'organizationId' obrigatorio em ${model}.${operation}.`,
        { model, operation },
      );
    }
    return;
  }

  if (operation === "upsert") {
    const validWhere = hasOrganizationScopeInWhere(recordArgs.where, model);
    const validCreate = hasOrganizationIdInData(recordArgs.create);
    if (!validWhere || !validCreate) {
      throw new AppError(
        "FORBIDDEN",
        `Query multi-tenant bloqueada: 'organizationId' obrigatorio em ${model}.upsert.`,
        { model, operation },
      );
    }
  }
}

export function createTenantGuardedPrismaClient(baseClient: PrismaClient) {
  return baseClient.$extends({
    name: "tenant-organization-guard",
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          assertTenantQueryScoped(model, operation, args);
          return query(args);
        },
      },
    },
  });
}

export type TenantGuardedPrismaClient = ReturnType<
  typeof createTenantGuardedPrismaClient
>;
