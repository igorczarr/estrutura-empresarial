import type { PrismaClient } from "@prisma/client";
import { z } from "zod";
import { recordAuditLog } from "@/core/audit/audit.service";
import type { MemberRole } from "@/core/auth/permissions";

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

export function mapClerkRoleToMemberRole(clerkRole: string): MemberRole {
  const normalized = clerkRole.toLowerCase();
  if (normalized === "org:owner" || normalized === "owner") return "OWNER";
  if (normalized === "org:admin" || normalized === "admin") return "ADMIN";
  if (normalized === "org:commercial" || normalized === "commercial") return "COMMERCIAL";
  if (normalized === "org:finance" || normalized === "finance") return "FINANCE";
  if (normalized === "org:operations" || normalized === "operations") return "OPERATIONS";
  if (normalized === "org:client_portal" || normalized === "client_portal") {
    return "CLIENT_PORTAL";
  }
  return "COLLABORATOR";
}

function buildDisplayName(
  first?: string | null,
  last?: string | null,
  fallback = "Usuario",
): string {
  const full = [first, last].filter(Boolean).join(" ").trim();
  return full || fallback;
}

export async function processClerkWebhookEvent(
  db: PrismaClient,
  event: ClerkWebhookEvent,
): Promise<{ handled: boolean; action: string }> {
  switch (event.type) {
    case "organization.created":
    case "organization.updated": {
      const data = ClerkOrgPayloadSchema.parse(event.data);
      const slug = data.slug ?? data.id.toLowerCase();
      const org = await db.organization.upsert({
        where: { clerkOrgId: data.id },
        update: { name: data.name, slug },
        create: { clerkOrgId: data.id, name: data.name, slug },
      });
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
      const org = await db.organization.upsert({
        where: { clerkOrgId: data.organization.id },
        update: {},
        create: {
          clerkOrgId: data.organization.id,
          name: data.organization.name ?? "Organizacao",
          slug: data.organization.slug ?? data.organization.id.toLowerCase(),
        },
      });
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
      const role = mapClerkRoleToMemberRole(data.role);
      const membership = await db.membership.upsert({
        where: {
          organizationId_userId: { organizationId: org.id, userId: user.id },
        },
        update: { role, isActive: true },
        create: {
          organizationId: org.id,
          userId: user.id,
          role,
          isActive: true,
        },
      });
      await recordAuditLog(db, {
        organizationId: org.id,
        actorUserId: user.id,
        action: event.type,
        entityType: "Membership",
        entityId: membership.id,
        after: { role, isActive: true },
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
      if (org && user) {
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
