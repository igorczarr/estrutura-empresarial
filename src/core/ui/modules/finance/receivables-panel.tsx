"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/core/ui/primitives/badge";
import { Button } from "@/core/ui/primitives/button";
import { Card, CardContent } from "@/core/ui/primitives/card";
import { Input } from "@/core/ui/primitives/input";
import { Modal } from "@/core/ui/primitives/modal";
import { MoneyDisplay } from "@/core/ui/primitives/money-display";
import { Select } from "@/core/ui/primitives/select";
import type { InstallmentDto, InstallmentStatusDto } from "./finance-types";

const STATUS_BADGE: Record<
  InstallmentStatusDto,
  { label: string; tone: "neutral" | "accent" | "positive" | "warning" | "danger" }
> = {
  SCHEDULED: { label: "Prevista", tone: "neutral" },
  BILLED: { label: "Faturada", tone: "accent" },
  PARTIAL: { label: "Parcial", tone: "warning" },
  PAID: { label: "Paga", tone: "positive" },
  OVERDUE: { label: "Atrasada", tone: "danger" },
  CANCELED: { label: "Cancelada", tone: "neutral" },
};

interface ReceivablesPanelProps {
  installments: InstallmentDto[];
  canWrite: boolean;
}

export function ReceivablesPanel({
  installments,
  canWrite,
}: ReceivablesPanelProps) {
  const router = useRouter();
  const [filter, setFilter] = useState<string>("OPEN");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [payModalInst, setPayModalInst] = useState<InstallmentDto | null>(null);
  const [payAmountBrl, setPayAmountBrl] = useState("");
  const [payDate, setPayDate] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [payNotes, setPayNotes] = useState("");

  const visible = installments.filter((inst) => {
    if (filter === "OPEN") {
      return (
        inst.effectiveStatus !== "PAID" && inst.effectiveStatus !== "CANCELED"
      );
    }
    if (filter === "OVERDUE") return inst.effectiveStatus === "OVERDUE";
    if (filter === "PAID") return inst.effectiveStatus === "PAID";
    return true;
  });

  async function runAction(
    id: string,
    payload: Record<string, unknown>,
  ): Promise<boolean> {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`/api/finance/installments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        setError(json.error?.message ?? "Erro ao atualizar parcela.");
        return false;
      }
      router.refresh();
      return true;
    } finally {
      setBusyId(null);
    }
  }

  function openPayModal(inst: InstallmentDto) {
    const remaining = BigInt(inst.amountCents) - BigInt(inst.paidCents);
    setPayModalInst(inst);
    setPayAmountBrl((Number(remaining) / 100).toFixed(2).replace(".", ","));
    setPayDate(new Date().toISOString().slice(0, 10));
    setPayNotes("");
  }

  async function submitPayModal(event: FormEvent) {
    event.preventDefault();
    if (!payModalInst) return;
    const ok = await runAction(payModalInst.id, {
      action: "pay",
      amountBrl: payAmountBrl,
      occurredAt: payDate || undefined,
      notes: payNotes.trim() || undefined,
      idempotencyKey: `ui-pay:${payModalInst.id}:${Date.now()}`,
    });
    if (ok) {
      setPayModalInst(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Select
          className="w-56"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="OPEN">Em aberto</option>
          <option value="OVERDUE">Atrasadas</option>
          <option value="PAID">Pagas</option>
          <option value="ALL">Todas ({installments.length})</option>
        </Select>
      </div>

      {error ? (
        <p className="rounded-[var(--radius-brand)] border border-danger/25 bg-danger/10 px-3 py-2 text-xs text-danger">
          {error}
        </p>
      ) : null}

      <Card>
        <CardContent className="divide-y divide-border p-0">
          {visible.length === 0 ? (
            <p className="p-6 text-center text-xs text-ink-muted">
              Nenhuma parcela encontrada para este filtro.
            </p>
          ) : (
            visible.map((inst) => {
              const meta = STATUS_BADGE[inst.effectiveStatus];
              const remaining =
                BigInt(inst.amountCents) - BigInt(inst.paidCents);
              const isFinalized =
                inst.effectiveStatus === "PAID" ||
                inst.effectiveStatus === "CANCELED";

              return (
                <div
                  key={inst.id}
                  className="flex flex-col justify-between gap-3 px-5 py-3.5 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-ink">
                        {inst.contract.client.name} · {inst.contract.title} (#
                        {inst.installmentNumber})
                      </p>
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                    </div>
                    <p className="text-xs text-ink-muted">
                      Vencimento:{" "}
                      {new Date(inst.dueDate).toLocaleDateString("pt-BR", {
                        timeZone: "UTC",
                      })}
                      {" · "}Valor:{" "}
                      <MoneyDisplay amountCents={BigInt(inst.amountCents)} />
                      {BigInt(inst.paidCents) > 0n ? (
                        <>
                          {" · "}Pago:{" "}
                          <MoneyDisplay amountCents={BigInt(inst.paidCents)} />
                        </>
                      ) : null}
                      {!isFinalized && remaining > 0n ? (
                        <>
                          {" · "}Em aberto:{" "}
                          <MoneyDisplay amountCents={remaining} />
                        </>
                      ) : null}
                    </p>
                  </div>

                  {canWrite && !isFinalized ? (
                    <div className="flex flex-wrap items-center gap-2">
                      {inst.status === "SCHEDULED" ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          disabled={busyId === inst.id}
                          onClick={() => runAction(inst.id, { action: "bill" })}
                        >
                          Faturar
                        </Button>
                      ) : null}
                      <Button
                        type="button"
                        size="sm"
                        disabled={busyId === inst.id}
                        onClick={() => openPayModal(inst)}
                      >
                        Registrar pagamento
                      </Button>
                      {BigInt(inst.paidCents) === 0n ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={busyId === inst.id}
                          onClick={() =>
                            runAction(inst.id, { action: "cancel" })
                          }
                        >
                          Cancelar
                        </Button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              );
            })
          )}
        </CardContent>
      </Card>

      <Modal
        open={Boolean(payModalInst)}
        onClose={() => setPayModalInst(null)}
        title="Registrar pagamento de parcela"
        description={
          payModalInst
            ? `${payModalInst.contract.client.name} · ${payModalInst.contract.title} (#${payModalInst.installmentNumber})`
            : undefined
        }
      >
        <form onSubmit={submitPayModal} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-ink-muted">
              Valor recebido em R$ (total ou parcial)
            </label>
            <Input
              value={payAmountBrl}
              onChange={(e) => setPayAmountBrl(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-ink-muted">
              Data do recebimento
            </label>
            <Input
              type="date"
              value={payDate}
              onChange={(e) => setPayDate(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-ink-muted">
              Observacao (opcional)
            </label>
            <Input
              placeholder="Ex: PIX recebido"
              value={payNotes}
              onChange={(e) => setPayNotes(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setPayModalInst(null)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={Boolean(busyId)}>
              Confirmar baixa
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
