"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock } from "lucide-react";
import { PROJECT_STATUS_META } from "@/core/ui/modules/operations/projects-panel";
import { Badge } from "@/core/ui/primitives/badge";
import { Button } from "@/core/ui/primitives/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/primitives/card";
import { MoneyDisplay } from "@/core/ui/primitives/money-display";
import type { PortalOverviewDto } from "./portal-types";

const INSTALLMENT_LABELS: Record<
  string,
  { label: string; tone: "neutral" | "positive" | "warning" | "danger" }
> = {
  SCHEDULED: { label: "Agendada", tone: "neutral" },
  BILLED: { label: "Em cobranca", tone: "warning" },
  PARTIAL: { label: "Parcial", tone: "warning" },
  PAID: { label: "Paga", tone: "positive" },
  OVERDUE: { label: "Atrasada", tone: "danger" },
  CANCELED: { label: "Cancelada", tone: "neutral" },
};

export function PortalOverview({ data }: { data: PortalOverviewDto }) {
  const awaitingApproval = data.projects.filter(
    (p) => p.status === "AWAITING_APPROVAL",
  );
  const firstAwaiting = awaitingApproval[0];

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-5">
        <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
          Portal do Cliente · {data.client.tradeName ?? data.client.name}
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">
          Acompanhamento de Projetos & Faturas
        </h1>
      </div>

      {firstAwaiting ? (
        <div className="flex flex-col justify-between gap-3 rounded-[var(--radius-brand)] border border-accent/30 bg-accent/10 px-4 py-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2 text-xs text-ink">
            <Clock className="h-4 w-4 shrink-0 text-accent" />
            <span>
              Voce possui <strong>{awaitingApproval.length}</strong>{" "}
              {awaitingApproval.length === 1
                ? "entrega aguardando sua aprovacao."
                : "entregas aguardando sua aprovacao."}
            </span>
          </div>
          <Button type="button" size="sm" asChild>
            <Link href={`/portal/projetos/${firstAwaiting.id}`}>
              Revisar agora
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs text-ink-muted">Total Contratado</CardTitle>
          </CardHeader>
          <CardContent className="text-xl font-semibold text-ink">
            <MoneyDisplay amountCents={BigInt(data.financeSummary.totalContractedCents)} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs text-ink-muted">Ja Quitados</CardTitle>
          </CardHeader>
          <CardContent className="text-xl font-semibold text-positive">
            <MoneyDisplay amountCents={BigInt(data.financeSummary.totalPaidCents)} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs text-ink-muted">Em Aberto</CardTitle>
          </CardHeader>
          <CardContent className="text-xl font-semibold text-ink">
            <MoneyDisplay amountCents={BigInt(data.financeSummary.totalOpenCents)} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs text-ink-muted">Em Atraso</CardTitle>
          </CardHeader>
          <CardContent className="text-xl font-semibold text-danger">
            <MoneyDisplay amountCents={BigInt(data.financeSummary.totalOverdueCents)} />
          </CardContent>
        </Card>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Seus Projetos ({data.projects.length})</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-border p-0">
            {data.projects.length === 0 ? (
              <p className="p-6 text-center text-xs text-ink-muted">
                Nenhum projeto ativo vinculado ao seu cadastro.
              </p>
            ) : (
              data.projects.map((project) => {
                const statusMeta = PROJECT_STATUS_META[project.status];
                const pct =
                  project.taskSummary.total > 0
                    ? Math.round(
                        (project.taskSummary.done / project.taskSummary.total) * 100,
                      )
                    : 0;
                return (
                  <Link
                    key={project.id}
                    href={`/portal/projetos/${project.id}`}
                    className="block px-5 py-4 transition-colors hover:bg-surface-muted/40"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink">
                          {project.name}
                        </p>
                        <p className="mt-0.5 text-xs text-ink-muted">
                          {project.serviceName ?? "Projeto"}
                          {project.dueDate
                            ? ` · Prazo: ${new Date(project.dueDate).toLocaleDateString("pt-BR", { timeZone: "UTC" })}`
                            : ""}
                        </p>
                      </div>
                      <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                    </div>
                    <div className="mt-3 flex items-center gap-3">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-muted">
                        <div
                          className="h-full bg-primary transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="font-mono text-[11px] text-ink-muted">
                        {project.taskSummary.done}/{project.taskSummary.total} ({pct}%)
                      </span>
                    </div>
                  </Link>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Contratos & Parcelas</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {data.contracts.length === 0 ? (
              <p className="py-4 text-center text-xs text-ink-muted">
                Nenhum contrato financeiro registrado.
              </p>
            ) : (
              data.contracts.map((contract) => (
                <div
                  key={contract.id}
                  className="rounded-[var(--radius-brand)] border border-border p-3"
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-ink">{contract.title}</p>
                    <span className="text-xs font-semibold text-ink">
                      <MoneyDisplay amountCents={BigInt(contract.totalCents)} />
                    </span>
                  </div>
                  <div className="divide-y divide-border text-xs">
                    {contract.installments.map((inst) => {
                      const meta = INSTALLMENT_LABELS[inst.status] ?? {
                        label: inst.status,
                        tone: "neutral" as const,
                      };
                      return (
                        <div
                          key={inst.id}
                          className="flex items-center justify-between gap-2 py-2"
                        >
                          <span className="text-ink-muted">
                            Parcela #{inst.installmentNumber} · Venc.{" "}
                            {new Date(inst.dueDate).toLocaleDateString("pt-BR", {
                              timeZone: "UTC",
                            })}
                          </span>
                          <div className="flex items-center gap-2">
                            <Badge tone={meta.tone}>
                              {inst.status === "PAID" ? (
                                <CheckCircle2 className="mr-1 h-3 w-3" />
                              ) : null}
                              {meta.label}
                            </Badge>
                            <span className="font-mono font-medium text-ink">
                              <MoneyDisplay amountCents={BigInt(inst.amountCents)} />
                            </span>
                          </div>
                        </div>
                      );
                    })}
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
