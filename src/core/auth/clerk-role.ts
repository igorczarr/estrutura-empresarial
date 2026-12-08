import type { MemberRole } from "@/core/auth/permissions";

export const VALID_MEMBER_ROLES: ReadonlySet<MemberRole> = new Set([
  "OWNER",
  "ADMIN",
  "COMMERCIAL",
  "FINANCE",
  "OPERATIONS",
  "COLLABORATOR",
  "CLIENT_PORTAL",
]);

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

export function resolveInitialMemberRole(
  clerkRole: string,
  publicMetadata?: Record<string, unknown>,
): MemberRole {
  const rawAppRole = publicMetadata?.appRole;
  if (
    typeof rawAppRole === "string" &&
    VALID_MEMBER_ROLES.has(rawAppRole as MemberRole)
  ) {
    return rawAppRole as MemberRole;
  }
  return mapClerkRoleToMemberRole(clerkRole);
}

export function extractPortalClientId(
  publicMetadata?: Record<string, unknown>,
): string | null {
  const raw = publicMetadata?.clientId;
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function isClerkOrgAdminRole(clerkRole: string): boolean {
  const normalized = clerkRole.toLowerCase();
  return (
    normalized === "org:admin" ||
    normalized === "admin" ||
    normalized === "org:owner" ||
    normalized === "owner"
  );
}
