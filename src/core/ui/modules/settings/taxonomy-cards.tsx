"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { Badge } from "@/core/ui/primitives/badge";
import { Button } from "@/core/ui/primitives/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/primitives/card";
import { Input } from "@/core/ui/primitives/input";
import { Select } from "@/core/ui/primitives/select";

export interface StageItemDto {
  id: string;
  name: string;
  slug: string;
  position: number;
  isWon: boolean;
  isLost: boolean;
  _count: { opportunities: number };
}

export interface CategoryItemDto {
  id: string;
  name: string;
  slug: string;
  type: "INCOME" | "EXPENSE";
}

interface TaxonomyCardsProps {
  stages: StageItemDto[];
  categories: CategoryItemDto[];
  onFeedback: (message: string) => void;
}

export function TaxonomyCards({
  stages,
  categories,
  onFeedback,
}: TaxonomyCardsProps) {
  const router = useRouter();
  const [stageName, setStageName] = useState("");
  const [stageSlug, setStageSlug] = useState("");
  const [stagePos, setStagePos] = useState(stages.length + 1);
  const [catName, setCatName] = useState("");
  const [catSlug, setCatSlug] = useState("");
  const [catType, setCatType] = useState<"INCOME" | "EXPENSE">("INCOME");
  const [busy, setBusy] = useState(false);

  async function addStage(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/settings/stages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: stageName,
          slug: stageSlug,
          position: stagePos,
          isWon: false,
          isLost: false,
        }),
      });
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        onFeedback(json.error?.message ?? "Erro ao criar estagio.");
        return;
      }
      setStageName("");
      setStageSlug("");
      setStagePos(stages.length + 2);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function deleteStage(id: string) {
    setBusy(true);
    try {
      const res = await fetch(`/api/settings/stages/${id}`, {
        method: "DELETE",
      });
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        onFeedback(json.error?.message ?? "Nao foi possivel excluir estagio.");
        return;
      }
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function addCategory(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/settings/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: catName, slug: catSlug, type: catType }),
      });
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        onFeedback(json.error?.message ?? "Erro ao criar categoria.");
        return;
      }
      setCatName("");
      setCatSlug("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function deleteCategory(id: string) {
    setBusy(true);
    try {
      await fetch(`/api/settings/categories/${id}`, { method: "DELETE" });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Estagios do Funil CRM ({stages.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="divide-y divide-border text-sm">
            {stages.map((st) => (
              <div
                key={st.id}
                className="flex items-center justify-between gap-2 py-2"
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-ink-muted">
                    #{st.position}
                  </span>
                  <span className="font-medium text-ink">{st.name}</span>
                  {st.isWon ? <Badge tone="positive">Ganho</Badge> : null}
                  {st.isLost ? <Badge tone="danger">Perdido</Badge> : null}
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-ink-muted">
                    {st._count.opportunities} opps
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={busy || st._count.opportunities > 0}
                    onClick={() => deleteStage(st.id)}
                    aria-label="Excluir estagio"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-danger" />
                  </Button>
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={addStage}
            className="grid gap-2 border-t border-border pt-3 sm:grid-cols-4"
          >
            <Input
              placeholder="Nome"
              value={stageName}
              onChange={(e) => setStageName(e.target.value)}
              required
            />
            <Input
              placeholder="slug"
              value={stageSlug}
              onChange={(e) => setStageSlug(e.target.value.toLowerCase())}
              required
            />
            <Input
              type="number"
              min={1}
              value={stagePos}
              onChange={(e) => setStagePos(Number(e.target.value) || 1)}
            />
            <Button type="submit" size="sm" disabled={busy}>
              <Plus className="h-3.5 w-3.5" />
              Estagio
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Categorias Financeiras ({categories.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="divide-y divide-border text-sm">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="flex items-center justify-between gap-2 py-2"
              >
                <div className="flex items-center gap-2">
                  <Badge tone={cat.type === "INCOME" ? "positive" : "warning"}>
                    {cat.type === "INCOME" ? "Receita" : "Despesa"}
                  </Badge>
                  <span className="font-medium text-ink">{cat.name}</span>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={busy}
                  onClick={() => deleteCategory(cat.id)}
                  aria-label="Excluir categoria"
                >
                  <Trash2 className="h-3.5 w-3.5 text-danger" />
                </Button>
              </div>
            ))}
          </div>

          <form
            onSubmit={addCategory}
            className="grid gap-2 border-t border-border pt-3 sm:grid-cols-4"
          >
            <Input
              placeholder="Nome"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              required
            />
            <Input
              placeholder="slug"
              value={catSlug}
              onChange={(e) => setCatSlug(e.target.value.toLowerCase())}
              required
            />
            <Select
              value={catType}
              onChange={(e) =>
                setCatType(e.target.value as "INCOME" | "EXPENSE")
              }
            >
              <option value="INCOME">Receita</option>
              <option value="EXPENSE">Despesa</option>
            </Select>
            <Button type="submit" size="sm" disabled={busy}>
              <Plus className="h-3.5 w-3.5" />
              Categoria
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
