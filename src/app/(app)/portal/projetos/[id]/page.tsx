import { withAuthorizedContext } from "@/core/auth/guard";
import { serializeJson } from "@/core/http/json";
import { getPortalProjectDetail } from "@/core/modules/portal/portal.service";
import { PortalProjectView } from "@/core/ui/modules/portal/portal-project-view";

export const dynamic = "force-dynamic";

export default async function PortalProjetoDetalhePage(props: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await props.params;
  const project = await withAuthorizedContext(
    { module: "client_portal", permission: "portal:read" },
    async (ctx) => serializeJson(await getPortalProjectDetail(ctx, id)),
  );

  return <PortalProjectView project={project} />;
}
