"use client";

import { useState } from "react";
import Link from "next/link";
import { Download, Printer } from "lucide-react";
import { DASHBOARD_PERIOD_OPTIONS } from "@/core/modules/analytics/period";
import { Badge } from "@/core/ui/primitives/badge";
import { Button } from "@/core/ui/primitives/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/primitives/card";
import { MoneyDisplay } from "@/core/ui/primitives/money-display";
import { Tabs } from "@/core/ui/primitives/tabs";
import { AdvancedBiPanel } from "./advanced-bi-panel";
import type { AdvancedBiReportDto, ExecutiveReportDto } from "./reports-types";

export type { ExecutiveReportDto };

interface ReportsWorkspaceProps {
  period: string;
  periodLabel: string;
  report: ExecutiveReportDto;
  canExport: boolean;
  hasAdvancedBi: boolean;
  advancedBi: AdvancedBiReportDto | null;
}

export function ReportsWorkspace({
  period,
  periodLabel,
  report,
  canExport,
  hasAdvancedBi,
  advancedBi,
}: ReportsWorkspaceProps) {
  const [tab, setTab] = useState<"overview" | "advanced_bi">("overview");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
            Relatorios Gerenciais · {periodLabel}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">
            Relatorios & BI
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          {DASHBOARD_PERIOD_OPTIONS.map((opt) => (
            <Link
              key={opt.key}
              href={`/relatorios?period=${opt.key}`}
              className={`rounded-[var(--radius-brand)] border px-3 py-1.5 text-xs font-medium transition-colors ${
                period === opt.key
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-surface text-ink-muted hover:text-ink"
              }`}
            >
              {opt.label}
            </Link>
          ))}
          <Button type="button" size="sm" variant="secondary" onClick={() => window.print()}>
            <Printer className="h-3.5 w-3.5" />
            Imprimir
          </Button>
        </div>
      </div>

      <Tabs
        active={tab}
        onChange={setTab}
        items={[
          { id: "overview", label: "Relatorio Gerencial" },
          { id: "advanced_bi", label: "BI Avancado" },
        ]}
      />

      {tab === "advanced_bi" ? (
        <AdvancedBiPanel
          period={period}
          hasAdvancedBi={hasAdvancedBi}
          canExport={canExport}
          bi={advancedBi}
          monthlyCashflow={report.finance.monthlyCashflow}
        />
      ) : (
        <>
          {canExport ? (
            <div className="flex flex-wrap items-center gap-2 print:hidden">
              <span className="text-xs font-medium text-ink-muted">Exportar CSV (Excel):</span>
              {(
                [
                  ["commercial", "Comercial"],
                  ["operations", "Operacional"],
                  ["finance", "Financeiro"],
                ] as const
              ).map(([dataset, label]) => (
                <Button key={dataset} type="button" size="sm" variant="secondary" asChild>
                  <a href={`/api/reports/export?dataset=${dataset}&period=${period}`}>
                    <Download className="h-3.5 w-3.5" />
                    {label}
                  </a>
                </Button>
              ))}
            </div>
          ) : null}

          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle>Comercial</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                <p>
                  Leads: <strong>{report.commercial.leadsCount}</strong> (Conversao:{" "}
                  <strong>{report.commercial.leadConversionPercent}%</strong>)
                </p>
                <p>
                  Win rate: <strong>{report.commercial.winRatePercent}%</strong> (
                  {report.commercial.wonOpportunities} ganhas /{" "}
                  {report.commercial.lostOpportunities} perdidas)
                </p>
                <p>
                  Ticket medio:{" "}
                  <strong>
                    <MoneyDisplay amountCents={BigInt(report.commercial.averageTicketCents)} />
                  </strong>
                </p>
                <p>
                  Propostas: <strong>{report.commercial.proposalsAccepted}</strong> aceitas de{" "}
                  <strong>{report.commercial.proposalsTotal}</strong>
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Operacional</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                <p>
                  Tarefas concluidas: <strong>{report.operations.tasksDone}</strong>
                </p>
                <p>
                  Tarefas em aberto: <strong>{report.operations.tasksOpen}</strong> (
                  <span className="text-danger">{report.operations.tasksOverdue} atrasadas</span>)
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {report.operations.projectsByStatus.map((p) => (
                    <Badge key={p.status} tone="neutral">
                      {p.status}: {p.count}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Financeiro</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                <p>
                  Contratado:{" "}
                  <strong>
                    <MoneyDisplay amountCents={BigInt(report.finance.snapshot.contractedCents)} />
                  </strong>
                </p>
                <p>
                  Recebido:{" "}
                  <strong className="text-positive">
                    <MoneyDisplay amountCents={BigInt(report.finance.snapshot.receivedCents)} />
                  </strong>
                </p>
                <p>
                  Inadimplencia:{" "}
                  <strong className="text-danger">
                    <MoneyDisplay amountCents={BigInt(report.finance.snapshot.overdueCents)} />
                  </strong>
                </p>
                <p>
                  Saldo de caixa:{" "}
                  <strong>
                    <MoneyDisplay amountCents={BigInt(report.finance.snapshot.netCashCents)} />
                  </strong>
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Carga por Responsavel</CardTitle>
              </CardHeader>
              <CardContent className="divide-y divide-border p-0 text-xs">
                {report.operations.memberWorkload.length === 0 ? (
                  <p className="p-5 text-ink-muted">Sem tarefas cadastradas.</p>
                ) : (
                  report.operations.memberWorkload.map((row) => (
                    <div
                      key={row.name}
                      className="flex items-center justify-between gap-2 px-5 py-3"
                    >
                      <span className="font-medium text-ink">{row.name}</span>
                      <span className="text-ink-muted">
                        {row.openTasks} abertas ({row.overdueTasks} atrasadas) · {row.doneTasks}{" "}
                        concluidas
                      </span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Margem por Projeto</CardTitle>
              </CardHeader>
              <CardContent className="divide-y divide-border p-0 text-xs">
                {report.finance.projectMargins.length === 0 ? (
                  <p className="p-5 text-ink-muted">Sem projetos vinculados.</p>
                ) : (
                  report.finance.projectMargins.map((pm) => (
                    <div
                      key={pm.projectId}
                      className="flex items-center justify-between gap-2 px-5 py-3"
                    >
                      <div>
                        <p className="font-medium text-ink">{pm.projectName}</p>
                        <p className="text-ink-muted">{pm.clientName}</p>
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
          </div>
        </>
      )}
    </div>
  );
}
