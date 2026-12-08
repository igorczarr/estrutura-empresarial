import { withAuthorizedContext } from "@/core/auth/guard";
import { hasPermission } from "@/core/auth/permissions";
import { hasModule } from "@/core/config/plans";
import { serializeJson } from "@/core/http/json";
import { getCrmOverview } from "@/core/modules/crm/crm.service";
import { listProposals } from "@/core/modules/crm/proposals.service";
import { CrmWorkspace } from "@/core/ui/modules/crm/crm-workspace";

export const dynamic = "force-dynamic";

export default async function CrmPage() {
  const data = await withAuthorizedContext(
    { module: "crm_basic", permission: "crm:read" },
    async (ctx) => {
      const hasCrmFull = hasModule(ctx.plan, "crm_full", ctx.extraModules);
      const hasProjects = hasModule(ctx.plan, "projects", ctx.extraModules);
      const hasClientPortal = hasModule(ctx.plan, "client_portal", ctx.extraModules);
      const [overview, proposals] = await Promise.all([
        getCrmOverview(ctx.organizationId),
        hasCrmFull ? listProposals(ctx.organizationId) : Promise.resolve([]),
      ]);
      return {
        overview: serializeJson(overview),
        proposals: serializeJson(proposals),
        hasCrmFull,
        hasProjects,
        canWriteCrm: hasPermission(ctx.role, "crm:write"),
        canWriteClients: hasPermission(ctx.role, "clients:write"),
        canInvitePortal: hasClientPortal && hasPermission(ctx.role, "team:manage"),
      };
    },
  );

  return (
    <CrmWorkspace
      stages={data.overview.stages}
      opportunities={data.overview.opportunities}
      leads={data.overview.leads}
      clients={data.overview.clients}
      proposals={data.proposals}
      activities={data.overview.activities}
      hasCrmFull={data.hasCrmFull}
      hasProjects={data.hasProjects}
      canWriteCrm={data.canWriteCrm}
      canWriteClients={data.canWriteClients}
      canInvitePortal={data.canInvitePortal}
    />
  );
}
