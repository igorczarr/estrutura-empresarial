import { withAuthorizedContext } from "@/core/auth/guard";
import { hasPermission } from "@/core/auth/permissions";
import { hasModule } from "@/core/config/plans";
import { serializeJson } from "@/core/http/json";
import { getAdvancedBiReport } from "@/core/modules/reports/advanced-bi.service";
import { getExecutiveReport } from "@/core/modules/reports/reports.service";
import { ReportsWorkspace } from "@/core/ui/modules/reports/reports-workspace";

export const dynamic = "force-dynamic";

export default async function RelatoriosPage(props: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await props.searchParams;
  const rawPeriod = typeof query.period === "string" ? query.period : undefined;

  const data = await withAuthorizedContext(
    { module: "reports", permission: "reports:read" },
    async (ctx) => {
      const hasAdvancedBi = hasModule(ctx.plan, "advanced_bi", ctx.extraModules);
      const [result, advancedBiResult] = await Promise.all([
        getExecutiveReport(ctx.organizationId, rawPeriod),
        hasAdvancedBi
          ? getAdvancedBiReport(ctx.organizationId, rawPeriod)
          : Promise.resolve(null),
      ]);
      return {
        result: serializeJson(result),
        advancedBi: advancedBiResult ? serializeJson(advancedBiResult.bi) : null,
        hasAdvancedBi,
        canExport: hasPermission(ctx.role, "data:export"),
      };
    },
  );

  return (
    <ReportsWorkspace
      period={data.result.period}
      periodLabel={data.result.periodLabel}
      report={data.result.report}
      canExport={data.canExport}
      hasAdvancedBi={data.hasAdvancedBi}
      advancedBi={data.advancedBi}
    />
  );
}
