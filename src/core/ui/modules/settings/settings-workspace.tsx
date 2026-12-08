"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/core/ui/primitives/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/primitives/card";
import { Input } from "@/core/ui/primitives/input";
import { Tabs } from "@/core/ui/primitives/tabs";
import {
  AutomationsPanel,
  type AutomationExecutionDto,
  type AutomationRuleDto,
} from "./automations-panel";
import {
  TaxonomyCards,
  type CategoryItemDto,
  type StageItemDto,
} from "./taxonomy-cards";

export type { CategoryItemDto, StageItemDto };

interface SettingsWorkspaceProps {
  initialTimezone: string;
  initialEmails: string[];
  stages: StageItemDto[];
  categories: CategoryItemDto[];
  canManageAutomations: boolean;
  automationsData?: {
    rules: AutomationRuleDto[];
    executions: AutomationExecutionDto[];
    templates: Array<{ id: string; name: string }>;
    quota: { used: number; limit: number };
  };
}

export function SettingsWorkspace({
  initialTimezone,
  initialEmails,
  stages,
  categories,
  canManageAutomations,
  automationsData,
}: SettingsWorkspaceProps) {
  const router = useRouter();
  const [tab, setTab] = useState<"general" | "automations">("general");
  const [timezone, setTimezone] = useState(initialTimezone);
  const [emailsText, setEmailsText] = useState(initialEmails.join(", "));
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function saveOrgSettings(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const leadNotificationEmails = emailsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ timezone, leadNotificationEmails }),
      });
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        setFeedback(json.error?.message ?? "Erro ao salvar configuracoes.");
        return;
      }
      setFeedback("Preferencias salvas com sucesso.");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  const tabItems = [
    { id: "general" as const, label: "Geral & Taxonomia" },
    ...(canManageAutomations && automationsData
      ? [
          {
            id: "automations" as const,
            label: "Automacoes",
            badge: automationsData.rules.length,
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-5">
        <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
          Parametrizacao Operacional · PostgreSQL
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">
          Configuracoes da Organizacao
        </h1>
      </div>

      {feedback ? (
        <p className="rounded-[var(--radius-brand)] border border-border bg-surface-muted px-3 py-2 text-xs text-ink">
          {feedback}
        </p>
      ) : null}

      {tabItems.length > 1 ? (
        <Tabs active={tab} onChange={setTab} items={tabItems} />
      ) : null}

      {tab === "general" ? (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Notificacoes & Fuso Horario</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={saveOrgSettings} className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink-muted">
                    Timezone
                  </label>
                  <Input
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    required
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-ink-muted">
                    E-mails de alerta de novos leads (separados por virgula)
                  </label>
                  <Input
                    value={emailsText}
                    onChange={(e) => setEmailsText(e.target.value)}
                    placeholder="comercial@empresa.com.br, socio@empresa.com.br"
                  />
                </div>
                <div className="flex justify-end sm:col-span-3">
                  <Button type="submit" disabled={busy}>
                    Salvar preferencias
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <TaxonomyCards
            stages={stages}
            categories={categories}
            onFeedback={(msg) => setFeedback(msg)}
          />
        </div>
      ) : null}

      {tab === "automations" && canManageAutomations && automationsData ? (
        <AutomationsPanel
          rules={automationsData.rules}
          executions={automationsData.executions}
          templates={automationsData.templates}
          quota={automationsData.quota}
          onFeedback={(msg) => setFeedback(msg)}
        />
      ) : null}
    </div>
  );
}
