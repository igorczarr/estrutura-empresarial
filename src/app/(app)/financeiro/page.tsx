import { withAuthorizedContext } from "@/core/auth/guard";
import { hasPermission } from "@/core/auth/permissions";
import { hasModule } from "@/core/config/plans";
import { serializeJson } from "@/core/http/json";
import { getFinanceOverview } from "@/core/modules/finance/finance.service";
import { FinanceWorkspace } from "@/core/ui/modules/finance/finance-workspace";

export const dynamic = "force-dynamic";

export default async function FinanceiroPage(props: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await props.searchParams;

  const data = await withAuthorizedContext(
    { module: "finance_basic", permission: "finance:read" },
    async (ctx) => {
      const hasFinanceFull = hasModule(
        ctx.plan,
        "finance_full",
        ctx.extraModules,
      );
      const overview = await getFinanceOverview(ctx.organizationId, {
        includeFullAnalytics: hasFinanceFull,
      });
      return {
        overview: serializeJson(overview),
        hasFinanceFull,
        canWrite: hasPermission(ctx.role, "finance:write"),
      };
    },
  );

  const amountCentsParam =
    typeof query.amountCents === "string" ? query.amountCents : "";
  const totalBrlPrefill =
    amountCentsParam && /^\d+$/.test(amountCentsParam) && BigInt(amountCentsParam) > 0n
      ? (Number(amountCentsParam) / 100).toFixed(2).replace(".", ",")
      : undefined;

  const prefill =
    query.newContract === "1"
      ? {
          openForm: true,
          clientId:
            typeof query.clientId === "string" ? query.clientId : undefined,
          totalBrl: totalBrlPrefill,
          title: typeof query.title === "string" ? query.title : undefined,
        }
      : undefined;

  return (
    <FinanceWorkspace
      snapshot={data.overview.snapshot}
      contracts={data.overview.contracts}
      installments={data.overview.installments}
      expenses={data.overview.expenses}
      transactions={data.overview.transactions}
      categories={data.overview.categories}
      clients={data.overview.clients}
      projects={data.overview.projects}
      services={data.overview.services}
      monthlyCashflow={data.overview.monthlyCashflow}
      projectMargins={data.overview.projectMargins}
      categorySummary={data.overview.categorySummary}
      hasFinanceFull={data.hasFinanceFull}
      canWrite={data.canWrite}
      prefill={prefill}
    />
  );
}
