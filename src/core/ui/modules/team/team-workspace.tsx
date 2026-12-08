"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { UserPlus, XCircle } from "lucide-react";
import { Badge } from "@/core/ui/primitives/badge";
import { Button } from "@/core/ui/primitives/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/primitives/card";
import { Select } from "@/core/ui/primitives/select";
import {
  InviteMemberModal,
  TEAM_ROLE_OPTIONS,
  type PortalClientOption,
} from "./invite-member-modal";

export interface TeamMemberDto {
  id: string;
  userId: string;
  role: string;
  clientId?: string | null;
  client?: { id: string; name: string } | null;
  isActive: boolean;
  user: {
    id: string;
    name: string;
    email: string;
    avatarUrl: string | null;
  };
  workload: {
    openTasks: number;
    overdueTasks: number;
    activeProjects: number;
    openOpportunities: number;
  };
}

export interface TeamInvitationDto {
  id: string;
  emailAddress: string;
  appRole: string;
  status: string;
  createdAt: string;
}

interface TeamWorkspaceProps {
  members: TeamMemberDto[];
  invitations: TeamInvitationDto[];
  clients: PortalClientOption[];
  quota: { used: number; limit: number };
  currentActorRole: string;
  canManage: boolean;
  hasClientPortal: boolean;
}

export function TeamWorkspace({
  members,
  invitations,
  clients,
  quota,
  currentActorRole,
  canManage,
  hasClientPortal,
}: TeamWorkspaceProps) {
  const router = useRouter();
  const [showInvite, setShowInvite] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isOwner = currentActorRole === "OWNER";

  async function updateMember(
    memberId: string,
    patch: { role?: string; isActive?: boolean },
  ) {
    setBusyId(memberId);
    setError(null);
    try {
      const res = await fetch(`/api/team/members/${memberId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        setError(json.error?.message ?? "Erro ao atualizar membro.");
        return;
      }
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function revokeInvitation(invitationId: string) {
    setBusyId(invitationId);
    setError(null);
    try {
      const res = await fetch(`/api/team/invitations/${invitationId}`, {
        method: "DELETE",
      });
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        setError(json.error?.message ?? "Erro ao revogar convite.");
        return;
      }
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
            Governanca · RBAC & Capacidade
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">
            Equipe & Acessos
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <Badge tone={quota.used >= quota.limit ? "warning" : "neutral"}>
            Assentos: {quota.used} / {quota.limit}
          </Badge>
          {canManage ? (
            <Button
              type="button"
              size="sm"
              disabled={!hasClientPortal && quota.used >= quota.limit}
              onClick={() => setShowInvite(true)}
            >
              <UserPlus className="h-4 w-4" />
              Convidar acesso
            </Button>
          ) : null}
        </div>
      </div>

      {error ? (
        <p className="rounded-[var(--radius-brand)] border border-danger/25 bg-danger/10 px-3 py-2 text-xs text-danger">
          {error}
        </p>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Membros da Organizacao ({members.length})</CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-border p-0">
          {members.length === 0 ? (
            <p className="p-6 text-center text-xs text-ink-muted">
              Nenhum membro vinculado ainda.
            </p>
          ) : (
            members.map((member) => {
              const lockedOwner = member.role === "OWNER" && !isOwner;
              return (
                <div
                  key={member.id}
                  className="flex flex-col justify-between gap-3 px-5 py-4 lg:flex-row lg:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-ink">
                        {member.user.name}
                      </p>
                      <Badge tone={member.isActive ? "positive" : "neutral"}>
                        {member.isActive ? "Ativo" : "Inativo"}
                      </Badge>
                      <Badge tone="accent">{member.role}</Badge>
                      {member.client ? (
                        <Badge tone="neutral">Cliente: {member.client.name}</Badge>
                      ) : null}
                    </div>
                    <p className="text-xs text-ink-muted">{member.user.email}</p>
                    <p className="text-xs text-ink-muted">
                      Carga: {member.workload.openTasks} tarefas abertas
                      {member.workload.overdueTasks > 0 ? (
                        <span className="text-danger">
                          {" "}
                          ({member.workload.overdueTasks} atrasadas)
                        </span>
                      ) : null}{" "}
                      · {member.workload.activeProjects} projetos ·{" "}
                      {member.workload.openOpportunities} oportunidades
                    </p>
                  </div>

                  {canManage && !lockedOwner ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <Select
                        className="h-8 w-52 text-xs"
                        disabled={busyId === member.id}
                        value={member.role}
                        onChange={(e) =>
                          updateMember(member.id, { role: e.target.value })
                        }
                      >
                        {TEAM_ROLE_OPTIONS.filter(
                          (opt) =>
                            (isOwner || opt.value !== "OWNER") &&
                            (opt.value !== "CLIENT_PORTAL" || member.role === "CLIENT_PORTAL"),
                        ).map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.value}
                          </option>
                        ))}
                      </Select>
                      <Button
                        type="button"
                        size="sm"
                        variant={member.isActive ? "ghost" : "secondary"}
                        disabled={busyId === member.id}
                        onClick={() =>
                          updateMember(member.id, { isActive: !member.isActive })
                        }
                      >
                        {member.isActive ? "Desativar" : "Reativar"}
                      </Button>
                    </div>
                  ) : null}
                </div>
              );
            })
          )}
        </CardContent>
      </Card>

      {invitations.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Convites Pendentes ({invitations.length})</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-border p-0">
            {invitations.map((inv) => (
              <div
                key={inv.id}
                className="flex items-center justify-between gap-3 px-5 py-3 text-xs"
              >
                <div>
                  <p className="font-semibold text-ink">{inv.emailAddress}</p>
                  <p className="text-ink-muted">
                    Papel: {inv.appRole} · Enviado em{" "}
                    {new Date(inv.createdAt).toLocaleDateString("pt-BR")}
                  </p>
                </div>
                {canManage ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={busyId === inv.id}
                    onClick={() => revokeInvitation(inv.id)}
                  >
                    <XCircle className="h-3.5 w-3.5 text-danger" />
                    Revogar
                  </Button>
                ) : null}
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      <InviteMemberModal
        open={showInvite}
        canInviteOwner={isOwner}
        hasClientPortal={hasClientPortal}
        clients={clients}
        onClose={() => setShowInvite(false)}
        onInvited={() => {
          setShowInvite(false);
          router.refresh();
        }}
      />
    </div>
  );
}
