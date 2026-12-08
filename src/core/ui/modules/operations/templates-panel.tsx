"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { Badge } from "@/core/ui/primitives/badge";
import { Button } from "@/core/ui/primitives/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/primitives/card";
import { Input } from "@/core/ui/primitives/input";
import { Select } from "@/core/ui/primitives/select";
import type { ProjectTemplateDto } from "./operations-types";
import type { ServiceDto } from "./services-panel";

interface DraftTaskRow {
  title: string;
  relativeDueDays: number;
}

interface TemplatesPanelProps {
  templates: ProjectTemplateDto[];
  services: ServiceDto[];
  canWrite: boolean;
}

export function TemplatesPanel({
  templates,
  services,
  canWrite,
}: TemplatesPanelProps) {
  const router = useRouter();
  const [showNew, setShowNew] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [serviceId, setServiceId] = useState("");
  const [tasks, setTasks] = useState<DraftTaskRow[]>([
    { title: "Kickoff e alinhamento inicial", relativeDueDays: 2 },
  ]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function addTaskRow() {
    setTasks((prev) => [...prev, { title: "", relativeDueDays: 7 }]);
  }

  function updateTaskRow(index: number, patch: Partial<DraftTaskRow>) {
    setTasks((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, ...patch } : row)),
    );
  }

  function removeTaskRow(index: number) {
    setTasks((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    setBusyId("new");
    setError(null);
    try {
      const cleanTasks = tasks
        .filter((t) => t.title.trim().length >= 2)
        .map((t, index) => ({
          title: t.title.trim(),
          relativeDueDays: Number(t.relativeDueDays) || 0,
          position: index,
        }));

      const res = await fetch("/api/project-templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description: description || undefined,
          serviceId: serviceId || undefined,
          tasks: cleanTasks,
        }),
      });
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        setError(json.error?.message ?? "Erro ao salvar template.");
        return;
      }
      setName("");
      setDescription("");
      setServiceId("");
      setTasks([{ title: "Kickoff e alinhamento inicial", relativeDueDays: 2 }]);
      setShowNew(false);
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id: string) {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`/api/project-templates/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        setError("Nao foi possivel remover o template.");
        return;
      }
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-ink-muted">
          Templates geram automaticamente tarefas com prazos relativos (D+N) ao criar projetos.
        </p>
        {canWrite ? (
          <Button
            type="button"
            size="sm"
            onClick={() => setShowNew((prev) => !prev)}
          >
            <Plus className="h-4 w-4" />
            Novo template
          </Button>
        ) : null}
      </div>

      {error ? (
        <p className="rounded-[var(--radius-brand)] border border-danger/25 bg-danger/10 px-3 py-2 text-xs text-danger">
          {error}
        </p>
      ) : null}

      {showNew ? (
        <Card className="border-accent/30">
          <CardHeader>
            <CardTitle>Criar template de projeto</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-3">
                <Input
                  placeholder="Nome do template"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
                <Select
                  value={serviceId}
                  onChange={(e) => setServiceId(e.target.value)}
                >
                  <option value="">Servico padrao (opcional)</option>
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </Select>
                <Input
                  placeholder="Descricao breve (opcional)"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className="space-y-2 rounded-[var(--radius-brand)] border border-border bg-surface-muted/40 p-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-ink">Tarefas modelo</p>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={addTaskRow}
                  >
                    + Etapa
                  </Button>
                </div>
                {tasks.map((row, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <Input
                      className="flex-1"
                      placeholder={`Etapa ${idx + 1}`}
                      value={row.title}
                      onChange={(e) =>
                        updateTaskRow(idx, { title: e.target.value })
                      }
                    />
                    <Input
                      type="number"
                      min={0}
                      max={365}
                      className="w-24"
                      value={row.relativeDueDays}
                      onChange={(e) =>
                        updateTaskRow(idx, {
                          relativeDueDays: Number(e.target.value) || 0,
                        })
                      }
                      aria-label="Prazo em dias"
                    />
                    <span className="text-xs text-ink-muted">dias</span>
                    {tasks.length > 1 ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => removeTaskRow(idx)}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-danger" />
                      </Button>
                    ) : null}
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setShowNew(false)}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={busyId === "new"}>
                  Salvar template
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-3 md:grid-cols-2">
        {templates.length === 0 ? (
          <Card className="md:col-span-2">
            <CardContent className="p-6 text-center text-xs text-ink-muted">
              Nenhum template cadastrado ainda.
            </CardContent>
          </Card>
        ) : (
          templates.map((tpl) => (
            <Card key={tpl.id}>
              <CardContent className="space-y-3 pt-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-ink">{tpl.name}</p>
                    <p className="text-xs text-ink-muted">
                      {tpl.service ? tpl.service.name : "Sem servico vinculado"} ·{" "}
                      {tpl.tasks.length} tarefas
                    </p>
                  </div>
                  {canWrite ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={busyId === tpl.id}
                      onClick={() => handleDelete(tpl.id)}
                      aria-label="Excluir template"
                    >
                      <Trash2 className="h-3.5 w-3.5 text-danger" />
                    </Button>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {tpl.tasks.map((task) => (
                    <Badge key={task.id} tone="neutral">
                      D+{task.relativeDueDays} · {task.title}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
