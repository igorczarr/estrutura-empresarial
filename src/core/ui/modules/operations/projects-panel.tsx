"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, FolderPlus } from "lucide-react";
import { Badge } from "@/core/ui/primitives/badge";
import { Button } from "@/core/ui/primitives/button";
import { Card, CardContent } from "@/core/ui/primitives/card";
import { MoneyDisplay } from "@/core/ui/primitives/money-display";
import { Select } from "@/core/ui/primitives/select";
import { NewProjectForm } from "./new-project-form";
import type {
  ProjectClientOptionDto,
  ProjectListItemDto,
  ProjectStatusDto,
  ProjectTemplateDto,
} from "./operations-types";
import type { ServiceDto } from "./services-panel";
import type { MemberOptionDto } from "./tasks-panel";

export const PROJECT_STATUS_META: Record<
  ProjectStatusDto,
  { label: string; tone: "neutral" | "accent" | "warning" | "positive" | "danger" }
> = {
  PLANNED: { label: "Planejado", tone: "neutral" },
  IN_PROGRESS: { label: "Em execucao", tone: "accent" },
  AWAITING_APPROVAL: { label: "Aguardando aprovacao", tone: "warning" },
  COMPLETED: { label: "Concluido", tone: "positive" },
  PAUSED: { label: "Pausado", tone: "warning" },
  CANCELED: { label: "Cancelado", tone: "danger" },
};

interface ProjectsPanelProps {
  projects: ProjectListItemDto[];
  clients: ProjectClientOptionDto[];
  services: ServiceDto[];
  templates: ProjectTemplateDto[];
  members: MemberOptionDto[];
  canWrite: boolean;
  prefill?: {
    openProjectForm?: boolean;
    clientId?: string;
    title?: string;
  };
}

export function ProjectsPanel({
  projects,
  clients,
  services,
  templates,
  members,
  canWrite,
  prefill,
}: ProjectsPanelProps) {
  const router = useRouter();
  const [filter, setFilter] = useState<string>("ACTIVE");
  const [showNew, setShowNew] = useState(Boolean(prefill?.openProjectForm));
  const [error, setError] = useState<string | null>(null);

  const visible = projects.filter((p) => {
    if (filter === "ACTIVE") {
      return p.status !== "COMPLETED" && p.status !== "CANCELED";
    }
    if (filter === "ALL") return true;
    return p.status === filter;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Select
          className="w-56"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="ACTIVE">Projetos ativos</option>
          <option value="COMPLETED">Concluidos</option>
          <option value="ALL">Todos ({projects.length})</option>
        </Select>
        {canWrite ? (
          <Button
            type="button"
            size="sm"
            onClick={() => setShowNew((prev) => !prev)}
          >
            <FolderPlus className="h-4 w-4" />
            Novo projeto
          </Button>
        ) : null}
      </div>

      {error ? (
        <p className="rounded-[var(--radius-brand)] border border-danger/25 bg-danger/10 px-3 py-2 text-xs text-danger">
          {error}
        </p>
      ) : null}

      {showNew ? (
        <NewProjectForm
          clients={clients}
          services={services}
          templates={templates}
          members={members}
          prefill={prefill}
          onCancel={() => setShowNew(false)}
          onError={(msg) => setError(msg)}
          onCreated={(projectId) => {
            setShowNew(false);
            if (projectId) {
              router.push(`/operacao/projetos/${projectId}`);
              return;
            }
            router.refresh();
          }}
        />
      ) : null}

      <div className="grid gap-3 md:grid-cols-2">
        {visible.length === 0 ? (
          <Card className="md:col-span-2">
            <CardContent className="p-6 text-center text-xs text-ink-muted">
              Nenhum projeto encontrado para este filtro.
            </CardContent>
          </Card>
        ) : (
          visible.map((project) => {
            const meta = PROJECT_STATUS_META[project.status];
            return (
              <Card key={project.id} className="transition-colors hover:border-ink/30">
                <CardContent className="space-y-3 pt-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        href={`/operacao/projetos/${project.id}`}
                        className="block truncate text-sm font-semibold text-ink hover:underline"
                      >
                        {project.name}
                      </Link>
                      <p className="text-xs text-ink-muted">
                        {project.client.name}
                        {project.service ? ` · ${project.service.name}` : ""}
                      </p>
                    </div>
                    <Badge tone={meta.tone}>{meta.label}</Badge>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5 text-xs text-ink-muted">
                    <span>
                      Tarefas:{" "}
                      <strong className="text-ink">
                        {project.taskSummary.done}/{project.taskSummary.total}
                      </strong>
                      {project.taskSummary.overdue > 0 ? (
                        <span className="ml-1.5 text-danger">
                          ({project.taskSummary.overdue} atrasadas)
                        </span>
                      ) : null}
                    </span>
                    <span>
                      Contratado:{" "}
                      <strong className="text-ink">
                        <MoneyDisplay
                          amountCents={BigInt(project.financialSummary.contractedCents)}
                        />
                      </strong>
                    </span>
                    <Link
                      href={`/operacao/projetos/${project.id}`}
                      className="inline-flex items-center gap-1 font-medium text-accent hover:underline"
                    >
                      Abrir
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
