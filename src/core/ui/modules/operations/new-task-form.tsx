"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/core/ui/primitives/button";
import { Card, CardContent } from "@/core/ui/primitives/card";
import { Input } from "@/core/ui/primitives/input";
import { Select } from "@/core/ui/primitives/select";

export interface TaskFormMemberOption {
  id: string;
  name: string;
  role: string;
}

interface NewTaskFormProps {
  members: TaskFormMemberOption[];
  canAssignAll: boolean;
  onCancel: () => void;
  onCreated: () => void;
  onError: (message: string) => void;
}

export function NewTaskForm({
  members,
  canAssignAll,
  onCancel,
  onCreated,
  onError,
}: NewTaskFormProps) {
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<"LOW" | "MEDIUM" | "HIGH" | "URGENT">(
    "MEDIUM",
  );
  const [assigneeId, setAssigneeId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          priority,
          assigneeId: assigneeId || undefined,
          dueDate: dueDate ? `${dueDate}T12:00:00.000Z` : undefined,
        }),
      });
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        onError(json.error?.message ?? "Erro ao criar tarefa.");
        return;
      }
      onCreated();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="border-accent/30">
      <CardContent className="pt-4">
        <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-4">
          <Input
            className="sm:col-span-2"
            placeholder="Titulo da tarefa"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
          <Select
            value={priority}
            onChange={(e) =>
              setPriority(
                e.target.value as "LOW" | "MEDIUM" | "HIGH" | "URGENT",
              )
            }
          >
            <option value="LOW">Baixa</option>
            <option value="MEDIUM">Media</option>
            <option value="HIGH">Alta</option>
            <option value="URGENT">Urgente</option>
          </Select>
          <Input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
          {canAssignAll ? (
            <Select
              className="sm:col-span-2"
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.target.value)}
            >
              <option value="">Sem responsavel definido</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.role})
                </option>
              ))}
            </Select>
          ) : null}
          <div className="flex justify-end gap-2 sm:col-span-2">
            <Button type="button" variant="secondary" onClick={onCancel}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              Salvar tarefa
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
