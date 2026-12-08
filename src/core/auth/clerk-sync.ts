import { z } from "zod";
import { recordAuditLog } from "@/core/audit/audit.service";
import type { TenantGuardedPrismaClient } from "@/core/db/tenant-guard-extension";
import {
  extractPortalClientId,
  mapClerkRoleToMemberRole,
  resolveInitialMemberRole,
} from "./clerk-role";

export { mapClerkRoleToMemberRole, resolveInitialMemberRole };

type SyncDbClient = TenantGuardedPrismaClient;

const ClerkOrgPayloadSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  slug: z.string().optional(),
});

const ClerkUserPayloadSchema = z.object({
  id: z.string().min(1),
  first_name: z.string().nullable().optional(),
  last_name: z.string().nullable().optional(),
  image_url: z.string().nullable().optional(),
  email_addresses: z
    .array(z.object({ email_address: z.string().email() }))
    .default([]),
});

const ClerkMembershipPayloadSchema = z.object({
  role: z.string().min(1),
  public_metadata: z.record(z.unknown()).optional(),
  organization: z.object({
    id: z.string().min(1),
    name: z.string().optional(),
    slug: z.string().optional(),
  }),
  public_user_data: z.object({
    user_id: z.string().min(1),
    identifier: z.string().optional(),
    first_name: z.string().nullable().optional(),
    last_name: z.string().nullable().optional(),
    image_url: z.string().nullable().optional(),
  }),
});

export interface ClerkWebhookEvent {
  type: string;
  data: unknown;
}

function buildDisplayName(
  first?: string | null,
  last?: string | null,
  fallback = "Usuario",
): string {
  const full = [first, last].filter(Boolean).join(" ").trim();
  return full || fallback;
}

async function resolveOrgForWebhook(
  db: SyncDbClient,
  orgData: { id: string; name?: string; slug?: string },
  expectedClientSlug?: string,
) {
  if (expectedClientSlug && orgData.slug && orgData.slug !== expectedClientSlug) {
    return null;
  }

  const byClerkId = await db.organization.findUnique({
    where: { clerkOrgId: orgData.id },
  });
  if (byClerkId) {
    if (expectedClientSlug && byClerkId.slug !== expectedClientSlug) {
      return null;
    }
    if (orgData.name) {
      return db.organization.update({
        where: { id: byClerkId.id },
        data: { name: orgData.name },
      });
    }
    return byClerkId;
  }

  if (expectedClientSlug) {
    const seededPending = await db.organization.findFirst({
      where: {
        slug: expectedClientSlug,
        clerkOrgId: `pending_clerk_${expectedClientSlug}`,
      },
    });
    if (seededPending) {
      return db.organization.update({
        where: { id: seededPending.id },
        data: {
          clerkOrgId: orgData.id,
          ...(orgData.name ? { name: orgData.name } : {}),
        },
      });
    }

    const existingSlug = await db.organization.findUnique({
      where: { slug: expectedClientSlug },
    });
    if (existingSlug && existingSlug.clerkOrgId !== orgData.id) {
      return null;
    }
  }

  const slug = expectedClientSlug ?? orgData.slug ?? orgData.id.toLowerCase();
  return db.organization.create({
    data: {
      clerkOrgId: orgData.id,
      name: orgData.name ?? "Organizacao",
      slug,
    },
  });
}

