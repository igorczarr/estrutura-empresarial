import { z } from "zod";
import { hasPermission, type MemberRole, type PermissionKey } from "@/core/auth/permissions";
import { AppError } from "@/core/errors/app-error";

export const PlanTierSchema = z.enum(["essential", "management", "intelligence"]);
export type PlanTier = z.infer<typeof PlanTierSchema>;

export const ModuleKeySchema = z.enum([
  "dashboard",
  "linkpage",
  "landing_pages",
  "forms",
  "crm_basic",
  "crm_full",
  "clients",
  "services",
  "tasks_basic",
  "projects",
  "team",
  "finance_basic",
  "finance_full",
  "reports",
  "automations",
  "notifications",
  "client_portal",
  "advanced_bi",
  "custom_fields_advanced",
  "advanced_automations",
  "integrations",
]);
export type ModuleKey = z.infer<typeof ModuleKeySchema>;

export type QuotaResource =
  | "users"
  | "publicPages"
  | "forms"
  | "storageMb"
  | "activeAutomations";

export type PlanQuotas = Record<QuotaResource, number>;

export const ClientPlanConfigSchema = z.object({
  plan: PlanTierSchema,
  quotaOverrides: z
    .object({
      users: z.number().int().positive().optional(),
      publicPages: z.number().int().positive().optional(),
      forms: z.number().int().positive().optional(),
      storageMb: z.number().int().positive().optional(),
      activeAutomations: z.number().int().positive().optional(),
    })
    .default({}),
  enabledModulesOverride: z.array(ModuleKeySchema).default([]),
});
export type ClientPlanConfig = z.infer<typeof ClientPlanConfigSchema>;

const ESSENTIAL_MODULES: readonly ModuleKey[] = [
  "dashboard",
  "linkpage",
  "forms",
  "crm_basic",
  "clients",
  "services",
  "tasks_basic",
  "finance_basic",
  "notifications",
];

const MANAGEMENT_MODULES: readonly ModuleKey[] = [
  ...ESSENTIAL_MODULES,
  "landing_pages",
  "crm_full",
  "projects",
  "team",
  "finance_full",
  "reports",
  "automations",
];

const INTELLIGENCE_MODULES: readonly ModuleKey[] = [
  ...MANAGEMENT_MODULES,
  "client_portal",
  "advanced_bi",
  "custom_fields_advanced",
  "advanced_automations",
  "integrations",
];

export const PLAN_MODULES: Record<PlanTier, readonly ModuleKey[]> = {
  essential: ESSENTIAL_MODULES,
  management: MANAGEMENT_MODULES,
  intelligence: INTELLIGENCE_MODULES,
};

export const PLAN_DEFAULT_QUOTAS: Record<PlanTier, PlanQuotas> = {
  essential: {
    users: 3,
    publicPages: 1,
    forms: 2,
    storageMb: 2048,
    activeAutomations: 3,
  },
  management: {
    users: 15,
    publicPages: 5,
    forms: 10,
    storageMb: 25600,
    activeAutomations: 15,
  },
  intelligence: {
    users: 50,
    publicPages: 15,
    forms: 50,
    storageMb: 102400,
    activeAutomations: 50,
  },
};

export const PLAN_LABELS: Record<PlanTier, string> = {
  essential: "Essencial",
  management: "Gestao",
  intelligence: "Inteligencia",
};

export function resolveActivePlan(
  config: ClientPlanConfig,
  envOverride?: string,
): PlanTier {
  if (envOverride && envOverride.trim().length > 0) {
    return PlanTierSchema.parse(envOverride.trim());
  }
  return config.plan;
}

export function resolveQuotas(
  plan: PlanTier,
  overrides: ClientPlanConfig["quotaOverrides"] = {},
): PlanQuotas {
  const base = PLAN_DEFAULT_QUOTAS[plan];
  return {
    users: overrides.users ?? base.users,
    publicPages: overrides.publicPages ?? base.publicPages,
    forms: overrides.forms ?? base.forms,
    storageMb: overrides.storageMb ?? base.storageMb,
    activeAutomations: overrides.activeAutomations ?? base.activeAutomations,
  };
}

export function hasModule(
  plan: PlanTier,
  module: ModuleKey,
  extraEnabled: readonly ModuleKey[] = [],
): boolean {
  return PLAN_MODULES[plan].includes(module) || extraEnabled.includes(module);
}

export function assertQuota(
  resource: QuotaResource,
  currentUsage: number,
  limit: number,
  increment = 1,
): void {
  if (currentUsage + increment > limit) {
    throw new AppError(
      "QUOTA_EXCEEDED",
      `Limite contratual atingido para '${resource}' (${currentUsage}/${limit}).`,
      { resource, currentUsage, limit, increment },
    );
  }
}

export interface NavItemDefinition {
  href: string;
  label: string;
  icon:
    | "layout-dashboard"
    | "kanban"
    | "briefcase"
    | "wallet"
    | "file-input"
    | "users"
    | "bar-chart-3"
    | "sliders"
    | "folder-open";
  module: ModuleKey;
  permission: PermissionKey;
  phaseBadge?: string;
}

export const NAV_ITEMS: readonly NavItemDefinition[] = [
  {
    href: "/dashboard",
    label: "Painel Executivo",
    icon: "layout-dashboard",
    module: "dashboard",
    permission: "dashboard:read",
  },
  {
    href: "/crm",
    label: "CRM & Comercial",
    icon: "kanban",
    module: "crm_basic",
    permission: "crm:read",
  },
  {
    href: "/operacao",
    label: "Projetos & Servicos",
    icon: "briefcase",
    module: "tasks_basic",
    permission: "tasks:read_assigned",
  },
  {
    href: "/financeiro",
    label: "Financeiro",
    icon: "wallet",
    module: "finance_basic",
    permission: "finance:read",
  },
  {
    href: "/formularios",
    label: "Formularios",
    icon: "file-input",
    module: "forms",
    permission: "forms:read",
  },
  {
    href: "/equipe",
    label: "Equipe & Acessos",
    icon: "users",
    module: "team",
    permission: "team:read",
  },
  {
    href: "/relatorios",
    label: "Relatorios & BI",
    icon: "bar-chart-3",
    module: "reports",
    permission: "reports:read",
  },
  {
    href: "/portal",
    label: "Portal do Cliente",
    icon: "folder-open",
    module: "client_portal",
    permission: "portal:read",
  },
  {
    href: "/configuracoes",
    label: "Configuracoes",
    icon: "sliders",
    module: "dashboard",
    permission: "settings:manage",
  },
];

export function getVisibleNavItems(
  plan: PlanTier,
  role: MemberRole,
  extraModules: readonly ModuleKey[] = [],
): readonly NavItemDefinition[] {
  return NAV_ITEMS.filter(
    (item) =>
      hasModule(plan, item.module, extraModules) &&
      hasPermission(role, item.permission),
  );
}
