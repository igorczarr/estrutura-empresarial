"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, MessageSquare } from "lucide-react";
import { Badge } from "@/core/ui/primitives/badge";
import { Button } from "@/core/ui/primitives/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/primitives/card";
import { MoneyDisplay } from "@/core/ui/primitives/money-display";
import { Select } from "@/core/ui/primitives/select";
import { Textarea } from "@/core/ui/primitives/textarea";
import type { ProjectDetailDto, ProjectStatusDto } from "./operations-types";
import { ProjectFilesCard } from "./project-files-card";
import { ProjectTasksCard } from "./project-tasks-card";
import { PROJECT_STATUS_META } from "./projects-panel";
import type { MemberOptionDto } from "./tasks-panel";

interface ProjectDetailViewProps {
  project: ProjectDetailDto;
  members: MemberOptionDto[];
  canWriteProject: boolean;
  canWriteTasks: boolean;
  canUploadFiles: boolean;
}

export function ProjectDetailView({
  project,
  members,
  canWriteProject,
  canWriteTasks,
  canUploadFiles,
}: ProjectDetailViewProps) {
  const router = useRouter();
  const [commentBody, setCommentBody] = useState("");
  const [commentVisible, setCommentVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function updateStatus(status: ProjectStatusDto) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/projects/${project.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) setError("Erro ao atualizar status do projeto.");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function addComment(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: project.id,
          body: commentBody,
          isClientVisible: commentVisible,
        }),
      });
      if (!res.ok) {
        setError("Erro ao registrar comentario.");
        return;
      }
      setCommentBody("");
      setCommentVisible(false);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  const statusMeta = PROJECT_STATUS_META[project.status];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
        <div>
          <Link
            href="/operacao"
            className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar para Operacao
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-ink">
              {project.name}
            </h1>
            <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
          </div>
          <p className="mt-1 text-xs text-ink-muted">
            Cliente: {project.client.name}
            {project.service ? ` · Servico: ${project.service.name}` : ""}
            {project.owner ? ` · Resp.: ${project.owner.name}` : ""}
          </p>
        </div>
        {canWriteProject ? (
          <Select
            className="w-52"
            disabled={busy}
            value={project.status}
            onChange={(e) => updateStatus(e.target.value as ProjectStatusDto)}
          >
            {Object.entries(PROJECT_STATUS_META).map(([key, item]) => (
              <option key={key} value={key}>
                {item.label}
              </option>
            ))}
          </Select>
        ) : null}
      </div>

      {error ? (
        <p className="rounded-[var(--radius-brand)] border border-danger/25 bg-danger/10 px-3 py-2 text-xs text-danger">
          {error}
        </p>
      ) : null}

      <section className="grid gap-3 sm:grid-cols-4">
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs text-ink-muted">Contratado</CardTitle>
          </CardHeader>
          <CardContent className="text-base font-semibold text-ink">
            <MoneyDisplay amountCents={BigInt(project.financialSummary.contractedCents)} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs text-ink-muted">Recebido</CardTitle>
          </CardHeader>
          <CardContent className="text-base font-semibold text-positive">
            <MoneyDisplay amountCents={BigInt(project.financialSummary.receivedCents)} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs text-ink-muted">Despesas</CardTitle>
          </CardHeader>
          <CardContent className="text-base font-semibold text-danger">
            <MoneyDisplay amountCents={BigInt(project.financialSummary.expensesCents)} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs text-ink-muted">Margem do Projeto</CardTitle>
          </CardHeader>
          <CardContent className="text-base font-semibold text-ink">
            <MoneyDisplay amountCents={BigInt(project.financialSummary.marginCents)} />
          </CardContent>
        </Card>
      </section>

      <ProjectTasksCard
        projectId={project.id}
        tasks={project.tasks}
        members={members}
        canWriteTasks={canWriteTasks}
        onError={(msg) => setError(msg)}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4" />
              Comentarios ({project.comments.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {canWriteTasks ? (
              <form onSubmit={addComment} className="space-y-2">
                <Textarea
                  rows={2}
                  placeholder="Atualizacao de entrega ou alinhamento..."
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  required
                />
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-1.5 text-xs text-ink-muted">
                    <input
                      type="checkbox"
                      checked={commentVisible}
                      onChange={(e) => setCommentVisible(e.target.checked)}
                    />
                    Visivel no Portal do Cliente
                  </label>
                  <Button type="submit" size="sm" disabled={busy}>
                    Comentar
                  </Button>
                </div>
              </form>
            ) : null}
            <div className="space-y-2.5">
              {project.comments.map((c) => (
                <div
                  key={c.id}
                  className="rounded-[var(--radius-brand)] border border-border bg-surface-muted/40 p-3 text-xs"
                >
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="font-semibold text-ink">{c.author.name}</span>
                    <div className="flex items-center gap-1.5">
                      {c.isClientVisible ? (
                        <Badge tone="accent">Portal</Badge>
                      ) : null}
                      <span className="text-[11px] text-ink-muted">
                        {new Date(c.createdAt).toLocaleDateString("pt-BR")}
                      </span>
                    </div>
                  </div>
                  <p className="whitespace-pre-line text-ink">{c.body}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <ProjectFilesCard
          projectId={project.id}
          files={project.fileAssets}
          canUpload={canUploadFiles}
        />
      </div>
    </div>
  );
}
