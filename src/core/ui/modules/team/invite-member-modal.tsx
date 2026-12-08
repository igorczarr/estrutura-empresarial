"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/core/ui/primitives/button";
import { Input } from "@/core/ui/primitives/input";
import { Modal } from "@/core/ui/primitives/modal";
import { Select } from "@/core/ui/primitives/select";

export const TEAM_ROLE_OPTIONS = [
  { value: "OWNER", label: "OWNER (Socio / Controle Total)" },
  { value: "ADMIN", label: "ADMIN (Gestor Geral)" },
  { value: "COMMERCIAL", label: "COMMERCIAL (CRM & Vendas)" },
  { value: "FINANCE", label: "FINANCE (Financeiro)" },
  { value: "OPERATIONS", label: "OPERATIONS (Projetos & Entregas)" },
  { value: "COLLABORATOR", label: "COLLABORATOR (Execucao)" },
  { value: "CLIENT_PORTAL", label: "CLIENT_PORTAL (Portal do Cliente)" },
] as const;

export interface PortalClientOption {
  id: string;
  name: string;
  email?: string | null;
}

interface InviteMemberModalProps {
  open: boolean;
  canInviteOwner: boolean;
  hasClientPortal?: boolean;
  clients?: PortalClientOption[];
  lockedClient?: PortalClientOption | null;
  onClose: () => void;
  onInvited: () => void;
}

export function InviteMemberModal({
  open,
  canInviteOwner,
  hasClientPortal = false,
  clients = [],
  lockedClient = null,
  onClose,
  onInvited,
}: InviteMemberModalProps) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<string>(
    lockedClient ? "CLIENT_PORTAL" : "COLLABORATOR",
  );
  const [clientId, setClientId] = useState<string>(lockedClient?.id ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (lockedClient) {
      setRole("CLIENT_PORTAL");
      setClientId(lockedClient.id);
      setEmail(lockedClient.email ?? "");
    } else {
      setRole("COLLABORATOR");
      setClientId(clients[0]?.id ?? "");
      setEmail("");
    }
  }, [open, lockedClient, clients]);

  const isPortalInvite = Boolean(lockedClient) || role === "CLIENT_PORTAL";

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/team/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          role: lockedClient ? "CLIENT_PORTAL" : role,
          ...(isPortalInvite ? { clientId: lockedClient?.id ?? clientId } : {}),
        }),
      });
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        setError(json.error?.message ?? "Erro ao enviar convite.");
        return;
      }
      setEmail("");
      onInvited();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        lockedClient
          ? `Convidar para Portal · ${lockedClient.name}`
          : "Convidar membro ou cliente"
      }
      description={
        isPortalInvite
          ? "O cliente acessara apenas projetos, arquivos e faturas proprias (nao consome assentos internos)."
          : "O convite sera enviado via Clerk e vinculado automaticamente com o papel escolhido."
      }
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        {error ? (
          <p className="rounded-[var(--radius-brand)] border border-danger/25 bg-danger/10 px-3 py-2 text-xs text-danger">
            {error}
          </p>
        ) : null}
        <div>
          <label className="mb-1 block text-xs font-medium text-ink-muted">
            {isPortalInvite ? "E-mail do contato do cliente" : "E-mail corporativo"}
          </label>
          <Input
            type="email"
            placeholder="nome@empresa.com.br"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        {lockedClient ? (
          <div className="rounded-[var(--radius-brand)] border border-border bg-surface-muted/50 px-3 py-2 text-xs text-ink-muted">
            Cliente vinculado: <strong className="text-ink">{lockedClient.name}</strong>
          </div>
        ) : (
          <>
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-muted">
                Papel inicial (RBAC)
              </label>
              <Select value={role} onChange={(e) => setRole(e.target.value)}>
                {TEAM_ROLE_OPTIONS.filter((opt) => {
                  if (!canInviteOwner && opt.value === "OWNER") return false;
                  if (!hasClientPortal && opt.value === "CLIENT_PORTAL") return false;
                  return true;
                }).map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Select>
            </div>
            {isPortalInvite ? (
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted">
                  Cliente vinculado ao Portal
                </label>
                <Select
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  required
                >
                  <option value="">Selecione um cliente...</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </div>
            ) : null}
          </>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" disabled={busy || (isPortalInvite && !(lockedClient?.id ?? clientId))}>
            {busy ? "Enviando..." : "Enviar convite"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
