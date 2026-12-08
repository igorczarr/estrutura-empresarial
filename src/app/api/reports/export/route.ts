import { NextResponse } from "next/server";
import { z } from "zod";
import { withAuthorizedContext } from "@/core/auth/guard";
import { handleRouteError } from "@/core/http/json";
import { exportAdvancedBiCsv } from "@/core/modules/reports/advanced-bi.service";
import { exportReportCsv } from "@/core/modules/reports/reports.service";

const DatasetSchema = z.enum(["commercial", "operations", "finance", "advanced_bi"]);

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const url = new URL(request.url);
    const dataset = DatasetSchema.parse(url.searchParams.get("dataset"));
    const period = url.searchParams.get("period");

    const file =
      dataset === "advanced_bi"
        ? await withAuthorizedContext(
            { module: "advanced_bi", permission: "data:export" },
            async (ctx) => exportAdvancedBiCsv(ctx.organizationId, period),
          )
        : await withAuthorizedContext(
            { module: "reports", permission: "data:export" },
            async (ctx) => exportReportCsv(ctx.organizationId, dataset, period),
          );

    return new NextResponse(file.csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${file.filename}"`,
      },
    });
  } catch (error) {
    return handleRouteError(error, "/api/reports/export");
  }
}
