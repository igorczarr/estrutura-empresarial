"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, FileSpreadsheet, FolderKanban } from "lucide-react";
import { Button } from "@/core/ui/primitives/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/primitives/card";
import { Tabs } from "@/core/ui/primitives/tabs";
import { ClientsTab } from "./clients-tab";
import type {
  CrmActivityDto,
  CrmClientDto,
  CrmLeadDto,
  CrmOpportunityDto,
  CrmProposalDto,
  CrmStageDto,
} from "./crm-types";
import { LeadsTab } from "./leads-tab";
import { PipelineBoard } from "./pipeline-board";
import { ProposalsTab } from "./proposals-tab";

interface CrmWorkspaceProps {
  stages: CrmStageDto[];
  opportunities: CrmOpportunityDto[];
  leads: CrmLeadDto[];
  clients: CrmClientDto[];
  proposals: CrmProposalDto[];
  activities: CrmActivityDto[];
  hasCrmFull: boolean;
  hasProjects: boolean;
  canWriteCrm: boolean;
  canWriteClients: boolean;
  canInvitePortal: boolean;
}

export function CrmWorkspace({
  stages,
  opportunities,
  leads,
  clients,
  proposals,
  activities,
  hasCrmFull,
  hasProjects,
  canWriteCrm,
  canWriteClients,
  canInvitePortal,
}: CrmWorkspaceProps) {
  const [tab, setTab] = useState<"pipeline" | "proposals" | "leads" | "clients">(
    "pipeline",
  );
  const [wonBanner, setWonBanner] = useState<{
    title: string;
    createContractHref: string | null;
    createProjectHref: string | null;
  } | null>(null);

  const tabItems = [
    { id: "pipeline" as const, label: "Pipeline", badge: opportunities.length },
    ...(hasCrmFull
      ? [{ id: "proposals" as const, label: "Propostas", badge: proposals.length }]
      : []),
    { id: "leads" as const, label: "Leads", badge: leads.length },
    { id: "clients" as const, label: "Clientes", badge: clients.length },
  ];

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-5">
        <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
          Comercial · Captacao, Funil, Propostas & Clientes
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">
          CRM & Comercial
        </h1>
      </div>

      {wonBanner ? (
        <div className="flex flex-col justify-between gap-3 rounded-[var(--radius-brand)] border border-positive/30 bg-positive/10 px-4 py-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5 text-sm text-ink">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-positive" />
            <span>
              <strong>{wonBanner.title}</strong> marcada como ganha! Cliente
              vinculado e pronto para faturamento e entrega.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {wonBanner.createContractHref ? (
              <Button type="button" size="sm" asChild>
                <Link href={wonBanner.createContractHref}>
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  Gerar Contrato no Financeiro
                </Link>
              </Button>
            ) : null}
            {hasProjects && wonBanner.createProjectHref ? (
              <Button type="button" size="sm" variant="secondary" asChild>
                <Link href={wonBanner.createProjectHref}>
                  <FolderKanban className="h-3.5 w-3.5" />
                  Criar Projeto na Operacao
                </Link>
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}

      <Tabs active={tab} onChange={setTab} items={tabItems} />

      {tab === "pipeline" ? (
        <PipelineBoard
          stages={stages}
          opportunities={opportunities}
          leads={leads}
          clients={clients}
          canWrite={canWriteCrm}
          onWonPostSaleShortcut={(payload) => setWonBanner(payload)}
        />
      ) : null}

      {tab === "proposals" && hasCrmFull ? (
        <ProposalsTab
          proposals={proposals}
          opportunities={opportunities}
          canWrite={canWriteCrm}
          onAcceptedPostSale={(payload) => setWonBanner(payload)}
        />
      ) : null}

      {tab === "leads" ? (
        <LeadsTab
          leads={leads}
          canWrite={canWriteCrm}
          canConvertClient={canWriteClients}
        />
      ) : null}

      {tab === "clients" ? (
        <ClientsTab
          clients={clients}
          canWrite={canWriteClients}
          canInvitePortal={canInvitePortal}
        />
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Timeline recente do CRM</CardTitle>
        </CardHeader>
        <CardContent>
          {activities.length === 0 ? (
            <p className="text-xs text-ink-muted">Nenhuma atividade registrada.</p>
          ) : (
            <div className="divide-y divide-border text-xs">
              {activities.slice(0, 10).map((act) => (
                <div
                  key={act.id}
                  className="flex items-center justify-between gap-3 py-2"
                >
                  <span className="text-ink">{act.summary}</span>
                  <span className="shrink-0 font-mono text-ink-muted">
                    {new Date(act.createdAt).toLocaleDateString("pt-BR")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
