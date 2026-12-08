"use client";

import { Download, Lock, TrendingUp } from "lucide-react";
import { formatCents } from "@/core/modules/finance/money";
import { Badge } from "@/core/ui/primitives/badge";
import { Button } from "@/core/ui/primitives/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/primitives/card";
import { MoneyDisplay } from "@/core/ui/primitives/money-display";
import { HorizontalMetricBars, MonthlyCashflowChart } from "./bi-charts";
import type { AdvancedBiReportDto } from "./reports-types";

interface AdvancedBiPanelProps {
  period: string;
  hasAdvancedBi: boolean;
  canExport: boolean;
  bi: AdvancedBiReportDto | null;
  monthlyCashflow: Array<{
    month: string;
    realizedInflowCents: string;
    realizedOutflowCents: string;
  }>;
}

function DeltaBadge({
  value,
  suffix = "%",
}: {
  value: number | null;
  suffix?: string;
}) {
  if (value === null) {
    return <Badge tone="neutral">Sem base anterior</Badge>;
  }
  const tone = value > 0 ? "positive" : value < 0 ? "danger" : "neutral";
  const prefix = value > 0 ? "+" : "";
  return (
    <Badge tone={tone}>
      {prefix}
      {value.toFixed(1)}
      {suffix}
    </Badge>
  );
}

export function AdvancedBiPanel({
  period,
  hasAdvancedBi,
  canExport,
  bi,
  monthlyCashflow,
}: AdvancedBiPanelProps) {
  if (!hasAdvancedBi || !bi) {
    return (
      <Card className="border-accent/30 bg-surface-muted/30">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-accent" />
            BI Avancado · Plano Inteligencia
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-ink-muted">
          <p>
            Desbloqueie comparativos historicos entre periodos, calculo de MRR/ARR,
            previsao de caixa 30/60/90 dias, rentabilidade por cliente e servico e
            indicadores de SLA operacional.
          </p>
          <p className="text-xs">
            Para habilitar neste ambiente, ative o plano{" "}
            <code className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-ink">
              intelligence
            </code>{" "}
            no manifesto ou via <code className="font-mono">CLIENT_PLAN_OVERRIDE</code>.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-ink-muted">
          <TrendingUp className="h-4 w-4 text-accent" />
          <span>
            {bi.periodComparison.previousAvailable
              ? `Comparando com: ${bi.periodComparison.previousLabel}`
              : "Periodo completo selecionado (comparativo entre janelas desativado)."}
          </span>
        </div>
        {canExport ? (
          <Button type="button" size="sm" variant="secondary" asChild>
            <a href={`/api/reports/export?dataset=advanced_bi&period=${period}`}>
              <Download className="h-3.5 w-3.5" />
              Exportar CSV BI
            </a>
          </Button>
        ) : null}
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs text-ink-muted">Receita Recebida</CardTitle>
            {bi.periodComparison.previousAvailable ? (
              <DeltaBadge value={bi.periodComparison.receivedCents.deltaPercent} />
            ) : null}
          </CardHeader>
          <CardContent className="text-xl font-semibold text-positive">
            <MoneyDisplay amountCents={BigInt(bi.periodComparison.receivedCents.current)} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs text-ink-muted">Valor Contratado</CardTitle>
            {bi.periodComparison.previousAvailable ? (
              <DeltaBadge value={bi.periodComparison.contractedCents.deltaPercent} />
            ) : null}
          </CardHeader>
          <CardContent className="text-xl font-semibold text-ink">
            <MoneyDisplay amountCents={BigInt(bi.periodComparison.contractedCents.current)} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs text-ink-muted">MRR / ARR Recorrente</CardTitle>
            <Badge tone="accent">{bi.recurring.activeRecurringContracts} contratos</Badge>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-semibold text-ink">
              <MoneyDisplay amountCents={BigInt(bi.recurring.mrrCents)} />
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              ARR: <MoneyDisplay amountCents={BigInt(bi.recurring.arrCents)} />
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs text-ink-muted">SLA & Ciclo Comercial</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-xs">
            <p>
              Tarefas no prazo: <strong>{bi.sla.taskOnTimePercent}%</strong> (
              {bi.sla.tasksOnTime}/{bi.sla.tasksEvaluated})
            </p>
            <p>
              Projetos no prazo: <strong>{bi.sla.projectOnTimePercent}%</strong> (
              {bi.sla.projectsOnTime}/{bi.sla.projectsEvaluated})
            </p>
            <p>
              Ciclo medio ganho: <strong>{bi.sla.avgSalesCycleDays} dias</strong>
            </p>
          </CardContent>
        </Card>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Fluxo Mensal Realizado</CardTitle>
          </CardHeader>
          <CardContent>
            <MonthlyCashflowChart rows={monthlyCashflow} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Previsao de Caixa (30 / 60 / 90 dias)</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-border p-0 text-xs">
            {bi.cashForecast.map((row) => (
              <div
                key={row.horizon}
                className="flex items-center justify-between gap-3 px-5 py-3.5"
              >
                <div>
                  <p className="font-semibold text-ink">{row.label}</p>
                  <p className="text-ink-muted">
                    Entradas: <MoneyDisplay amountCents={BigInt(row.expectedInflowCents)} /> ·
                    Saidas: <MoneyDisplay amountCents={BigInt(row.expectedOutflowCents)} />
                  </p>
                </div>
                <div className="text-right font-semibold">
                  <MoneyDisplay amountCents={BigInt(row.projectedNetCents)} />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Rentabilidade & Concentracao por Cliente</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <HorizontalMetricBars
              emptyLabel="Sem contratos vinculados a clientes."
              items={bi.clientProfitability.slice(0, 6).map((c) => ({
                id: c.clientId,
                label: c.clientName,
                valueLabel: formatCents(BigInt(c.contractedCents)),
                percent: c.revenueSharePercent,
              }))}
            />
            <div className="divide-y divide-border border-t border-border pt-2 text-xs">
              {bi.clientProfitability.slice(0, 6).map((c) => (
                <div key={c.clientId} className="flex items-center justify-between py-2">
                  <span className="font-medium text-ink">{c.clientName}</span>
                  <span className="text-ink-muted">
                    Margem: <MoneyDisplay amountCents={BigInt(c.marginCents)} /> (
                    {c.marginPercent.toFixed(1)}%)
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Rentabilidade por Servico</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-border p-0 text-xs">
            {bi.serviceProfitability.length === 0 ? (
              <p className="p-5 text-ink-muted">Sem servicos vinculados.</p>
            ) : (
              bi.serviceProfitability.map((svc) => (
                <div
                  key={svc.serviceId}
                  className="flex items-center justify-between gap-2 px-5 py-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-ink">{svc.serviceName}</span>
                      {svc.isRecurring ? <Badge tone="accent">Recorrente</Badge> : null}
                    </div>
                    <p className="text-ink-muted">
                      {svc.projectsCount} projetos · Contratado:{" "}
                      <MoneyDisplay amountCents={BigInt(svc.contractedCents)} />
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-ink">
                      <MoneyDisplay amountCents={BigInt(svc.marginCents)} />
                    </p>
                    <Badge tone={svc.marginPercent >= 30 ? "positive" : "neutral"}>
                      {svc.marginPercent.toFixed(1)}%
                    </Badge>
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
