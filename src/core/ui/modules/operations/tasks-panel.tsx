"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { Badge } from "@/core/ui/primitives/badge";
import { Button } from "@/core/ui/primitives/button";
import { Card, CardContent } from "@/core/ui/primitives/card";
import { Select } from "@/core/ui/primitives/select";
import { NewTaskForm, type TaskFormMemberOption } from "./new-task-form";

export interface TaskDto {
  id: string;
  title: string;
  description: string | null;
  status: "TODO" | "IN_PROGRESS" | "BLOCKED" | "IN_REVIEW" | "DONE";
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  dueDate: string | null;
  assigneeId: string | null;
  assignee: { id: string; name: string } | null;
}

export type MemberOptionDto = TaskFormMemberOption;

const STATUS_LABELS: Record<TaskDto["status"], string> = {
  TODO: "A fazer",
  IN_PROGRESS: "Em andamento",
  BLOCKED: "Bloqueada",
  IN_REVIEW: "Em revisao",
  DONE: "Concluida",
};

const PRIORITY_TONE: Record<
  TaskDto["priority"],
  "neutral" | "accent" | "warning" | "danger"
> = {
  LOW: "neutral",
  MEDIUM: "accent",
  HIGH: "warning",
  URGENT: "danger",
};

interface TasksPanelProps {
  tasks: TaskDto[];
  members: MemberOptionDto[];
  canWrite: boolean;
  canAssignAll: boolean;
}

export function TasksPanel({
  tasks,
  members,
  canWrite,
  canAssignAll,
}: TasksPanelProps) {
  const router = useRouter();
  const [filter, setFilter] = useState<string>("OPEN");
  const [showNew, setShowNew] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const now = new Date();
  const startOfToday = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );

  const visible = tasks.filter((t) => {
    if (filter === "OPEN") return t.status !== "DONE";
    if (filter === "DONE") return t.status === "DONE";
    if (filter === "OVERDUE") {
      return (
        t.status !== "DONE" &&
        t.dueDate !== null &&
        new Date(t.dueDate) < startOfToday
      );
    }
    return true;
  });

  async function changeStatus(id: string, status: TaskDto["status"]) {
    setBusyId(id);
    try {
      await fetch(`/api/tasks/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function removeTask(id: string) {
    setBusyId(id);
    try {
      await fetch(`/api/tasks/${id}`, { method: "DELETE" });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Select
          className="w-52"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="OPEN">Em aberto</option>
          <option value="OVERDUE">Atrasadas</option>
          <option value="DONE">Concluidas</option>
          <option value="ALL">Todas ({tasks.length})</option>
        </Select>
        {canWrite ? (
          <Button
            type="button"
            size="sm"
            onClick={() => setShowNew((prev) => !prev)}
          >
            <Plus className="h-4 w-4" />
            Nova tarefa
          </Button>
        ) : null}
      </div>

      {error ? (
        <p className="rounded-[var(--radius-brand)] border border-danger/25 bg-danger/10 px-3 py-2 text-xs text-danger">
          {error}
        </p>
      ) : null}

      {showNew ? (
        <NewTaskForm
          members={members}
          canAssignAll={canAssignAll}
          onCancel={() => setShowNew(false)}
          onError={(msg) => setError(msg)}
          onCreated={() => {
            setShowNew(false);
            router.refresh();
          }}
        />
      ) : null}

      <Card>
        <CardContent className="divide-y divide-border p-0">
          {visible.length === 0 ? (
            <p className="p-6 text-center text-xs text-ink-muted">
              Nenhuma tarefa encontrada para este filtro.
            </p>
          ) : (
            visible.map((task) => {
              const isOverdue =
                task.status !== "DONE" &&
                task.dueDate !== null &&
                new Date(task.dueDate) < startOfToday;
              return (
                <div
                  key={task.id}
                  className="flex flex-col justify-between gap-3 px-5 py-3.5 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-medium text-ink">
                        {task.title}
                      </p>
                      <Badge tone={PRIORITY_TONE[task.priority]}>
                        {task.priority}
                      </Badge>
                      {isOverdue ? (
                        <Badge tone="danger">Atrasada</Badge>
                      ) : null}
                    </div>
                    <p className="text-xs text-ink-muted">
                      Responsavel: {task.assignee?.name ?? "Nao atribuido"}
                      {task.dueDate
                        ? ` · Vencimento: ${new Date(task.dueDate).toLocaleDateString("pt-BR", { timeZone: "UTC" })}`
                        : ""}
                    </p>
                  </div>

                  {canWrite ? (
                    <div className="flex items-center gap-2">
                      <Select
                        className="h-8 w-40 text-xs"
                        disabled={busyId === task.id}
                        value={task.status}
                        onChange={(e) =>
                          changeStatus(
                            task.id,
                            e.target.value as TaskDto["status"],
                          )
                        }
                      >
                        {Object.entries(STATUS_LABELS).map(([val, label]) => (
                          <option key={val} value={val}>
                            {label}
                          </option>
                        ))}
                      </Select>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={busyId === task.id}
                        onClick={() => removeTask(task.id)}
                        aria-label="Excluir tarefa"
                      >
                        <Trash2 className="h-3.5 w-3.5 text-danger" />
                      </Button>
                    </div>
                  ) : (
                    <Badge tone="neutral">{STATUS_LABELS[task.status]}</Badge>
                  )}
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
