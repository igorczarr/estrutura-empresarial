"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileText, Plus, Printer } from "lucide-react";
import { Badge } from "@/core/ui/primitives/badge";
import { Button } from "@/core/ui/primitives/button";
import { Card, CardContent } from "@/core/ui/primitives/card";
import { Input } from "@/core/ui/primitives/input";
import { MoneyDisplay } from "@/core/ui/primitives/money-display";
import { Select } from "@/core/ui/primitives/select";
import { Textarea } from "@/core/ui/primitives/textarea";
import type { CrmOpportunityDto, CrmProposalDto } from "./crm-types";

const PROPOSAL_STATUS_META: Record<
  CrmProposalDto["status"],
  { label: string; tone: "neutral" | "accent" | "positive" | "danger" | "warning" }
> = {
  DRAFT: { label: "Rascunho", tone: "neutral" },
  SENT: { label: "Enviada", tone: "accent" },
  ACCEPTED: { label: "Aceita", tone: "positive" },
  REJECTED: { label: "Recusada", tone: "danger" },
  EXPIRED: { label: "Expirada", tone: "warning" },
};

interface ProposalsTabProps {
  proposals: CrmProposalDto[];
  opportunities: CrmOpportunityDto[];
  canWrite: boolean;
  onAcceptedPostSale: (payload: {
    title: string;
    createContractHref: string | null;
    createProjectHref: string | null;
  }) => void;
}

export function ProposalsTab({
  proposals,
  opportunities,
  canWrite,
  onAcceptedPostSale,
}: ProposalsTabProps) {
  const router = useRouter();
  const [showNew, setShowNew] = useState(false);
  const [opportunityId, setOpportunityId] = useState(opportunities[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [totalBrl, setTotalBrl] = useState("");
  const [validUntil, setValidUntil] = useState("");
  const [notes, setNotes] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function handleSelectOpportunity(nextOppId: string) {
    setOpportunityId(nextOppId);
    const opp = opportunities.find((o) => o.id === nextOppId);
    if (opp) {
      if (!title) setTitle(`Proposta - ${opp.title}`);
      if (!totalBrl && BigInt(opp.estimatedCents) > 0n) {
        setTotalBrl((Number(opp.estimatedCents) / 100).toFixed(2).replace(".", ","));
      }
    }
  }

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    setBusyId("new");
    setError(null);
    try {
      const res = await fetch("/api/crm/proposals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          opportunityId,
          title,
          totalBrl: totalBrl || undefined,
          validUntil: validUntil || undefined,
          notes: notes || undefined,
        }),
      });
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        setError(json.error?.message ?? "Erro ao criar proposta.");
        return;
      }
      setShowNew(false);
      setTitle("");
      setTotalBrl("");
      setNotes("");
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function changeStatus(
    proposal: CrmProposalDto,
    status: CrmProposalDto["status"],
  ) {
    setBusyId(proposal.id);
    setError(null);
    try {
      const res = await fetch(`/api/crm/proposals/${proposal.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const json = (await res.json()) as {
        createContractHref?: string | null;
        createProjectHref?: string | null;
        error?: { message?: string };
      };
      if (!res.ok) {
        setError(json.error?.message ?? "Erro ao atualizar proposta.");
        return;
      }
      if (status === "ACCEPTED") {
        onAcceptedPostSale({
          title: proposal.title,
          createContractHref: json.createContractHref ?? null,
          createProjectHref: json.createProjectHref ?? null,
        });
      }
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-ink-muted">
          Propostas aceitas movem automaticamente a oportunidade para Ganho e liberam Contrato e Projeto.
        </p>
        {canWrite ? (
          <Button
            type="button"
            size="sm"
            onClick={() => setShowNew((prev) => !prev)}
          >
            <Plus className="h-4 w-4" />
            Nova proposta
          </Button>
        ) : null}
      </div>

      {error ? (
        <p className="rounded-[var(--radius-brand)] border border-danger/25 bg-danger/10 px-3 py-2 text-xs text-danger">
          {error}
        </p>
      ) : null}

      {showNew ? (
        <Card className="border-accent/30">
          <CardContent className="pt-4">
            <form onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-3">
              <Select
                value={opportunityId}
                onChange={(e) => handleSelectOpportunity(e.target.value)}
                required
              >
                <option value="">Selecione a oportunidade...</option>
                {opportunities.map((opp) => (
                  <option key={opp.id} value={opp.id}>
                    {opp.title}
                  </option>
                ))}
              </Select>
              <Input
                placeholder="Titulo da proposta"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
              <div className="grid grid-cols-2 gap-2">
                <Input
                  placeholder="Valor R$ (ex: 5000,00)"
                  value={totalBrl}
                  onChange={(e) => setTotalBrl(e.target.value)}
                />
                <Input
                  type="date"
                  value={validUntil}
                  onChange={(e) => setValidUntil(e.target.value)}
                />
              </div>
              <Textarea
                className="sm:col-span-3"
                rows={3}
                placeholder="Escopo resumido, entregaveis e condicoes de pagamento..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
              <div className="flex justify-end gap-2 sm:col-span-3">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setShowNew(false)}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={busyId === "new" || !opportunityId}>
                  Gerar proposta
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardContent className="divide-y divide-border p-0">
          {proposals.length === 0 ? (
            <p className="p-6 text-center text-xs text-ink-muted">
              Nenhuma proposta comercial criada ainda.
            </p>
          ) : (
            proposals.map((prop) => {
              const meta = PROPOSAL_STATUS_META[prop.status];
              return (
                <div
                  key={prop.id}
                  className="flex flex-col justify-between gap-3 px-5 py-3.5 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-ink-muted">
                        {prop.code}
                      </span>
                      <p className="text-sm font-semibold text-ink">{prop.title}</p>
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                    </div>
                    <p className="text-xs text-ink-muted">
                      Oportunidade: {prop.opportunity.title} ·{" "}
                      <strong className="text-ink">
                        <MoneyDisplay amountCents={BigInt(prop.totalCents)} />
                      </strong>
                      {prop.validUntil
                        ? ` · Valida ate ${new Date(prop.validUntil).toLocaleDateString("pt-BR", { timeZone: "UTC" })}`
                        : ""}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button type="button" size="sm" variant="secondary" asChild>
                      <Link href={`/crm/propostas/${prop.id}`}>
                        <Printer className="h-3.5 w-3.5" />
                        Visualizar / Imprimir
                      </Link>
                    </Button>
                    {canWrite && prop.status === "DRAFT" ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        disabled={busyId === prop.id}
                        onClick={() => changeStatus(prop, "SENT")}
                      >
                        <FileText className="h-3.5 w-3.5" />
                        Marcar enviada
                      </Button>
                    ) : null}
                    {canWrite &&
                    (prop.status === "DRAFT" || prop.status === "SENT") ? (
                      <>
                        <Button
                          type="button"
                          size="sm"
                          disabled={busyId === prop.id}
                          onClick={() => changeStatus(prop, "ACCEPTED")}
                        >
                          Aceitar
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={busyId === prop.id}
                          onClick={() => changeStatus(prop, "REJECTED")}
                        >
                          Recusar
                        </Button>
                      </>
                    ) : null}
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
