import type { Prisma } from "@prisma/client";

export interface AuditLogInput {
  organizationId: string;
  actorUserId?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
  metadata?: Record<string, unknown> | null;
}

type DbClient = {
  auditLog: {
    create: (args: Prisma.AuditLogCreateArgs) => Promise<unknown>;
  };
};

export async function recordAuditLog(
  db: DbClient,
  entry: AuditLogInput,
): Promise<void> {
  await db.auditLog.create({
    data: {
      organizationId: entry.organizationId,
      actorUserId: entry.actorUserId ?? null,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId,
      beforeJson: entry.before
        ? (entry.before as Prisma.InputJsonValue)
        : undefined,
      afterJson: entry.after
        ? (entry.after as Prisma.InputJsonValue)
        : undefined,
      metadataJson: entry.metadata
        ? (entry.metadata as Prisma.InputJsonValue)
        : undefined,
    },
  });
}
