"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/core/ui/primitives/button";
import { Card, CardContent } from "@/core/ui/primitives/card";
import { Input } from "@/core/ui/primitives/input";
import { Select } from "@/core/ui/primitives/select";
import type { CrmClientDto, CrmLeadDto, CrmStageDto } from "./crm-types";

interface NewOpportunityFormProps {
  stages: CrmStageDto[];
  leads: CrmLeadDto[];
  clients: CrmClientDto[];
  onCancel: () => void;
  onCreated: () => void;
  onError: (message: string) => void;
}

export function NewOpportunityForm({
  stages,
  leads,
  clients,
  onCancel,
  onCreated,
  onError,
}: NewOpportunityFormProps) {
  const [title, setTitle] = useState("");
  const [estimatedBrl, setEstimatedBrl] = useState("");
  const [stageId, setStageId] = useState(stages[0]?.id ?? "");
  const [leadId, setLeadId] = useState("");
  const [clientId, setClientId] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/crm/opportunities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          stageId: stageId || undefined,
          leadId: leadId || undefined,
          clientId: clientId || undefined,
          estimatedBrl: estimatedBrl || "0",
        }),
      });
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        onError(json.error?.message ?? "Erro ao criar oportunidade.");
        return;
      }
      onCreated();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="border-accent/30">
      <CardContent className="pt-4">
        <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-5">
          <Input
            className="sm:col-span-2"
            placeholder="Titulo da oportunidade"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
          <Input
            placeholder="Valor R$ (ex: 3500,00)"
            value={estimatedBrl}
            onChange={(e) => setEstimatedBrl(e.target.value)}
          />
          <Select value={stageId} onChange={(e) => setStageId(e.target.value)}>
            {stages.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
          <Select value={clientId} onChange={(e) => setClientId(e.target.value)}>
            <option value="">Cliente (opcional)</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
          <Select
            className="sm:col-span-2"
            value={leadId}
            onChange={(e) => setLeadId(e.target.value)}
          >
            <option value="">Lead vinculado (opcional)</option>
            {leads.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
                {l.companyName ? ` · ${l.companyName}` : ""}
              </option>
            ))}
          </Select>
          <div className="flex justify-end gap-2 sm:col-span-3">
            <Button type="button" variant="secondary" onClick={onCancel}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              Criar oportunidade
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
