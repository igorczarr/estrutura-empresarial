"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRightLeft, UserPlus } from "lucide-react";
import { Badge } from "@/core/ui/primitives/badge";
import { Button } from "@/core/ui/primitives/button";
import { Card, CardContent } from "@/core/ui/primitives/card";
import { Input } from "@/core/ui/primitives/input";
import { Select } from "@/core/ui/primitives/select";
import type { CrmLeadDto } from "./crm-types";

const LEAD_STATUS_LABEL: Record<CrmLeadDto["status"], string> = {
  NEW: "Novo",
  QUALIFIED: "Qualificado",
  DISQUALIFIED: "Desqualificado",
  CONVERTED: "Convertido",
};

interface LeadsTabProps {
  leads: CrmLeadDto[];
  canWrite: boolean;
  canConvertClient: boolean;
}

export function LeadsTab({ leads, canWrite, canConvertClient }: LeadsTabProps) {
  const router = useRouter();
  const [filter, setFilter] = useState<string>("ALL");
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [origin, setOrigin] = useState("Manual");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const visible =
    filter === "ALL" ? leads : leads.filter((l) => l.status === filter);

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    setBusyId("new");
    setError(null);
    try {
      const res = await fetch("/api/crm/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, companyName, origin }),
      });
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        setError(json.error?.message ?? "Erro ao cadastrar lead.");
        return;
      }
      setName("");
      setEmail("");
      setPhone("");
      setCompanyName("");
      setShowForm(false);
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function updateStatus(id: string, status: CrmLeadDto["status"]) {
    setBusyId(id);
    try {
      await fetch(`/api/crm/leads/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function convertLead(id: string) {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`/api/crm/leads/${id}/convert`, {
        method: "POST",
      });
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        setError(json.error?.message ?? "Erro ao converter lead.");
        return;
      }
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Select
          className="w-48"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="ALL">Todos os status ({leads.length})</option>
          <option value="NEW">Novos</option>
          <option value="QUALIFIED">Qualificados</option>
          <option value="CONVERTED">Convertidos</option>
          <option value="DISQUALIFIED">Desqualificados</option>
        </Select>
        {canWrite ? (
          <Button
            type="button"
            size="sm"
            onClick={() => setShowForm((prev) => !prev)}
          >
            <UserPlus className="h-4 w-4" />
            Novo lead
          </Button>
        ) : null}
      </div>

      {error ? (
        <p className="rounded-[var(--radius-brand)] border border-danger/25 bg-danger/10 px-3 py-2 text-xs text-danger">
          {error}
        </p>
      ) : null}

      {showForm ? (
        <Card className="border-accent/30">
          <CardContent className="pt-4">
            <form onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-3">
              <Input
                placeholder="Nome do contato"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <Input
                type="email"
                placeholder="E-mail"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Input
                placeholder="WhatsApp / Telefone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
              <Input
                placeholder="Empresa"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
              />
              <Input
                placeholder="Origem"
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
              />
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setShowForm(false)}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={busyId === "new"}>
                  Salvar lead
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardContent className="divide-y divide-border p-0">
          {visible.length === 0 ? (
            <p className="p-6 text-center text-xs text-ink-muted">
              Nenhum lead encontrado para o filtro selecionado.
            </p>
          ) : (
            visible.map((lead) => (
              <div
                key={lead.id}
                className="flex flex-col justify-between gap-3 px-5 py-3.5 sm:flex-row sm:items-center"
              >
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-ink">{lead.name}</p>
                    {lead.companyName ? (
                      <span className="text-xs text-ink-muted">
                        · {lead.companyName}
                      </span>
                    ) : null}
                    <Badge
                      tone={
                        lead.status === "CONVERTED"
                          ? "positive"
                          : lead.status === "DISQUALIFIED"
                            ? "danger"
                            : "accent"
                      }
                    >
                      {LEAD_STATUS_LABEL[lead.status]}
                    </Badge>
                  </div>
                  <p className="text-xs text-ink-muted">
                    {[lead.email, lead.phone, lead.origin]
                      .filter(Boolean)
                      .join(" · ") || "Sem detalhes"}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {canWrite && lead.status !== "CONVERTED" ? (
                    <Select
                      className="h-8 w-36 text-xs"
                      disabled={busyId === lead.id}
                      value={lead.status}
                      onChange={(e) =>
                        updateStatus(
                          lead.id,
                          e.target.value as CrmLeadDto["status"],
                        )
                      }
                    >
                      <option value="NEW">Novo</option>
                      <option value="QUALIFIED">Qualificado</option>
                      <option value="DISQUALIFIED">Desqualificado</option>
                    </Select>
                  ) : null}

                  {canConvertClient && !lead.convertedClientId ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      disabled={busyId === lead.id}
                      onClick={() => convertLead(lead.id)}
                    >
                      <ArrowRightLeft className="h-3.5 w-3.5" />
                      Converter em Cliente
                    </Button>
                  ) : lead.convertedClient ? (
                    <Badge tone="positive">
                      Cliente: {lead.convertedClient.name}
                    </Badge>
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
