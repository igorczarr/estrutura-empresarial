"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/core/ui/primitives/button";
import { Card, CardContent } from "@/core/ui/primitives/card";
import { Input } from "@/core/ui/primitives/input";
import { Select } from "@/core/ui/primitives/select";
import type {
  ProjectClientOptionDto,
  ProjectTemplateDto,
} from "./operations-types";
import type { ServiceDto } from "./services-panel";
import type { MemberOptionDto } from "./tasks-panel";

interface NewProjectFormProps {
  clients: ProjectClientOptionDto[];
  services: ServiceDto[];
  templates: ProjectTemplateDto[];
  members: MemberOptionDto[];
  prefill?: {
    clientId?: string;
    title?: string;
  };
  onCancel: () => void;
  onCreated: (projectId?: string) => void;
  onError: (msg: string) => void;
}

export function NewProjectForm({
  clients,
  services,
  templates,
  members,
  prefill,
  onCancel,
  onCreated,
  onError,
}: NewProjectFormProps) {
  const [name, setName] = useState(prefill?.title ?? "");
  const [clientId, setClientId] = useState(
    prefill?.clientId ?? clients[0]?.id ?? "",
  );
  const [serviceId, setServiceId] = useState("");
  const [templateId, setTemplateId] = useState("");
  const [ownerId, setOwnerId] = useState("");
  const [startDate, setStartDate] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [dueDate, setDueDate] = useState("");
  const [saving, setSaving] = useState(false);

  function handleTemplateChange(nextTemplateId: string) {
    setTemplateId(nextTemplateId);
    const tpl = templates.find((t) => t.id === nextTemplateId);
    if (tpl && tpl.serviceId && !serviceId) {
      setServiceId(tpl.serviceId);
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          clientId,
          serviceId: serviceId || undefined,
          templateId: templateId || undefined,
          ownerId: ownerId || undefined,
          startDate: startDate || undefined,
          dueDate: dueDate || undefined,
        }),
      });
      const json = (await res.json()) as {
        project?: { id: string };
        error?: { message?: string };
      };
      if (!res.ok) {
        onError(json.error?.message ?? "Erro ao criar projeto.");
        return;
      }
      onCreated(json.project?.id);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="border-accent/30">
      <CardContent className="pt-4">
        <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-3">
          <Input
            className="sm:col-span-2"
            placeholder="Nome do projeto (ex: Implantacao Funil Q1)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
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
            value={templateId}
            onChange={(e) => handleTemplateChange(e.target.value)}
          >
            <option value="">Sem template (projeto em branco)</option>
            {templates.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.tasks.length} tarefas)
              </option>
            ))}
          </Select>
          <Select
            value={serviceId}
            onChange={(e) => setServiceId(e.target.value)}
          >
            <option value="">Servico vinculado (opcional)</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
          <Select value={ownerId} onChange={(e) => setOwnerId(e.target.value)}>
            <option value="">Responsavel (padrao: voce)</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </Select>
          <Input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
          <Input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={onCancel}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving || clients.length === 0}>
              {saving ? "Criando..." : "Criar projeto"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
