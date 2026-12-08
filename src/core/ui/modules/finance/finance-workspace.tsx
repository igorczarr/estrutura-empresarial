"use client";

import { useState } from "react";
import { Badge } from "@/core/ui/primitives/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/primitives/card";
import { MoneyDisplay } from "@/core/ui/primitives/money-display";
import { Tabs } from "@/core/ui/primitives/tabs";
import { CashflowMarginPanel } from "./cashflow-margin-panel";
import { ContractsPanel } from "./contracts-panel";
import { ExpensesPanel } from "./expenses-panel";
import type {
  CategoryOptionDto,
  CategorySummaryDto,
  ClientOptionDto,
  ContractDto,
  ExpenseDto,
  FinanceSnapshotDto,
  InstallmentDto,
  MonthlyCashflowRowDto,
  ProjectMarginDto,
  ProjectOptionDto,
  ServiceOptionDto,
  TransactionDto,
} from "./finance-types";
import { ReceivablesPanel } from "./receivables-panel";

interface FinanceWorkspaceProps {
  snapshot: FinanceSnapshotDto;
  contracts: ContractDto[];
  installments: InstallmentDto[];
  expenses: ExpenseDto[];
  transactions: TransactionDto[];
  categories: CategoryOptionDto[];
  clients: ClientOptionDto[];
  projects: ProjectOptionDto[];
  services: ServiceOptionDto[];
  monthlyCashflow: MonthlyCashflowRowDto[];
  projectMargins: ProjectMarginDto[];
  categorySummary: CategorySummaryDto[];
  hasFinanceFull: boolean;
  canWrite: boolean;
  prefill?: {
    openForm?: boolean;
    clientId?: string;
    totalBrl?: string;
    title?: string;
  };
}

export function FinanceWorkspace({
  snapshot,
  contracts,
  installments,
  expenses,
  transactions,
  categories,
  clients,
  projects,
  services,
  monthlyCashflow,
  projectMargins,
  categorySummary,
  hasFinanceFull,
  canWrite,
  prefill,
}: FinanceWorkspaceProps) {
  const [tab, setTab] = useState<
    "receivables" | "contracts" | "expenses" | "cashflow" | "transactions"
  >(prefill?.openForm ? "contracts" : "receivables");

  const incomeCategories = categories.filter((c) => c.type === "INCOME");
  const expenseCategories = categories.filter((c) => c.type === "EXPENSE");

  const kpis = [
    { label: "Contratado", cents: snapshot.contractedCents },
    { label: "Faturado", cents: snapshot.billedCents },
    { label: "Recebido", cents: snapshot.receivedCents },
    { label: "Pendente", cents: snapshot.pendingCents },
    { label: "Em atraso", cents: snapshot.overdueCents },
    { label: "Saldo de Caixa", cents: snapshot.netCashCents },
  ];

  const tabItems = [
    { id: "receivables" as const, label: "Recebiveis", badge: installments.length },
    { id: "contracts" as const, label: "Contratos", badge: contracts.length },
    { id: "expenses" as const, label: "Despesas", badge: expenses.length },
    ...(hasFinanceFull
      ? [{ id: "cashflow" as const, label: "Fluxo & Margem" }]
      : []),
    { id: "transactions" as const, label: "Lancamentos", badge: transactions.length },
  ];

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-5">
        <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
          Financeiro · Centavos Exatos (BigInt)
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">
          Contratos, Recebiveis & Despesas
        </h1>
      </div>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {kpis.map((kpi) => (
          <Card key={kpi.label}>
            <CardHeader className="pb-1">
              <CardTitle className="text-xs font-medium text-ink-muted">
                {kpi.label}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-lg font-semibold text-ink">
                <MoneyDisplay amountCents={BigInt(kpi.cents)} />
              </p>
            </CardContent>
          </Card>
        ))}
      </section>

      <Tabs active={tab} onChange={setTab} items={tabItems} />

      {tab === "receivables" ? (
        <ReceivablesPanel installments={installments} canWrite={canWrite} />
      ) : null}

      {tab === "contracts" ? (
        <ContractsPanel
          contracts={contracts}
          clients={clients}
          projects={projects}
          services={services}
          incomeCategories={incomeCategories}
          hasFinanceFull={hasFinanceFull}
          canWrite={canWrite}
          prefill={prefill}
        />
      ) : null}

      {tab === "expenses" ? (
        <ExpensesPanel
          expenses={expenses}
          expenseCategories={expenseCategories}
          projects={projects}
          hasFinanceFull={hasFinanceFull}
          canWrite={canWrite}
        />
      ) : null}

      {tab === "cashflow" && hasFinanceFull ? (
        <CashflowMarginPanel
          monthlyCashflow={monthlyCashflow}
          projectMargins={projectMargins}
          categorySummary={categorySummary}
        />
      ) : null}

      {tab === "transactions" ? (
        <Card>
          <CardContent className="divide-y divide-border p-0">
            {transactions.length === 0 ? (
              <p className="p-6 text-center text-xs text-ink-muted">
                Nenhum lancamento financeiro registrado ainda.
              </p>
            ) : (
              transactions.map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between gap-3 px-5 py-3 text-sm"
                >
                  <div className="flex items-center gap-2.5">
                    <Badge tone={tx.type === "INFLOW" ? "positive" : "danger"}>
                      {tx.type === "INFLOW" ? "Entrada" : "Saida"}
                    </Badge>
                    <span className="text-ink">
                      {tx.notes ?? "Movimentacao financeira"}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-ink">
                      <MoneyDisplay amountCents={BigInt(tx.amountCents)} />
                    </span>
                    <span className="font-mono text-xs text-ink-muted">
                      {new Date(tx.occurredAt).toLocaleDateString("pt-BR")}
                    </span>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
