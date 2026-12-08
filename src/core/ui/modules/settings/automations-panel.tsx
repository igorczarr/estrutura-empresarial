"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Play, Trash2 } from "lucide-react";
import { Badge } from "@/core/ui/primitives/badge";
import { Button } from "@/core/ui/primitives/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/primitives/card";
import { NewAutomationForm } from "./new-automation-form";

export interface AutomationRuleDto {
  id: string;
  name: string;
  eventKey: string;
  isActive: boolean;
  configJson: Record<string, unknown>;
}

export interface AutomationExecutionDto {
  id: string;
  jobName: string;
  status: string;
  executedAt: string;
  errorMessage: string | null;
  rule: { name: string; eventKey: string } | null;
}

interface AutomationsPanelProps {
  rules: AutomationRuleDto[];
  executions: AutomationExecutionDto[];
  templates: Array<{ id: string; name: string }>;
  quota: { used: number; limit: number };
  onFeedback: (msg: string) => void;
}

export function AutomationsPanel({
  rules,
  executions,
  templates,
  quota,
  onFeedback,
}: AutomationsPanelProps) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);

  async function toggleActive(rule: AutomationRuleDto) {
    setBusyId(rule.id);
    try {
      const res = await fetch(`/api/automations/${rule.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !rule.isActive }),
      });
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        onFeedback(json.error?.message ?? "Erro ao atualizar regra.");
        return;
      }
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function removeRule(id: string) {
    setBusyId(id);
    try {
      await fetch(`/api/automations/${id}`, { method: "DELETE" });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function runOverdueNow() {
    setBusyId("overdue");
    try {
      const res = await fetch("/api/automations/run-overdue-check", {
        method: "POST",
      });
      const json = (await res.json()) as {
        alertsTriggered?: number;
        checkedRules?: number;
      };
      onFeedback(
        `Verificacao concluida: ${json.checkedRules ?? 0} regra(s), ${json.alertsTriggered ?? 0} alerta(s) disparado(s).`,
      );
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Badge tone={quota.used >= quota.limit ? "warning" : "neutral"}>
          Regras ativas: {quota.used} / {quota.limit}
        </Badge>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled={busyId === "overdue"}
          onClick={runOverdueNow}
        >
          <Play className="h-3.5 w-3.5" />
          Verificar atrasos agora
        </Button>
      </div>

      <NewAutomationForm
        templates={templates}
        onFeedback={onFeedback}
        onCreated={() => router.refresh()}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Regras Configuradas ({rules.length})</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-border p-0">
            {rules.length === 0 ? (
              <p className="p-5 text-xs text-ink-muted">Nenhuma regra configurada.</p>
            ) : (
              rules.map((rule) => (
                <div
                  key={rule.id}
                  className="flex items-center justify-between gap-2 px-5 py-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-ink">{rule.name}</p>
                    <p className="font-mono text-[11px] text-ink-muted">
                      {rule.eventKey}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      disabled={busyId === rule.id}
                      onClick={() => toggleActive(rule)}
                    >
                      {rule.isActive ? "Ativa" : "Pausada"}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={busyId === rule.id}
                      onClick={() => removeRule(rule.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-danger" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Historico de Execucoes ({executions.length})</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-border p-0">
            {executions.length === 0 ? (
              <p className="p-5 text-xs text-ink-muted">Nenhuma execucao registrada.</p>
            ) : (
              executions.slice(0, 15).map((exec) => (
                <div
                  key={exec.id}
                  className="flex items-center justify-between gap-2 px-5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-medium text-ink">
                      {exec.rule?.name ?? exec.jobName}
                    </p>
                    <p className="text-[11px] text-ink-muted">
                      {new Date(exec.executedAt).toLocaleString("pt-BR")}
                    </p>
                  </div>
                  <Badge
                    tone={
                      exec.status === "SUCCEEDED"
                        ? "positive"
                        : exec.status === "FAILED"
                          ? "danger"
                          : "neutral"
                    }
                  >
                    {exec.status}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
