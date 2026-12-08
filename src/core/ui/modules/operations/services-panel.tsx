"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Badge } from "@/core/ui/primitives/badge";
import { Button } from "@/core/ui/primitives/button";
import { Card, CardContent } from "@/core/ui/primitives/card";
import { Input } from "@/core/ui/primitives/input";
import { MoneyDisplay } from "@/core/ui/primitives/money-display";
import { Textarea } from "@/core/ui/primitives/textarea";

export interface ServiceDto {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  defaultPriceCents: string;
  isRecurring: boolean;
  isActive: boolean;
}

interface ServicesPanelProps {
  services: ServiceDto[];
  canWrite: boolean;
}

export function ServicesPanel({ services, canWrite }: ServicesPanelProps) {
  const router = useRouter();
  const [showNew, setShowNew] = useState(false);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [defaultPriceBrl, setDefaultPriceBrl] = useState("");
  const [description, setDescription] = useState("");
  const [isRecurring, setIsRecurring] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    setBusyId("new");
    setError(null);
    try {
      const res = await fetch("/api/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          slug,
          defaultPriceBrl: defaultPriceBrl || "0",
          description: description || undefined,
          isRecurring,
        }),
      });
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        setError(json.error?.message ?? "Erro ao criar servico.");
        return;
      }
      setName("");
      setSlug("");
      setDefaultPriceBrl("");
      setDescription("");
      setIsRecurring(false);
      setShowNew(false);
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function toggleActive(service: ServiceDto) {
    setBusyId(service.id);
    try {
      await fetch(`/api/services/${service.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !service.isActive }),
      });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-ink-muted">
          Catalogo padronizado de servicos e precos base em centavos.
        </p>
        {canWrite ? (
          <Button
            type="button"
            size="sm"
            onClick={() => setShowNew((prev) => !prev)}
          >
            <Plus className="h-4 w-4" />
            Novo servico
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
            <form onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-3">
              <Input
                placeholder="Nome do servico"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <Input
                placeholder="slug-do-servico"
                value={slug}
                onChange={(e) => setSlug(e.target.value.toLowerCase())}
                required
              />
              <Input
                placeholder="Valor padrao R$ (ex: 3500,00)"
                value={defaultPriceBrl}
                onChange={(e) => setDefaultPriceBrl(e.target.value)}
                required
              />
              <Textarea
                className="min-h-[60px] sm:col-span-2"
                placeholder="Escopo resumido"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
              <div className="flex flex-col justify-between gap-2">
                <label className="flex items-center gap-2 text-xs text-ink">
                  <input
                    type="checkbox"
                    checked={isRecurring}
                    onChange={(e) => setIsRecurring(e.target.checked)}
                  />
                  Cobranca recorrente (mensal)
                </label>
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setShowNew(false)}
                  >
                    Cancelar
                  </Button>
                  <Button type="submit" disabled={busyId === "new"}>
                    Salvar servico
                  </Button>
                </div>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardContent className="divide-y divide-border p-0">
          {services.length === 0 ? (
            <p className="p-6 text-center text-xs text-ink-muted">
              Nenhum servico cadastrado no catalogo.
            </p>
          ) : (
            services.map((service) => (
              <div
                key={service.id}
                className="flex flex-col justify-between gap-3 px-5 py-3.5 sm:flex-row sm:items-center"
              >
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-ink">
                      {service.name}
                    </p>
                    <Badge tone={service.isRecurring ? "accent" : "neutral"}>
                      {service.isRecurring ? "Recorrente" : "Pontual"}
                    </Badge>
                    <Badge tone={service.isActive ? "positive" : "neutral"}>
                      {service.isActive ? "Ativo" : "Inativo"}
                    </Badge>
                  </div>
                  <p className="text-xs text-ink-muted">
                    {service.description ?? service.slug}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-ink">
                    <MoneyDisplay
                      amountCents={BigInt(service.defaultPriceCents)}
                    />
                  </span>
                  {canWrite ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={busyId === service.id}
                      onClick={() => toggleActive(service)}
                    >
                      {service.isActive ? "Desativar" : "Ativar"}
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
