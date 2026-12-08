"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, RotateCcw } from "lucide-react";
import { PROJECT_STATUS_META } from "@/core/ui/modules/operations/projects-panel";
import { Badge } from "@/core/ui/primitives/badge";
import { Button } from "@/core/ui/primitives/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/primitives/card";
import { Modal } from "@/core/ui/primitives/modal";
import { Textarea } from "@/core/ui/primitives/textarea";
import { PortalProjectCollab } from "./portal-project-collab";
import type { PortalProjectDetailDto } from "./portal-types";

const TASK_STATUS_LABEL: Record<string, string> = {
  TODO: "A fazer",
  IN_PROGRESS: "Em andamento",
  BLOCKED: "Aguardando",
  IN_REVIEW: "Em revisao",
  DONE: "Concluida",
};

export function PortalProjectView({
  project,
}: {
  project: PortalProjectDetailDto;
}) {
  const router = useRouter();
  const [revisionOpen, setRevisionOpen] = useState(false);
  const [revisionNote, setRevisionNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const statusMeta = PROJECT_STATUS_META[project.status];
  const doneCount = project.tasks.filter((t) => t.status === "DONE").length;
  const pct =
    project.tasks.length > 0
      ? Math.round((doneCount / project.tasks.length) * 100)
      : 0;

  async function submitApproval(decision: "APPROVE" | "REQUEST_REVISION", note?: string) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/portal/projects/${project.id}/approval`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, note }),
      });
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        setError(json.error?.message ?? "Erro ao registrar decisao.");
        return;
      }
      setRevisionOpen(false);
      setRevisionNote("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
        <div>
          <Link
            href="/portal"
            className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar ao Portal
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-ink">
              {project.name}
            </h1>
            <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
          </div>
          <p className="mt-1 text-xs text-ink-muted">
            {project.serviceName ? `Servico: ${project.serviceName} · ` : ""}
            {project.ownerName ? `Responsavel: ${project.ownerName}` : ""}
            {project.dueDate
              ? ` · Prazo: ${new Date(project.dueDate).toLocaleDateString("pt-BR", { timeZone: "UTC" })}`
              : ""}
          </p>
        </div>

        {project.status === "AWAITING_APPROVAL" ? (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={busy}
              onClick={() => setRevisionOpen(true)}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Solicitar revisao
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={busy}
              onClick={() => submitApproval("APPROVE")}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Aprovar entrega
            </Button>
          </div>
        ) : null}
      </div>

      {error ? (
        <p className="rounded-[var(--radius-brand)] border border-danger/25 bg-danger/10 px-3 py-2 text-xs text-danger">
          {error}
        </p>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Progresso das Entregas ({pct}%)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="h-2 overflow-hidden rounded-full bg-surface-muted">
            <div className="h-full bg-primary transition-all" style={{ width: `${pct}%` }} />
          </div>
          <div className="divide-y divide-border text-xs">
            {project.tasks.length === 0 ? (
              <p className="py-3 text-ink-muted">Nenhuma etapa cadastrada ainda.</p>
            ) : (
              project.tasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-center justify-between gap-2 py-2.5"
                >
                  <span className="font-medium text-ink">{task.title}</span>
                  <div className="flex items-center gap-2">
                    {task.dueDate ? (
                      <span className="font-mono text-[11px] text-ink-muted">
                        {new Date(task.dueDate).toLocaleDateString("pt-BR", {
                          timeZone: "UTC",
                        })}
                      </span>
                    ) : null}
                    <Badge tone={task.status === "DONE" ? "positive" : "neutral"}>
                      {TASK_STATUS_LABEL[task.status] ?? task.status}
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      <PortalProjectCollab
        projectId={project.id}
        comments={project.comments}
        fileAssets={project.fileAssets}
        onError={setError}
      />

      <Modal
        open={revisionOpen}
        onClose={() => setRevisionOpen(false)}
        title="Solicitar revisao na entrega"
        description="Descreva os pontos que precisam de ajuste para a equipe retomar a execucao."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitApproval("REQUEST_REVISION", revisionNote);
          }}
          className="space-y-3"
        >
          <Textarea
            rows={4}
            placeholder="Descreva os ajustes desejados (minimo 5 caracteres)..."
            value={revisionNote}
            onChange={(e) => setRevisionNote(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setRevisionOpen(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={busy || revisionNote.trim().length < 5}>
              Enviar solicitacao
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
