export type MemberRole =
  | "OWNER"
  | "ADMIN"
  | "COMMERCIAL"
  | "FINANCE"
  | "OPERATIONS"
  | "COLLABORATOR"
  | "CLIENT_PORTAL";

export type PermissionKey =
  | "dashboard:read"
  | "forms:read"
  | "forms:write"
  | "crm:read"
  | "crm:write"
  | "clients:read"
  | "clients:write"
  | "services:read"
  | "services:write"
  | "projects:read"
  | "projects:write"
  | "tasks:read_all"
  | "tasks:read_assigned"
  | "tasks:write"
  | "finance:read"
  | "finance:write"
  | "reports:read"
  | "team:read"
  | "team:manage"
  | "settings:manage"
  | "automations:manage"
  | "files:upload"
  | "files:read"
  | "audit:read"
  | "data:export"
  | "portal:read"
  | "portal:write";

export const ROLE_PERMISSIONS: Record<MemberRole, readonly PermissionKey[]> = {
  OWNER: [
    "dashboard:read",
    "forms:read",
    "forms:write",
    "crm:read",
    "crm:write",
    "clients:read",
    "clients:write",
    "services:read",
    "services:write",
    "projects:read",
    "projects:write",
    "tasks:read_all",
    "tasks:read_assigned",
    "tasks:write",
    "finance:read",
    "finance:write",
    "reports:read",
    "team:read",
    "team:manage",
    "settings:manage",
    "automations:manage",
    "files:upload",
    "files:read",
    "audit:read",
    "data:export",
  ],
  ADMIN: [
    "dashboard:read",
    "forms:read",
    "forms:write",
    "crm:read",
    "crm:write",
    "clients:read",
    "clients:write",
    "services:read",
    "services:write",
    "projects:read",
    "projects:write",
    "tasks:read_all",
    "tasks:read_assigned",
    "tasks:write",
    "finance:read",
    "finance:write",
    "reports:read",
    "team:read",
    "team:manage",
    "settings:manage",
    "automations:manage",
    "files:upload",
    "files:read",
    "audit:read",
  ],
  COMMERCIAL: [
    "dashboard:read",
    "forms:read",
    "forms:write",
    "crm:read",
    "crm:write",
    "clients:read",
    "clients:write",
    "services:read",
    "reports:read",
    "files:upload",
    "files:read",
  ],
  FINANCE: [
    "dashboard:read",
    "clients:read",
    "services:read",
    "projects:read",
    "finance:read",
    "finance:write",
    "reports:read",
    "files:upload",
    "files:read",
  ],
  OPERATIONS: [
    "dashboard:read",
    "clients:read",
    "services:read",
    "services:write",
    "projects:read",
    "projects:write",
    "tasks:read_all",
    "tasks:read_assigned",
    "tasks:write",
    "reports:read",
    "files:upload",
    "files:read",
  ],
  COLLABORATOR: [
    "dashboard:read",
    "projects:read",
    "tasks:read_assigned",
    "tasks:write",
    "files:upload",
    "files:read",
  ],
  CLIENT_PORTAL: ["portal:read", "portal:write", "files:read"],
} as const;

export function hasPermission(role: MemberRole, permission: PermissionKey): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}