export async function processClerkWebhookEvent(
  db: SyncDbClient,
  event: ClerkWebhookEvent,
  expectedClientSlug?: string,
): Promise<{ handled: boolean; action: string }> {
  switch (event.type) {
    case "organization.created":
    case "organization.updated": {
      const data = ClerkOrgPayloadSchema.parse(event.data);
      const org = await resolveOrgForWebhook(db, data, expectedClientSlug);
      if (!org) {
        return { handled: false, action: "ignored_other_tenant" };
      }
      await recordAuditLog(db, {
        organizationId: org.id,
        action: event.type,
        entityType: "Organization",
        entityId: org.id,
        after: { name: org.name, slug: org.slug },
      });
      return { handled: true, action: event.type };
    }

    case "user.created":
    case "user.updated": {
      const data = ClerkUserPayloadSchema.parse(event.data);
      const email = data.email_addresses[0]?.email_address ?? `${data.id}@placeholder.local`;
      const name = buildDisplayName(data.first_name, data.last_name, email);
      await db.user.upsert({
        where: { clerkUserId: data.id },
        update: { email, name, avatarUrl: data.image_url ?? null },
        create: {
          clerkUserId: data.id,
          email,
          name,
          avatarUrl: data.image_url ?? null,
        },
      });
      return { handled: true, action: event.type };
    }

    case "organizationMembership.created":
    case "organizationMembership.updated": {
      const data = ClerkMembershipPayloadSchema.parse(event.data);
      const org = await resolveOrgForWebhook(
        db,
        data.organization,
        expectedClientSlug,
      );
      if (!org) {
        return { handled: false, action: "ignored_other_tenant" };
      }
      const email =
        data.public_user_data.identifier ??
        `${data.public_user_data.user_id}@placeholder.local`;
      const user = await db.user.upsert({
        where: { clerkUserId: data.public_user_data.user_id },
        update: {},
        create: {
          clerkUserId: data.public_user_data.user_id,
          email,
          name: buildDisplayName(
            data.public_user_data.first_name,
            data.public_user_data.last_name,
            email,
          ),
          avatarUrl: data.public_user_data.image_url ?? null,
        },
      });
      const existingMembership = await db.membership.findUnique({
        where: {
          organizationId_userId: { organizationId: org.id, userId: user.id },
        },
      });
      const initialRole = resolveInitialMemberRole(
        data.role,
        data.public_metadata,
      );
      const metaClientId =
        initialRole === "CLIENT_PORTAL"
          ? extractPortalClientId(data.public_metadata)
          : null;
      const validClient = metaClientId
        ? await db.client.findFirst({
            where: { id: metaClientId, organizationId: org.id },
            select: { id: true },
          })
        : null;
      const resolvedClientId = validClient?.id ?? null;

      const membership = existingMembership
        ? await db.membership.update({
            where: {
              organizationId_userId: { organizationId: org.id, userId: user.id },
            },
            data: {
              isActive: true,
              ...(existingMembership.role === "CLIENT_PORTAL" &&
              !existingMembership.clientId &&
              resolvedClientId
                ? { clientId: resolvedClientId }
                : {}),
            },
          })
        : await db.membership.create({
            data: {
              organizationId: org.id,
              userId: user.id,
              role: initialRole,
              clientId: initialRole === "CLIENT_PORTAL" ? resolvedClientId : null,
              isActive: true,
            },
          });
      await recordAuditLog(db, {
        organizationId: org.id,
        actorUserId: user.id,
        action: event.type,
        entityType: "Membership",
        entityId: membership.id,
        after: {
          role: membership.role,
          clientId: membership.clientId ?? null,
          isActive: true,
        },
      });
      return { handled: true, action: event.type };
    }

    case "organizationMembership.deleted": {
      const data = ClerkMembershipPayloadSchema.parse(event.data);
      const org = await db.organization.findUnique({
        where: { clerkOrgId: data.organization.id },
      });
      const user = await db.user.findUnique({
        where: { clerkUserId: data.public_user_data.user_id },
      });
      if (org && (!expectedClientSlug || org.slug === expectedClientSlug) && user) {
        await db.membership.updateMany({
          where: { organizationId: org.id, userId: user.id },
          data: { isActive: false },
        });
        await recordAuditLog(db, {
          organizationId: org.id,
          actorUserId: user.id,
          action: event.type,
          entityType: "Membership",
          entityId: `${org.id}:${user.id}`,
          after: { isActive: false },
        });
      }
      return { handled: true, action: event.type };
    }

    default:
      return { handled: false, action: event.type };
  }
}
