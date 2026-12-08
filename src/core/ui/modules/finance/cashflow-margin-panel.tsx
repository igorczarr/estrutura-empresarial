"use client";

import { Badge } from "@/core/ui/primitives/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/primitives/card";
import { MoneyDisplay } from "@/core/ui/primitives/money-display";
import type {
  CategorySummaryDto,
  MonthlyCashflowRowDto,
  ProjectMarginDto,
} from "./finance-types";

interface CashflowMarginPanelProps {
  monthlyCashflow: MonthlyCashflowRowDto[];
  projectMargins: ProjectMarginDto[];
  categorySummary: CategorySummaryDto[];
}

export function CashflowMarginPanel({
  monthlyCashflow,
  projectMargins,
  categorySummary,
}: CashflowMarginPanelProps) {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Fluxo de Caixa Mensal (Realizado vs Previsto)</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          {monthlyCashflow.length === 0 ? (
            <p className="p-6 text-center text-xs text-ink-muted">
              Sem movimentacoes financeiras registradas.
            </p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-surface-muted/50 text-ink-muted">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Mes</th>
                  <th className="px-4 py-2.5 font-medium">Entradas Real.</th>
                  <th className="px-4 py-2.5 font-medium">A Receber</th>
                  <th className="px-4 py-2.5 font-medium">Saidas Real.</th>
                  <th className="px-4 py-2.5 font-medium">A Pagar</th>
                  <th className="px-4 py-2.5 font-medium">Saldo Proj.</th>
                  <th className="px-4 py-2.5 font-medium">Acumulado Real.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {monthlyCashflow.map((row) => (
                  <tr key={row.month}>
                    <td className="px-4 py-2.5 font-mono font-medium text-ink">
                      {row.month}
                    </td>
                    <td className="px-4 py-2.5 text-positive">
                      <MoneyDisplay amountCents={BigInt(row.realizedInflowCents)} />
                    </td>
                    <td className="px-4 py-2.5 text-ink-muted">
                      <MoneyDisplay amountCents={BigInt(row.expectedInflowCents)} />
                    </td>
                    <td className="px-4 py-2.5 text-danger">
                      <MoneyDisplay amountCents={BigInt(row.realizedOutflowCents)} />
                    </td>
                    <td className="px-4 py-2.5 text-ink-muted">
                      <MoneyDisplay amountCents={BigInt(row.expectedOutflowCents)} />
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-ink">
                      <MoneyDisplay amountCents={BigInt(row.projectedNetCents)} />
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-ink">
                      <MoneyDisplay amountCents={BigInt(row.cumulativeNetCents)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Rentabilidade & Margem por Projeto</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-border p-0">
            {projectMargins.length === 0 ? (
              <p className="p-6 text-center text-xs text-ink-muted">
                Nenhum projeto cadastrado ainda.
              </p>
            ) : (
              projectMargins.map((pm) => (
                <div
                  key={pm.projectId}
                  className="flex items-center justify-between gap-3 px-5 py-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-ink">{pm.projectName}</p>
                    <p className="text-ink-muted">
                      {pm.clientName} · Despesas:{" "}
                      <MoneyDisplay amountCents={BigInt(pm.expensesCents)} />
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-ink">
                      <MoneyDisplay amountCents={BigInt(pm.marginCents)} />
                    </p>
                    <Badge tone={pm.marginPercent >= 30 ? "positive" : "neutral"}>
                      {pm.marginPercent.toFixed(1)}%
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Resumo por Categoria (DRE Gerencial)</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-border p-0">
            {categorySummary.length === 0 ? (
              <p className="p-6 text-center text-xs text-ink-muted">
                Sem lancamentos categorizados.
              </p>
            ) : (
              categorySummary.map((cat) => (
                <div
                  key={`${cat.type}:${cat.categoryId}`}
                  className="flex items-center justify-between gap-3 px-5 py-3 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <Badge tone={cat.type === "INCOME" ? "positive" : "danger"}>
                      {cat.type === "INCOME" ? "Receita" : "Despesa"}
                    </Badge>
                    <span className="font-medium text-ink">{cat.categoryName}</span>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-ink">
                      <MoneyDisplay amountCents={BigInt(cat.realizedCents)} />
                    </p>
                    <p className="text-[11px] text-ink-muted">
                      Previsto: <MoneyDisplay amountCents={BigInt(cat.plannedCents)} />
                    </p>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
