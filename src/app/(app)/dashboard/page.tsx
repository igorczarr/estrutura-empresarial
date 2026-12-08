import Link from "next/link";
import { redirect } from "next/navigation";
import { clientManifest } from "@/client";
import { resolveAuthContext } from "@/core/auth/context";
import { CORE_VERSION } from "@/core/config/env";
import { PLAN_LABELS } from "@/core/config/plans";
import { getExecutiveDashboardData } from "@/core/modules/analytics/dashboard.service";
import { parseDashboardPeriod } from "@/core/modules/analytics/period";
import { PeriodSelector } from "@/core/ui/modules/analytics/period-selector";
import { Badge } from "@/core/ui/primitives/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/primitives/card";
import { MoneyDisplay } from "@/core/ui/primitives/money-display";

export const dynamic = "force-dynamic";

export default async function DashboardPage(props: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await props.searchParams;
  const period = parseDashboardPeriod(
    typeof query.period === "string" ? query.period : undefined,
  );

  const ctx = await resolveAuthContext();
  if (ctx.role === "CLIENT_PORTAL") {
    redirect("/portal");
  }
  const data = await getExecutiveDashboardData(ctx, period);
  const { kpis } = data;

  const financialCards = [
    {
      label: "Valor Contratado",
      valueCents: kpis.financial.contractedCents,
      hint: data.range.label,
    },
    {
      label: "Faturado / Em Cobranca",
      valueCents: kpis.financial.billedCents,
      hint: "Parcelas faturadas/pagas/atraso",
    },
    {
      label: "Efetivamente Recebido",
      valueCents: kpis.financial.receivedCents,
      hint: data.range.label,
    },
    {
      label: "Em Aberto / Atrasado",
      valueCents: kpis.financial.pendingCents,
      hint: `Atrasado: ${(Number(kpis.financial.overdueCents) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}`,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 border-b border-border pb-5 lg:flex-row lg:items-end">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
            Modulo 01 · Painel Executivo
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">
            {ctx.organizationName}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <PeriodSelector active={period} />
          <Badge tone="accent">Plano {PLAN_LABELS[ctx.plan]}</Badge>
          <Badge tone="neutral">Preset {clientManifest.presetId}</Badge>
          <Badge tone="positive">Core v{CORE_VERSION}</Badge>
        </div>
      </div>

      {data.canReadFinance ? (
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {financialCards.map((card) => (
            <Card key={card.label}>
              <CardHeader>
                <CardTitle>{card.label}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-semibold text-ink">
                  <MoneyDisplay amountCents={card.valueCents} />
                </p>
                <p className="mt-1 text-xs text-ink-muted">{card.hint}</p>
              </CardContent>
            </Card>
          ))}
        </section>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {data.canReadCrm ? (
          <>
            <Card>
              <CardHeader>
                <CardTitle>Leads no Periodo</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="font-mono text-2xl font-semibold tabular-nums text-ink">
                  {kpis.commercial.leadsInPeriod}
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  Conversao: {kpis.commercial.leadConversionRatePct}% (
                  {kpis.commercial.convertedLeadsInPeriod} clientes)
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Pipeline Aberto</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-semibold text-ink">
                  <MoneyDisplay amountCents={kpis.commercial.openPipelineCents} />
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  {kpis.commercial.openOpportunitiesCount} oportunidades ativas ·{" "}
                  {kpis.commercial.activeClientsCount} clientes
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Ganhos no Periodo</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-semibold text-ink">
                  <MoneyDisplay amountCents={kpis.commercial.wonInPeriodCents} />
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  {kpis.commercial.wonInPeriodCount} negocios fechados
                </p>
              </CardContent>
            </Card>
          </>
        ) : null}

        <Card>
          <CardHeader>
            <CardTitle>Operacao & Tarefas</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-2xl font-semibold tabular-nums text-ink">
              {kpis.operations.openTasksCount}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              {kpis.operations.overdueTasksCount} atrasadas ·{" "}
              {kpis.operations.completedTasksInPeriodCount} concluidas
            </p>
          </CardContent>
        </Card>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        {data.canReadCrm ? (
          <Card>
            <CardHeader>
              <CardTitle>Funil Comercial por Estagio</CardTitle>
              <Link href="/crm" className="text-xs font-medium text-accent hover:underline">
                Abrir CRM
              </Link>
            </CardHeader>
            <CardContent className="divide-y divide-border text-sm">
              {kpis.commercial.pipelineByStage.length === 0 ? (
                <p className="py-3 text-xs text-ink-muted">
                  Nenhum estagio aberto configurado.
                </p>
              ) : (
                kpis.commercial.pipelineByStage.map((stage) => (
                  <div
                    key={stage.stageId}
                    className="flex items-center justify-between py-2.5"
                  >
                    <span className="text-ink">
                      {stage.stageName}{" "}
                      <span className="font-mono text-xs text-ink-muted">
                        ({stage.count})
                      </span>
                    </span>
                    <span className="font-medium text-ink">
                      <MoneyDisplay amountCents={stage.totalCents} />
                    </span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        ) : null}

        {data.canReadFinance ? (
          <Card>
            <CardHeader>
              <CardTitle>Proximas Parcelas & Atrasos</CardTitle>
              <Link
                href="/financeiro"
                className="text-xs font-medium text-accent hover:underline"
              >
                Abrir Financeiro
              </Link>
            </CardHeader>
            <CardContent className="divide-y divide-border text-sm">
              {data.upcomingInstallments.length === 0 ? (
                <p className="py-3 text-xs text-ink-muted">
                  Nenhuma parcela pendente no momento.
                </p>
              ) : (
                data.upcomingInstallments.map((inst) => (
                  <div
                    key={inst.id}
                    className="flex items-center justify-between gap-2 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-ink">
                        {inst.clientName} · {inst.contractTitle} (#
                        {inst.installmentNumber})
                      </p>
                      <p className="text-[11px] text-ink-muted">
                        Vencimento:{" "}
                        {new Date(inst.dueDate).toLocaleDateString("pt-BR", {
                          timeZone: "UTC",
                        })}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Badge
                        tone={
                          inst.effectiveStatus === "OVERDUE"
                            ? "danger"
                            : "neutral"
                        }
                      >
                        {inst.effectiveStatus === "OVERDUE"
                          ? "Atrasada"
                          : "Aberta"}
                      </Badge>
                      <span className="text-xs font-semibold text-ink">
                        <MoneyDisplay amountCents={inst.openCents} />
                      </span>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        ) : null}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Uso das Quotas do Plano</CardTitle>
            <Badge tone="neutral">{PLAN_LABELS[ctx.plan]}</Badge>
          </CardHeader>
          <CardContent className="divide-y divide-border text-sm">
            <div className="flex justify-between py-2">
              <span className="text-ink-muted">Usuarios internos</span>
              <span className="font-mono font-medium tabular-nums">
                {data.quotaUsage.users} / {ctx.quotas.users}
              </span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-ink-muted">Formularios dinamicos</span>
              <span className="font-mono font-medium tabular-nums">
                {data.quotaUsage.forms} / {ctx.quotas.forms}
              </span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-ink-muted">Armazenamento R2 (MB)</span>
              <span className="font-mono font-medium tabular-nums">
                {data.quotaUsage.storageMb} / {ctx.quotas.storageMb}
              </span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-ink-muted">Automacoes ativas</span>
              <span className="font-mono font-medium tabular-nums">
                {data.quotaUsage.activeAutomations} /{" "}
                {ctx.quotas.activeAutomations}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Atividades Recentes</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-border text-xs">
            {data.recentActivities.length === 0 ? (
              <p className="py-3 text-ink-muted">
                Nenhuma atividade registrada ainda.
              </p>
            ) : (
              data.recentActivities.map((act) => (
                <div
                  key={act.id}
                  className="flex items-center justify-between gap-2 py-2"
                >
                  <span className="text-ink">{act.summary}</span>
                  <span className="shrink-0 font-mono text-ink-muted">
                    {new Date(act.createdAt).toLocaleDateString("pt-BR")}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
