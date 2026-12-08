"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FilePlus2 } from "lucide-react";
import { Button } from "@/core/ui/primitives/button";
import { Card, CardContent } from "@/core/ui/primitives/card";
import { MoneyDisplay } from "@/core/ui/primitives/money-display";
import type {
  CategoryOptionDto,
  ClientOptionDto,
  ContractDto,
  ProjectOptionDto,
  ServiceOptionDto,
} from "./finance-types";
import { NewContractForm } from "./new-contract-form";

interface ContractsPanelProps {
  contracts: ContractDto[];
  clients: ClientOptionDto[];
  projects: ProjectOptionDto[];
  services: ServiceOptionDto[];
  incomeCategories: CategoryOptionDto[];
  hasFinanceFull: boolean;
  canWrite: boolean;
  prefill?: {
    openForm?: boolean;
    clientId?: string;
    totalBrl?: string;
    title?: string;
  };
}

export function ContractsPanel({
  contracts,
  clients,
  projects,
  services,
  incomeCategories,
  hasFinanceFull,
  canWrite,
  prefill,
}: ContractsPanelProps) {
  const router = useRouter();
  const [showNew, setShowNew] = useState(Boolean(prefill?.openForm));
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-ink-muted">
          Contratos geram automaticamente parcelas em centavos exatos (`BigInt`).
        </p>
        {canWrite ? (
          <Button
            type="button"
            size="sm"
            onClick={() => setShowNew((prev) => !prev)}
          >
            <FilePlus2 className="h-4 w-4" />
            Novo contrato
          </Button>
        ) : null}
      </div>

      {error ? (
        <p className="rounded-[var(--radius-brand)] border border-danger/25 bg-danger/10 px-3 py-2 text-xs text-danger">
          {error}
        </p>
      ) : null}

      {showNew ? (
        <NewContractForm
          clients={clients}
          projects={projects}
          services={services}
          incomeCategories={incomeCategories}
          hasFinanceFull={hasFinanceFull}
          prefill={prefill}
          onCancel={() => setShowNew(false)}
          onError={(msg) => setError(msg)}
          onCreated={() => {
            setShowNew(false);
            router.refresh();
          }}
        />
      ) : null}

      <Card>
        <CardContent className="divide-y divide-border p-0">
          {contracts.length === 0 ? (
            <p className="p-6 text-center text-xs text-ink-muted">
              Nenhum contrato registrado ainda.
            </p>
          ) : (
            contracts.map((c) => (
              <div
                key={c.id}
                className="flex flex-col justify-between gap-2 px-5 py-3.5 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="text-sm font-semibold text-ink">{c.title}</p>
                  <p className="text-xs text-ink-muted">
                    Cliente: {c.client.name}
                    {c.project ? ` · Projeto: ${c.project.name}` : ""}
                    {c.service ? ` · ${c.service.name}` : ""} ·{" "}
                    {c._count.installments} parcelas
                  </p>
                </div>
                <span className="text-sm font-semibold text-ink">
                  <MoneyDisplay amountCents={BigInt(c.totalCents)} />
                </span>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
