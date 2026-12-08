"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, FileSpreadsheet, KeyRound } from "lucide-react";
import { InviteMemberModal } from "@/core/ui/modules/team/invite-member-modal";
import { Badge } from "@/core/ui/primitives/badge";
import { Button } from "@/core/ui/primitives/button";
import { Card, CardContent } from "@/core/ui/primitives/card";
import { Input } from "@/core/ui/primitives/input";
import type { CrmClientDto } from "./crm-types";

interface ClientsTabProps {
  clients: CrmClientDto[];
  canWrite: boolean;
  canInvitePortal?: boolean;
}

export function ClientsTab({
  clients,
  canWrite,
  canInvitePortal = false,
}: ClientsTabProps) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [portalClient, setPortalClient] = useState<CrmClientDto | null>(null);
  const [portalSuccess, setPortalSuccess] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [document, setDocument] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [segment, setSegment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/crm/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, document, email, phone, segment }),
      });
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        setError(json.error?.message ?? "Erro ao cadastrar cliente.");
        return;
      }
      setName("");
      setDocument("");
      setEmail("");
      setPhone("");
      setSegment("");
      setShowForm(false);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-ink-muted">
          Base unificada de clientes ativos vinculados a contratos e projetos.
        </p>
        {canWrite ? (
          <Button
            type="button"
            size="sm"
            onClick={() => setShowForm((prev) => !prev)}
          >
            <Building2 className="h-4 w-4" />
            Novo cliente
          </Button>
        ) : null}
      </div>

      {error ? (
        <p className="rounded-[var(--radius-brand)] border border-danger/25 bg-danger/10 px-3 py-2 text-xs text-danger">
          {error}
        </p>
      ) : null}

      {portalSuccess ? (
        <p className="rounded-[var(--radius-brand)] border border-positive/30 bg-positive/10 px-3 py-2 text-xs text-ink">
          {portalSuccess}
        </p>
      ) : null}

      {showForm ? (
        <Card className="border-accent/30">
          <CardContent className="pt-4">
            <form onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-3">
              <Input
                placeholder="Razao social / Nome"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <Input
                placeholder="CNPJ / CPF"
                value={document}
                onChange={(e) => setDocument(e.target.value)}
              />
              <Input
                type="email"
                placeholder="E-mail financeiro"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Input
                placeholder="Telefone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
              <Input
                placeholder="Segmento"
                value={segment}
                onChange={(e) => setSegment(e.target.value)}
              />
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setShowForm(false)}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={busy}>
                  Salvar cliente
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardContent className="divide-y divide-border p-0">
          {clients.length === 0 ? (
            <p className="p-6 text-center text-xs text-ink-muted">
              Nenhum cliente cadastrado ainda. Converta um lead ou cadastre
              manualmente.
            </p>
          ) : (
            clients.map((client) => (
              <div
                key={client.id}
                className="flex flex-col justify-between gap-3 px-5 py-3.5 sm:flex-row sm:items-center"
              >
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-ink">
                      {client.name}
                    </p>
                    <Badge tone={client.isActive ? "positive" : "neutral"}>
                      {client.isActive ? "Ativo" : "Inativo"}
                    </Badge>
                    <Badge tone="neutral" className="font-mono">
                      {client._count.contracts} contratos
                    </Badge>
                  </div>
                  <p className="text-xs text-ink-muted">
                    {[client.document, client.email, client.phone, client.segment]
                      .filter(Boolean)
                      .join(" · ") || "Sem dados complementares"}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {canInvitePortal ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setPortalSuccess(null);
                        setPortalClient(client);
                      }}
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                      Convidar p/ Portal
                    </Button>
                  ) : null}
                  <Button type="button" size="sm" variant="secondary" asChild>
                    <Link
                      href={`/financeiro?newContract=1&clientId=${encodeURIComponent(client.id)}`}
                    >
                      <FileSpreadsheet className="h-3.5 w-3.5" />
                      Gerar contrato
                    </Link>
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <InviteMemberModal
        open={Boolean(portalClient)}
        canInviteOwner={false}
        hasClientPortal={canInvitePortal}
        lockedClient={
          portalClient
            ? {
                id: portalClient.id,
                name: portalClient.name,
                email: portalClient.email,
              }
            : null
        }
        onClose={() => setPortalClient(null)}
        onInvited={() => {
          const name = portalClient?.name ?? "Cliente";
          setPortalClient(null);
          setPortalSuccess(`Convite do Portal enviado para contato de ${name}.`);
          router.refresh();
        }}
      />
    </div>
  );
}
