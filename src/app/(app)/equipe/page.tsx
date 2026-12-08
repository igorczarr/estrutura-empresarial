import { withAuthorizedContext } from "@/core/auth/guard";
import { hasPermission } from "@/core/auth/permissions";
import { hasModule } from "@/core/config/plans";
import { serializeJson } from "@/core/http/json";
import { getTeamOverview } from "@/core/modules/team/team.service";
import { TeamWorkspace } from "@/core/ui/modules/team/team-workspace";

export const dynamic = "force-dynamic";

export default async function EquipePage() {
  const data = await withAuthorizedContext(
    { module: "team", permission: "team:read" },
    async (ctx) => {
      const overview = await getTeamOverview(
        ctx.organizationId,
        ctx.clerkOrgId,
        ctx.quotas.users,
      );
      return {
        overview: serializeJson(overview),
        currentActorRole: ctx.role,
        canManage: hasPermission(ctx.role, "team:manage"),
        hasClientPortal: hasModule(ctx.plan, "client_portal", ctx.extraModules),
      };
    },
  );

  return (
    <TeamWorkspace
      members={data.overview.members}
      invitations={data.overview.invitations}
      clients={data.overview.clients}
      quota={data.overview.quota}
      currentActorRole={data.currentActorRole}
      canManage={data.canManage}
      hasClientPortal={data.hasClientPortal}
    />
  );
}
