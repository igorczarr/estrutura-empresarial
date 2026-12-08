"use client";

import { useState, type FormEvent } from "react";
import { Plus, Zap } from "lucide-react";
import { Button } from "@/core/ui/primitives/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/primitives/card";
import { Input } from "@/core/ui/primitives/input";
import { Select } from "@/core/ui/primitives/select";

export const AUTOMATION_EVENT_LABELS: Record<string, string> = {
  "lead.created": "Novo lead capturado (lead.created)",
  "opportunity.won": "Oportunidade ganha (opportunity.won)",
  "project.completed": "Projeto concluido (project.completed)",
  "installment.overdue": "Parcela vencida (installment.overdue)",
};

interface NewAutomationFormProps {
  templates: Array<{ id: string; name: string }>;
  onCreated: () => void;
  onFeedback: (msg: string) => void;
}

export function NewAutomationForm({
  templates,
  onCreated,
  onFeedback,
}: NewAutomationFormProps) {
  const [name, setName] = useState("");
  const [eventKey, setEventKey] = useState("opportunity.won");
  const [emailsText, setEmailsText] = useState("");
  const [templateId, setTemplateId] = useState("");
  const [autoCreateProject, setAutoCreateProject] = useState(true);
  const [notifyClient, setNotifyClient] = useState(false);
  const [minDaysOverdue, setMinDaysOverdue] = useState(1);
  const [saving, setSaving] = useState(false);

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      const recipientEmails = emailsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await fetch("/api/automations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          eventKey,
          isActive: true,
          config: {
            recipientEmails,
            templateId:
              eventKey === "opportunity.won"
                ? templateId || undefined
                : undefined,
            autoCreateProject:
              eventKey === "opportunity.won" ? autoCreateProject : false,
            notifyClient:
              eventKey === "project.completed" ? notifyClient : false,
            minDaysOverdue:
              eventKey === "installment.overdue" ? minDaysOverdue : 1,
          },
        }),
      });
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        onFeedback(json.error?.message ?? "Erro ao criar regra.");
        return;
      }
      setName("");
      setEmailsText("");
      onFeedback("Regra de automacao criada com sucesso.");
      onCreated();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Zap className="h-4 w-4" />
          Nova Regra Deterministica
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-3">
          <Input
            placeholder="Nome da regra (ex: Kickoff automatico)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <Select value={eventKey} onChange={(e) => setEventKey(e.target.value)}>
            {Object.entries(AUTOMATION_EVENT_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </Select>
          <Input
            placeholder="E-mails destinatarios (separados por virgula)"
            value={emailsText}
            onChange={(e) => setEmailsText(e.target.value)}
          />

          {eventKey === "opportunity.won" ? (
            <>
              <Select
                value={templateId}
                onChange={(e) => setTemplateId(e.target.value)}
              >
                <option value="">Template para criar projeto (opcional)</option>
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </Select>
              <label className="flex items-center gap-2 text-xs text-ink sm:col-span-2">
                <input
                  type="checkbox"
                  checked={autoCreateProject}
                  onChange={(e) => setAutoCreateProject(e.target.checked)}
                />
                Criar projeto automaticamente ao ganhar oportunidade
              </label>
            </>
          ) : null}

          {eventKey === "project.completed" ? (
            <label className="flex items-center gap-2 text-xs text-ink sm:col-span-3">
              <input
                type="checkbox"
                checked={notifyClient}
                onChange={(e) => setNotifyClient(e.target.checked)}
              />
              Incluir e-mail do cliente na notificacao de conclusao
            </label>
          ) : null}

          {eventKey === "installment.overdue" ? (
            <div className="flex items-center gap-2 text-xs text-ink sm:col-span-3">
              <span>Disparar apos</span>
              <Input
                type="number"
                min={0}
                max={90}
                className="w-20"
                value={minDaysOverdue}
                onChange={(e) => setMinDaysOverdue(Number(e.target.value) || 0)}
              />
              <span>dia(s) de atraso (cron diario Trigger.dev 08h BRT)</span>
            </div>
          ) : null}

          <div className="flex justify-end sm:col-span-3">
            <Button type="submit" size="sm" disabled={saving}>
              <Plus className="h-4 w-4" />
              Adicionar regra
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
