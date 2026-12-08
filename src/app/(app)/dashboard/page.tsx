import { clientManifest } from "@/client";
import { resolveAuthContext } from "@/core/auth/context";
import { CORE_VERSION } from "@/core/config/env";
import { PLAN_LABELS, PLAN_MODULES } from "@/core/config/plans";
import { Badge } from "@/core/ui/primitives/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/primitives/card";
import { MoneyDisplay } from "@/core/ui/primitives/money-display";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const ctx = await resolveAuthContext();
  const activeModules = PLAN_MODULES[ctx.plan];

  const structuralKpis = [
    { label: "Valor Contratado", valueCents: 0n, formula: "sum(Contract.totalCents)" },
    { label: "Valor Faturado", valueCents: 0n, formula: "sum(ReceivableInstallment != SCHEDULED)" },
    { label: "Efetivamente Recebido", valueCents: 0n, formula: "sum(FinancialTransaction.INFLOW)" },
    { label: "Em Aberto / Pendente", valueCents: 0n, formula: "sum(amountCents - paidCents)" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 border-b border-border pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
            Modulo 01 · Painel Executivo
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">
            {ctx.organizationName}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone="accent">Plano {PLAN_LABELS[ctx.plan]}</Badge>
          <Badge tone="neutral">Preset {clientManifest.presetId}</Badge>
          <Badge tone="positive">Core v{CORE_VERSION}</Badge>
        </div>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {structuralKpis.map((kpi) => (
          <Card key={kpi.label}>
            <CardHeader>
              <CardTitle>{kpi.label}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-semibold text-ink">
                <MoneyDisplay amountCents={kpi.valueCents} />
              </p>
              <p className="mt-1 font-mono text-[11px] text-ink-muted">
                {kpi.formula}
              </p>
            </CardContent>
          </Card>
        ))}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Quotas Contratuais do Plano</CardTitle>
            <Badge tone="neutral">{PLAN_LABELS[ctx.plan]}</Badge>
          </CardHeader>
          <CardContent className="divide-y divide-border text-sm">
            <div className="flex justify-between py-2">
              <span className="text-ink-muted">Usuarios internos</span>
              <span className="font-mono tabular-nums font-medium">{ctx.quotas.users}</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-ink-muted">Paginas publicas</span>
              <span className="font-mono tabular-nums font-medium">{ctx.quotas.publicPages}</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-ink-muted">Formularios dinamicos</span>
              <span className="font-mono tabular-nums font-medium">{ctx.quotas.forms}</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-ink-muted">Armazenamento R2 (MB)</span>
              <span className="font-mono tabular-nums font-medium">{ctx.quotas.storageMb}</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-ink-muted">Automacoes ativas</span>
              <span className="font-mono tabular-nums font-medium">{ctx.quotas.activeAutomations}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Modulos Habilitados ({activeModules.length})</CardTitle>
            <Badge tone="positive">Servidor Validado</Badge>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {activeModules.map((mod) => (
                <Badge key={mod} tone="neutral" className="font-mono">
                  {mod}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
