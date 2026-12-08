"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/core/ui/primitives/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/primitives/card";
import { Input } from "@/core/ui/primitives/input";
import { Select } from "@/core/ui/primitives/select";
import type { ProjectTaskNodeDto } from "./operations-types";
import type { MemberOptionDto } from "./tasks-panel";

interface ProjectTasksCardProps {
  projectId: string;
  tasks: ProjectTaskNodeDto[];
  members: MemberOptionDto[];
  canWriteTasks: boolean;
  onError: (msg: string) => void;
}

export function ProjectTasksCard({
  projectId,
  tasks,
  members,
  canWriteTasks,
  onError,
}: ProjectTasksCardProps) {
  const router = useRouter();
  const [taskTitle, setTaskTitle] = useState("");
  const [taskAssigneeId, setTaskAssigneeId] = useState("");
  const [subtaskParentId, setSubtaskParentId] = useState<string | null>(null);
  const [subtaskTitle, setSubtaskTitle] = useState("");
  const [busy, setBusy] = useState(false);

  async function addTask(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          title: taskTitle,
          assigneeId: taskAssigneeId || undefined,
        }),
      });
      if (!res.ok) {
        onError("Erro ao adicionar tarefa ao projeto.");
        return;
      }
      setTaskTitle("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function addSubtask(parentTaskId: string, event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          parentTaskId,
          title: subtaskTitle,
        }),
      });
      if (res.ok) {
        setSubtaskParentId(null);
        setSubtaskTitle("");
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function toggleTaskDone(taskId: string, currentStatus: string) {
    setBusy(true);
    try {
      await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: currentStatus === "DONE" ? "TODO" : "DONE",
        }),
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Entregas & Subtarefas ({tasks.length})</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {canWriteTasks ? (
          <form onSubmit={addTask} className="flex flex-wrap gap-2">
            <Input
              className="min-w-[220px] flex-1"
              placeholder="Nova tarefa do projeto..."
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              required
            />
            {members.length > 0 ? (
              <Select
                className="w-48"
                value={taskAssigneeId}
                onChange={(e) => setTaskAssigneeId(e.target.value)}
              >
                <option value="">Responsavel</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </Select>
            ) : null}
            <Button type="submit" size="sm" disabled={busy}>
              <Plus className="h-4 w-4" />
              Adicionar
            </Button>
          </form>
        ) : null}

        <div className="divide-y divide-border">
          {tasks.length === 0 ? (
            <p className="py-3 text-xs text-ink-muted">
              Nenhuma tarefa neste projeto.
            </p>
          ) : (
            tasks.map((task) => (
              <div key={task.id} className="space-y-2 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="flex items-center gap-2 text-sm font-medium text-ink">
                    <input
                      type="checkbox"
                      checked={task.status === "DONE"}
                      disabled={!canWriteTasks || busy}
                      onChange={() => toggleTaskDone(task.id, task.status)}
                    />
                    <span
                      className={
                        task.status === "DONE" ? "line-through text-ink-muted" : ""
                      }
                    >
                      {task.title}
                    </span>
                  </label>
                  <div className="flex items-center gap-2 text-xs text-ink-muted">
                    {task.assignee ? <span>{task.assignee.name}</span> : null}
                    {task.dueDate ? (
                      <span>
                        {new Date(task.dueDate).toLocaleDateString("pt-BR", {
                          timeZone: "UTC",
                        })}
                      </span>
                    ) : null}
                    {canWriteTasks ? (
                      <button
                        type="button"
                        onClick={() =>
                          setSubtaskParentId(
                            subtaskParentId === task.id ? null : task.id,
                          )
                        }
                        className="font-medium text-accent hover:underline"
                      >
                        + Subtarefa
                      </button>
                    ) : null}
                  </div>
                </div>
                {task.subtasks.length > 0 ? (
                  <div className="ml-6 space-y-1 border-l border-border pl-3">
                    {task.subtasks.map((sub) => (
                      <label
                        key={sub.id}
                        className="flex items-center gap-2 text-xs text-ink"
                      >
                        <input
                          type="checkbox"
                          checked={sub.status === "DONE"}
                          disabled={!canWriteTasks || busy}
                          onChange={() => toggleTaskDone(sub.id, sub.status)}
                        />
                        <span
                          className={
                            sub.status === "DONE"
                              ? "line-through text-ink-muted"
                              : ""
                          }
                        >
                          {sub.title}
                        </span>
                      </label>
                    ))}
                  </div>
                ) : null}
                {subtaskParentId === task.id ? (
                  <form
                    onSubmit={(e) => addSubtask(task.id, e)}
                    className="ml-6 flex gap-2"
                  >
                    <Input
                      className="h-8 text-xs"
                      placeholder="Titulo da subtarefa..."
                      value={subtaskTitle}
                      onChange={(e) => setSubtaskTitle(e.target.value)}
                      required
                    />
                    <Button type="submit" size="sm" disabled={busy}>
                      Salvar
                    </Button>
                  </form>
                ) : null}
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}
