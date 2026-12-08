"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Badge } from "@/core/ui/primitives/badge";
import { Button } from "@/core/ui/primitives/button";
import { Card, CardContent } from "@/core/ui/primitives/card";
import { Input } from "@/core/ui/primitives/input";
import { MoneyDisplay } from "@/core/ui/primitives/money-display";
import { Select } from "@/core/ui/primitives/select";
import type {
  CategoryOptionDto,
  ExpenseDto,
  ProjectOptionDto,
} from "./finance-types";

interface ExpensesPanelProps {
  expenses: ExpenseDto[];
  expenseCategories: CategoryOptionDto[];
  projects: ProjectOptionDto[];
  hasFinanceFull: boolean;
  canWrite: boolean;
}

export function ExpensesPanel({
  expenses,
  expenseCategories,
  projects,
  hasFinanceFull,
  canWrite,
}: ExpensesPanelProps) {
  const router = useRouter();
  const [showNew, setShowNew] = useState(false);
  const [description, setDescription] = useState("");
  const [amountBrl, setAmountBrl] = useState("");
  const [dueDate, setDueDate] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [categoryId, setCategoryId] = useState(expenseCategories[0]?.id ?? "");
  const [projectId, setProjectId] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    setBusyId("new");
    setError(null);
    try {
      const res = await fetch("/api/finance/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          description,
          amountBrl,
          dueDate,
          categoryId: categoryId || undefined,
          projectId: projectId || undefined,
        }),
      });
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        setError(json.error?.message ?? "Erro ao registrar despesa.");
        return;
      }
      setDescription("");
      setAmountBrl("");
      setProjectId("");
      setShowNew(false);
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handlePay(id: string) {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`/api/finance/expenses/${id}/pay`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idempotencyKey: `ui-exp:${id}` }),
      });
      if (!res.ok) {
        setError("Nao foi possivel registrar baixa da despesa.");
        return;
      }
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-ink-muted">
          Saidas e despesas operacionais com registro atomico de fluxo de caixa.
        </p>
        {canWrite ? (
          <Button
            type="button"
            size="sm"
            onClick={() => setShowNew((prev) => !prev)}
          >
            <Plus className="h-4 w-4" />
            Nova despesa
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
          <CardContent className="pt-4">
            <form onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-4">
              <Input
                className="sm:col-span-2"
                placeholder="Descricao da despesa"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />
              <Input
                placeholder="Valor R$ (ex: 450,00)"
                value={amountBrl}
                onChange={(e) => setAmountBrl(e.target.value)}
                required
              />
              <Input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                required
              />
              <Select
                className={hasFinanceFull ? "" : "sm:col-span-2"}
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
              >
                <option value="">Categoria (opcional)</option>
                {expenseCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
              {hasFinanceFull ? (
                <Select
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                >
                  <option value="">Projeto (opcional)</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </Select>
              ) : null}
              <div className="flex justify-end gap-2 sm:col-span-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setShowNew(false)}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={busyId === "new"}>
                  Salvar despesa
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardContent className="divide-y divide-border p-0">
          {expenses.length === 0 ? (
            <p className="p-6 text-center text-xs text-ink-muted">
              Nenhuma despesa cadastrada.
            </p>
          ) : (
            expenses.map((exp) => (
              <div
                key={exp.id}
                className="flex flex-col justify-between gap-3 px-5 py-3.5 sm:flex-row sm:items-center"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-ink">
                      {exp.description}
                    </p>
                    <Badge
                      tone={
                        exp.effectiveStatus === "PAID"
                          ? "positive"
                          : exp.effectiveStatus === "OVERDUE"
                            ? "danger"
                            : "neutral"
                      }
                    >
                      {exp.effectiveStatus === "PAID"
                        ? "Paga"
                        : exp.effectiveStatus === "OVERDUE"
                          ? "Atrasada"
                          : "Aberta"}
                    </Badge>
                  </div>
                  <p className="text-xs text-ink-muted">
                    Vencimento:{" "}
                    {new Date(exp.dueDate).toLocaleDateString("pt-BR", {
                      timeZone: "UTC",
                    })}
                    {exp.category ? ` · ${exp.category.name}` : ""}
                    {exp.project ? ` · Projeto: ${exp.project.name}` : ""}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-ink">
                    <MoneyDisplay amountCents={BigInt(exp.amountCents)} />
                  </span>
                  {canWrite && exp.effectiveStatus !== "PAID" ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      disabled={busyId === exp.id}
                      onClick={() => handlePay(exp.id)}
                    >
                      Dar baixa
                    </Button>
                  ) : null}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
