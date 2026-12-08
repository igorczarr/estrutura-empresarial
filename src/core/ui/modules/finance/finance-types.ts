export type InstallmentStatusDto =
  | "SCHEDULED"
  | "BILLED"
  | "PARTIAL"
  | "PAID"
  | "OVERDUE"
  | "CANCELED";

export interface FinanceSnapshotDto {
  contractedCents: string;
  billedCents: string;
  receivedCents: string;
  pendingCents: string;
  overdueCents: string;
  expensesCents: string;
  netCashCents: string;
}

export interface ContractDto {
  id: string;
  title: string;
  totalCents: string;
  createdAt: string;
  client: { id: string; name: string };
  project: { id: string; name: string } | null;
  service: { id: string; name: string } | null;
  _count: { installments: number };
}

export interface InstallmentDto {
  id: string;
  installmentNumber: number;
  amountCents: string;
  paidCents: string;
  dueDate: string;
  status: InstallmentStatusDto;
  effectiveStatus: InstallmentStatusDto;
  contract: {
    id: string;
    title: string;
    client: { id: string; name: string };
  };
  category: { id: string; name: string } | null;
}

export interface ExpenseDto {
  id: string;
  description: string;
  amountCents: string;
  dueDate: string;
  paidAt: string | null;
  status: InstallmentStatusDto;
  effectiveStatus: InstallmentStatusDto;
  category: { id: string; name: string } | null;
  project: { id: string; name: string } | null;
}

export interface TransactionDto {
  id: string;
  type: "INFLOW" | "OUTFLOW";
  amountCents: string;
  occurredAt: string;
  notes: string | null;
}

export interface CategoryOptionDto {
  id: string;
  name: string;
  type: "INCOME" | "EXPENSE";
}

export interface ClientOptionDto {
  id: string;
  name: string;
}

export interface ServiceOptionDto {
  id: string;
  name: string;
  defaultPriceCents: string;
}

export interface ProjectOptionDto {
  id: string;
  name: string;
}

export interface MonthlyCashflowRowDto {
  month: string;
  realizedInflowCents: string;
  expectedInflowCents: string;
  realizedOutflowCents: string;
  expectedOutflowCents: string;
  realizedNetCents: string;
  projectedNetCents: string;
  cumulativeNetCents: string;
}

export interface ProjectMarginDto {
  projectId: string;
  projectName: string;
  clientName: string;
  status: string;
  contractedCents: string;
  receivedCents: string;
  expensesCents: string;
  marginCents: string;
  marginPercent: number;
}

export interface CategorySummaryDto {
  categoryId: string;
  categoryName: string;
  type: "INCOME" | "EXPENSE";
  plannedCents: string;
  realizedCents: string;
}
