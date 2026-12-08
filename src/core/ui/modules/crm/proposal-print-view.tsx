"use client";

import Link from "next/link";
import { ArrowLeft, Printer } from "lucide-react";
import { Badge } from "@/core/ui/primitives/badge";
import { Button } from "@/core/ui/primitives/button";
import { MoneyDisplay } from "@/core/ui/primitives/money-display";

export interface ProposalPrintDto {
  id: string;
  code: string;
  title: string;
  totalCents: string;
  status: "DRAFT" | "SENT" | "ACCEPTED" | "REJECTED" | "EXPIRED";
  validUntil: string | null;
  notes: string | null;
  createdAt: string;
  sentAt: string | null;
  decidedAt: string | null;
  opportunity: {
    title: string;
    client: { name: string; document: string | null; email: string | null } | null;
    lead: { name: string; companyName: string | null; email: string | null } | null;
  };
}

interface ProposalPrintViewProps {
  proposal: ProposalPrintDto;
  brand: {
    commercialName: string;
    legalName: string;
    supportEmail: string;
    tagline: string;
  };
}

export function ProposalPrintView({ proposal, brand }: ProposalPrintViewProps) {
  const recipientName =
    proposal.opportunity.client?.name ??
    proposal.opportunity.lead?.companyName ??
    proposal.opportunity.lead?.name ??
    "Cliente";

  const recipientEmail =
    proposal.opportunity.client?.email ?? proposal.opportunity.lead?.email ?? null;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between gap-3 print:hidden">
        <Link
          href="/crm"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar ao CRM
        </Link>
        <Button type="button" size="sm" onClick={() => window.print()}>
          <Printer className="h-4 w-4" />
          Imprimir / Salvar PDF
        </Button>
      </div>

      <article className="space-y-8 rounded-[var(--radius-brand)] border border-border bg-surface p-8 print:border-0 print:p-0 print:shadow-none">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Proposta Comercial
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">
              {proposal.title}
            </h1>
            <p className="mt-1 font-mono text-xs text-ink-muted">
              Codigo: {proposal.code}
            </p>
          </div>
          <div className="text-right text-xs text-ink-muted">
            <p className="text-sm font-semibold text-ink">{brand.commercialName}</p>
            <p>{brand.legalName}</p>
            <p>{brand.tagline}</p>
            <p>{brand.supportEmail}</p>
          </div>
        </header>

        <section className="grid gap-4 rounded-[var(--radius-brand)] border border-border bg-surface-muted/40 p-4 text-xs sm:grid-cols-3">
          <div>
            <p className="text-ink-muted">Destinatario</p>
            <p className="mt-0.5 font-semibold text-ink">{recipientName}</p>
            {recipientEmail ? (
              <p className="text-ink-muted">{recipientEmail}</p>
            ) : null}
          </div>
          <div>
            <p className="text-ink-muted">Emissao & Validade</p>
            <p className="mt-0.5 font-medium text-ink">
              Emitida em {new Date(proposal.createdAt).toLocaleDateString("pt-BR")}
            </p>
            <p className="text-ink-muted">
              {proposal.validUntil
                ? `Valida ate ${new Date(proposal.validUntil).toLocaleDateString("pt-BR", { timeZone: "UTC" })}`
                : "Validade nao especificada"}
            </p>
          </div>
          <div>
            <p className="text-ink-muted">Status</p>
            <div className="mt-1">
              <Badge tone={proposal.status === "ACCEPTED" ? "positive" : "accent"}>
                {proposal.status}
              </Badge>
            </div>
          </div>
        </section>

        <section className="space-y-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Escopo & Condicoes
          </h2>
          <div className="rounded-[var(--radius-brand)] border border-border p-4 text-sm leading-relaxed text-ink">
            {proposal.notes ? (
              <p className="whitespace-pre-line">{proposal.notes}</p>
            ) : (
              <p className="text-ink-muted">
                Escopo vinculado a oportunidade &quot;{proposal.opportunity.title}&quot;.
              </p>
            )}
          </div>
        </section>

        <section className="flex items-center justify-between border-t border-border pt-6">
          <div>
            <p className="text-xs uppercase tracking-wider text-ink-muted">
              Investimento Total
            </p>
            <p className="text-xs text-ink-muted">
              Valores expressos em moeda corrente nacional (BRL)
            </p>
          </div>
          <p className="text-2xl font-semibold text-ink">
            <MoneyDisplay amountCents={BigInt(proposal.totalCents)} />
          </p>
        </section>
      </article>
    </div>
  );
}
