import { withAuthorizedContext } from "@/core/auth/guard";
import { serializeJson } from "@/core/http/json";
import { getPortalOverview } from "@/core/modules/portal/portal.service";
import { PortalOverview } from "@/core/ui/modules/portal/portal-overview";

export const dynamic = "force-dynamic";

export default async function PortalPage() {
  const overview = await withAuthorizedContext(
    { module: "client_portal", permission: "portal:read" },
    async (ctx) => serializeJson(await getPortalOverview(ctx)),
  );

  return <PortalOverview data={overview} />;
}
