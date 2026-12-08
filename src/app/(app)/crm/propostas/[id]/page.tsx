import { notFound } from "next/navigation";
import { clientManifest } from "@/client";
import { withAuthorizedContext } from "@/core/auth/guard";
import { AppError } from "@/core/errors/app-error";
import { serializeJson } from "@/core/http/json";
import { getProposalById } from "@/core/modules/crm/proposals.service";
import { ProposalPrintView } from "@/core/ui/modules/crm/proposal-print-view";

export const dynamic = "force-dynamic";

export default async function PropostaPrintPage(props: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await props.params;

  const proposal = await withAuthorizedContext(
    { module: "crm_full", permission: "crm:read" },
    async (ctx) => {
      try {
        return serializeJson(await getProposalById(ctx.organizationId, id));
      } catch (error) {
        if (error instanceof AppError && error.code === "NOT_FOUND") {
          return null;
        }
        throw error;
      }
    },
  );

  if (!proposal) {
    notFound();
  }

  return (
    <ProposalPrintView
      proposal={proposal}
      brand={{
        commercialName: clientManifest.brand.commercialName,
        legalName: clientManifest.brand.legalName,
        supportEmail: clientManifest.brand.supportEmail,
        tagline: clientManifest.brand.tagline,
      }}
    />
  );
}
