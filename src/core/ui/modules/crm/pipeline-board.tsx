"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Badge } from "@/core/ui/primitives/badge";
import { Button } from "@/core/ui/primitives/button";
import { MoneyDisplay } from "@/core/ui/primitives/money-display";
import { Select } from "@/core/ui/primitives/select";
import type {
  CrmClientDto,
  CrmLeadDto,
  CrmOpportunityDto,
  CrmStageDto,
} from "./crm-types";
import { NewOpportunityForm } from "./new-opportunity-form";
import { PipelineModals } from "./pipeline-modals";

interface PipelineBoardProps {
  stages: CrmStageDto[];
  opportunities: CrmOpportunityDto[];
  leads: CrmLeadDto[];
  clients: CrmClientDto[];
  canWrite: boolean;
  onWonPostSaleShortcut: (payload: {
    title: string;
    createContractHref: string | null;
    createProjectHref: string | null;
  }) => void;
}

export function PipelineBoard({
  stages,
  opportunities,
  leads,
  clients,
  canWrite,
  onWonPostSaleShortcut,
}: PipelineBoardProps) {
  const router = useRouter();
  const [showNew, setShowNew] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [valueModalOpp, setValueModalOpp] = useState<CrmOpportunityDto | null>(null);
  const [valueInput, setValueInput] = useState("");
  const [lossModal, setLossModal] = useState<{
    opp: CrmOpportunityDto;
    nextStageId: string;
  } | null>(null);
  const [lossReasonInput, setLossReasonInput] = useState("");

  async function patchStage(
    opp: CrmOpportunityDto,
    nextStageId: string,
    lossReason?: string,
  ) {
    setBusyId(opp.id);
    setError(null);
    try {
      const res = await fetch(`/api/crm/opportunities/${opp.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stageId: nextStageId, lossReason }),
      });
      const json = (await res.json()) as {
        createContractHref?: string | null;
        createProjectHref?: string | null;
        error?: { message?: string };
      };
      if (!res.ok) {
        setError(json.error?.message ?? "Erro ao mover oportunidade.");
        return;
      }
      if (json.createContractHref || json.createProjectHref) {
        onWonPostSaleShortcut({
          title: opp.title,
          createContractHref: json.createContractHref ?? null,
          createProjectHref: json.createProjectHref ?? null,
        });
      }
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  function handleStageSelect(opp: CrmOpportunityDto, nextStageId: string) {
    if (nextStageId === opp.stageId) return;
    const targetStage = stages.find((s) => s.id === nextStageId);
    if (targetStage?.isLost) {
      setLossReasonInput("");
      setLossModal({ opp, nextStageId });
      return;
    }
    void patchStage(opp, nextStageId);
  }

  function openValueModal(opp: CrmOpportunityDto) {
    setValueModalOpp(opp);
    setValueInput((Number(opp.estimatedCents) / 100).toFixed(2).replace(".", ","));
  }

  async function submitValueModal(event: FormEvent) {
    event.preventDefault();
    if (!valueModalOpp) return;
    setBusyId(valueModalOpp.id);
    setError(null);
    try {
      const res = await fetch(`/api/crm/opportunities/${valueModalOpp.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ estimatedBrl: valueInput }),
      });
      if (res.ok) {
        setValueModalOpp(null);
        router.refresh();
      } else {
        setError("Formato de valor invalido.");
      }
    } finally {
      setBusyId(null);
    }
  }

  async function submitLossModal(event: FormEvent) {
    event.preventDefault();
    if (!lossModal) return;
    const { opp, nextStageId } = lossModal;
    setLossModal(null);
    await patchStage(opp, nextStageId, lossReasonInput.trim() || undefined);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-ink-muted">
          Mova oportunidades pelo funil. Ao marcar como ganho, o lead e
          convertido automaticamente em cliente.
        </p>
        {canWrite ? (
          <Button type="button" size="sm" onClick={() => setShowNew((p) => !p)}>
            <Plus className="h-4 w-4" />
            Nova oportunidade
          </Button>
        ) : null}
      </div>

      {error ? (
        <p className="rounded-[var(--radius-brand)] border border-danger/25 bg-danger/10 px-3 py-2 text-xs text-danger">
          {error}
        </p>
      ) : null}

      {showNew ? (
        <NewOpportunityForm
          stages={stages}
          leads={leads}
          clients={clients}
          onCancel={() => setShowNew(false)}
          onError={(msg) => setError(msg)}
          onCreated={() => {
            setShowNew(false);
            router.refresh();
          }}
        />
      ) : null}

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {stages.map((stage) => {
          const items = opportunities.filter((o) => o.stageId === stage.id);
          const totalCents = items.reduce(
            (acc, o) => acc + BigInt(o.estimatedCents),
            0n,
          );
          const badgeTone = stage.isWon
            ? "positive"
            : stage.isLost
              ? "danger"
              : "neutral";

          return (
            <div
              key={stage.id}
              className="flex flex-col gap-2.5 rounded-[var(--radius-brand)] border border-border bg-surface-muted/50 p-3"
            >
              <div className="flex items-center justify-between gap-2 border-b border-border pb-2">
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-ink">
                    {stage.name}
                  </p>
                  <p className="text-[11px] text-ink-muted">
                    <MoneyDisplay amountCents={totalCents} />
                  </p>
                </div>
                <Badge tone={badgeTone} className="font-mono">
                  {items.length}
                </Badge>
              </div>

              <div className="space-y-2">
                {items.length === 0 ? (
                  <p className="py-4 text-center text-[11px] text-ink-muted">
                    Sem oportunidades
                  </p>
                ) : (
                  items.map((opp) => (
                    <div
                      key={opp.id}
                      className="space-y-2 rounded-[var(--radius-brand)] border border-border bg-surface p-3"
                    >
                      <p className="text-xs font-semibold leading-snug text-ink">
                        {opp.title}
                      </p>
                      <p className="text-[11px] text-ink-muted">
                        {opp.client?.name ??
                          opp.lead?.companyName ??
                          opp.lead?.name ??
                          "Sem vinculo"}
                      </p>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-ink">
                          <MoneyDisplay amountCents={BigInt(opp.estimatedCents)} />
                        </span>
                        {canWrite ? (
                          <button
                            type="button"
                            onClick={() => openValueModal(opp)}
                            className="text-[11px] font-medium text-accent hover:underline"
                          >
                            Editar valor
                          </button>
                        ) : null}
                      </div>
                      {canWrite ? (
                        <Select
                          className="h-8 text-xs"
                          disabled={busyId === opp.id}
                          value={opp.stageId}
                          onChange={(e) => handleStageSelect(opp, e.target.value)}
                        >
                          {stages.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name}
                            </option>
                          ))}
                        </Select>
                      ) : null}
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      <PipelineModals
        valueModalOpp={valueModalOpp}
        valueInput={valueInput}
        onValueInputChange={setValueInput}
        onCloseValueModal={() => setValueModalOpp(null)}
        onSubmitValue={submitValueModal}
        lossModalOpp={lossModal?.opp ?? null}
        lossReasonInput={lossReasonInput}
        onLossReasonChange={setLossReasonInput}
        onCloseLossModal={() => setLossModal(null)}
        onSubmitLoss={submitLossModal}
        busy={Boolean(busyId)}
      />
    </div>
  );
}
