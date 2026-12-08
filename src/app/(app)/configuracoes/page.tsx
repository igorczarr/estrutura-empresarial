import { withAuthorizedContext } from "@/core/auth/guard";
import { hasPermission } from "@/core/auth/permissions";
import { hasModule } from "@/core/config/plans";
import { serializeJson } from "@/core/http/json";
import { listAutomationsOverview } from "@/core/modules/automations/automations.service";
import { getSettingsOverview } from "@/core/modules/settings/settings.service";
import { SettingsWorkspace } from "@/core/ui/modules/settings/settings-workspace";

export const dynamic = "force-dynamic";

export default async function ConfiguracoesPage() {
  const data = await withAuthorizedContext(
    { module: "dashboard", permission: "settings:manage" },
    async (ctx) => {
      const canManageAutomations =
        hasModule(ctx.plan, "automations", ctx.extraModules) &&
        hasPermission(ctx.role, "automations:manage");

      const [overview, automations] = await Promise.all([
        getSettingsOverview(ctx.organizationId),
        canManageAutomations
          ? listAutomationsOverview(
              ctx.organizationId,
              ctx.quotas.activeAutomations,
            )
          : Promise.resolve(undefined),
      ]);

      return {
        overview: serializeJson(overview),
        canManageAutomations,
        automations: automations ? serializeJson(automations) : undefined,
      };
    },
  );

  return (
    <SettingsWorkspace
      initialTimezone={data.overview.timezone}
      initialEmails={data.overview.leadNotificationEmails}
      stages={data.overview.stages}
      categories={data.overview.categories}
      canManageAutomations={data.canManageAutomations}
      automationsData={
        data.automations
          ? {
              rules: data.automations.rules as Array<{
                id: string;
                name: string;
                eventKey: string;
                isActive: boolean;
                configJson: Record<string, unknown>;
              }>,
              executions: data.automations.executions,
              templates: data.automations.templates,
              quota: data.automations.quota,
            }
          : undefined
      }
    />
  );
}
