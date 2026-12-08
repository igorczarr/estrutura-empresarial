"use client";

import { useMemo, useState, type FormEvent } from "react";
import { splitInstallments } from "@/core/modules/finance/money";
import { Badge } from "@/core/ui/primitives/badge";
import { Button } from "@/core/ui/primitives/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/primitives/card";
import { Input } from "@/core/ui/primitives/input";
import { MoneyDisplay } from "@/core/ui/primitives/money-display";
import { Select } from "@/core/ui/primitives/select";
import type {
  CategoryOptionDto,
  ClientOptionDto,
  ProjectOptionDto,
  ServiceOptionDto,
} from "./finance-types";

interface NewContractFormProps {
  clients: ClientOptionDto[];
  projects: ProjectOptionDto[];
  services: ServiceOptionDto[];
  incomeCategories: CategoryOptionDto[];
  hasFinanceFull: boolean;
  prefill?: {
    clientId?: string;
    totalBrl?: string;
    title?: string;
  };
  onCancel: () => void;
  onCreated: () => void;
  onError: (message: string) => void;
}

function safePreviewParts(
  totalBrl: string,
  count: number,
  billingMode: "split_total" | "monthly_recurring",
): bigint[] {
  try {
    const cleaned = totalBrl
      .trim()
      .replace(/^R\$\s*/i, "")
      .replace(/\./g, "")
      .replace(",", ".");
    const num = Number(cleaned);
    if (!Number.isFinite(num) || num <= 0) return [];
    const amountCents = BigInt(Math.round(num * 100));
    const safeCount = Math.max(1, Math.min(60, count));
    return billingMode === "monthly_recurring"
      ? Array.from({ length: safeCount }, () => amountCents)
      : splitInstallments(amountCents, safeCount);
  } catch {
    return [];
  }
}

export function NewContractForm({
  clients,
  projects,
  services,
  incomeCategories,
  hasFinanceFull,
  prefill,
  onCancel,
  onCreated,
  onError,
}: NewContractFormProps) {
  const [clientId, setClientId] = useState(
    prefill?.clientId ?? clients[0]?.id ?? "",
  );
  const [projectId, setProjectId] = useState("");
  const [serviceId, setServiceId] = useState("");
  const [categoryId, setCategoryId] = useState(incomeCategories[0]?.id ?? "");
  const [title, setTitle] = useState(prefill?.title ?? "");
  const [totalBrl, setTotalBrl] = useState(prefill?.totalBrl ?? "");
  const [billingMode, setBillingMode] = useState<
    "split_total" | "monthly_recurring"
  >("split_total");
  const [installmentsCount, setInstallmentsCount] = useState(1);
  const [firstDueDate, setFirstDueDate] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [busy, setBusy] = useState(false);

  const previewParts = useMemo(
    () => safePreviewParts(totalBrl, installmentsCount, billingMode),
    [totalBrl, installmentsCount, billingMode],
  );

  function handleSelectService(nextServiceId: string) {
    setServiceId(nextServiceId);
    const svc = services.find((s) => s.id === nextServiceId);
    if (svc) {
      if (!title) setTitle(svc.name);
      if (!totalBrl) {
        setTotalBrl(
          (Number(svc.defaultPriceCents) / 100).toFixed(2).replace(".", ","),
        );
      }
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/finance/contracts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId,
          projectId: projectId || undefined,
          serviceId: serviceId || undefined,
          categoryId: categoryId || undefined,
          title,
          totalBrl,
          billingMode,
          installmentsCount,
          firstDueDate,
        }),
      });
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        onError(json.error?.message ?? "Erro ao criar contrato.");
        return;
      }
      onCreated();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="border-accent/30">
      <CardHeader>
        <CardTitle>Gerar contrato e parcelas</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-3">
          <Select
            value={clientId}
            onChange={(e) => setClientId(e.target.value)}
            required
          >
            <option value="">Selecione o cliente...</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
          <Select
            value={serviceId}
            onChange={(e) => handleSelectService(e.target.value)}
          >
            <option value="">Servico vinculado (opcional)</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
          <Select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
          >
            <option value="">Categoria financeira (opcional)</option>
            {incomeCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>

          {hasFinanceFull ? (
            <>
              <Select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
              >
                <option value="">Projeto vinculado (opcional)</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
              <Select
                value={billingMode}
                onChange={(e) =>
                  setBillingMode(
                    e.target.value as "split_total" | "monthly_recurring",
                  )
                }
              >
                <option value="split_total">Parcelar valor total</option>
                <option value="monthly_recurring">Mensalidade fixa x N meses</option>
              </Select>
            </>
          ) : null}

          <Input
            placeholder="Titulo do contrato"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
          <Input
            placeholder={
              billingMode === "monthly_recurring"
                ? "Valor mensal R$ (ex: 2500,00)"
                : "Valor total R$ (ex: 3500,00)"
            }
            value={totalBrl}
            onChange={(e) => setTotalBrl(e.target.value)}
            required
          />
          <div className="grid grid-cols-2 gap-2">
            <Input
              type="number"
              min={1}
              max={60}
              value={installmentsCount}
              onChange={(e) =>
                setInstallmentsCount(Number(e.target.value) || 1)
              }
              placeholder="Parcelas"
            />
            <Input
              type="date"
              value={firstDueDate}
              onChange={(e) => setFirstDueDate(e.target.value)}
              required
            />
          </div>

          {previewParts.length > 0 ? (
            <div className="rounded-[var(--radius-brand)] border border-border bg-surface-muted/40 p-3 text-xs sm:col-span-3">
              <p className="mb-1.5 font-medium text-ink">
                Pre-visualizacao ({previewParts.length}x · Total{" "}
                <MoneyDisplay
                  amountCents={previewParts.reduce((a, b) => a + b, 0n)}
                />
                ):
              </p>
              <div className="flex flex-wrap gap-1.5">
                {previewParts.slice(0, 12).map((part, idx) => (
                  <Badge key={idx} tone="neutral">
                    #{idx + 1}{" "}
                    <MoneyDisplay amountCents={part} className="ml-1" />
                  </Badge>
                ))}
                {previewParts.length > 12 ? (
                  <Badge tone="neutral">
                    +{previewParts.length - 12} parcelas
                  </Badge>
                ) : null}
              </div>
            </div>
          ) : null}

          <div className="flex justify-end gap-2 sm:col-span-3">
            <Button type="button" variant="secondary" onClick={onCancel}>
              Cancelar
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "Gerando..." : "Criar contrato"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
