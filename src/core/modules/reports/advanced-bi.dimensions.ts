import type { InstallmentStatusDto } from "@/core/ui/modules/finance/finance-types";

export interface ClientProfitabilityRow {
  clientId: string;
  clientName: string;
  contractedCents: bigint;
  receivedCents: bigint;
  expensesCents: bigint;
  marginCents: bigint;
  marginPercent: number;
  revenueSharePercent: number;
}

export interface ServiceProfitabilityRow {
  serviceId: string;
  serviceName: string;
  isRecurring: boolean;
  projectsCount: number;
  contractedCents: bigint;
  expensesCents: bigint;
  marginCents: bigint;
  marginPercent: number;
}

export interface BiProjectInput {
  id: string;
  clientId: string;
  clientName: string;
  serviceId: string | null;
  serviceName: string | null;
  serviceIsRecurring: boolean;
  status: string;
  dueDate: Date | null;
  completedAt: Date | null;
}

export interface BiContractInput {
  id: string;
  clientId: string;
  clientName: string;
  projectId: string | null;
  serviceId: string | null;
  serviceName: string | null;
  isRecurring: boolean;
  totalCents: bigint;
  createdAt: Date;
}

export function computePct(part: bigint, total: bigint): number {
  if (total <= 0n) return 0;
  return Number((part * 1000n) / total) / 10;
}

export function computeClientProfitability(input: {
  projectMap: ReadonlyMap<string, BiProjectInput>;
  contracts: readonly BiContractInput[];
  paidByContract: ReadonlyMap<string, bigint>;
  expenses: ReadonlyArray<{
    projectId: string | null;
    amountCents: bigint;
    status: InstallmentStatusDto;
  }>;
}): ClientProfitabilityRow[] {
  const clientMap = new Map<
    string,
    {
      clientId: string;
      clientName: string;
      contractedCents: bigint;
      receivedCents: bigint;
      expensesCents: bigint;
    }
  >();

  let totalPortfolioContracted = 0n;
  for (const c of input.contracts) {
    totalPortfolioContracted += c.totalCents;
    const row = clientMap.get(c.clientId) ?? {
      clientId: c.clientId,
      clientName: c.clientName,
      contractedCents: 0n,
      receivedCents: 0n,
      expensesCents: 0n,
    };
    row.contractedCents += c.totalCents;
    row.receivedCents += input.paidByContract.get(c.id) ?? 0n;
    clientMap.set(c.clientId, row);
  }

  for (const exp of input.expenses) {
    if (exp.status === "CANCELED" || !exp.projectId) continue;
    const proj = input.projectMap.get(exp.projectId);
    if (!proj) continue;
    const row = clientMap.get(proj.clientId) ?? {
      clientId: proj.clientId,
      clientName: proj.clientName,
      contractedCents: 0n,
      receivedCents: 0n,
      expensesCents: 0n,
    };
    row.expensesCents += exp.amountCents;
    clientMap.set(proj.clientId, row);
  }

  return Array.from(clientMap.values())
    .map((r) => {
      const marginCents = r.contractedCents - r.expensesCents;
      return {
        ...r,
        marginCents,
        marginPercent: computePct(marginCents, r.contractedCents),
        revenueSharePercent: computePct(r.contractedCents, totalPortfolioContracted),
      };
    })
    .sort((a, b) => (b.contractedCents > a.contractedCents ? 1 : -1));
}

export function computeServiceProfitability(input: {
  projects: readonly BiProjectInput[];
  projectMap: ReadonlyMap<string, BiProjectInput>;
  contracts: readonly BiContractInput[];
  expenses: ReadonlyArray<{
    projectId: string | null;
    amountCents: bigint;
    status: InstallmentStatusDto;
  }>;
}): ServiceProfitabilityRow[] {
  const serviceMap = new Map<
    string,
    {
      serviceId: string;
      serviceName: string;
      isRecurring: boolean;
      projectIds: Set<string>;
      contractedCents: bigint;
      expensesCents: bigint;
    }
  >();

  const ensureSvc = (id: string | null, name: string | null, isRecurring: boolean) => {
    const key = id ?? "unassigned_service";
    const found = serviceMap.get(key);
    if (found) return found;
    const created = {
      serviceId: key,
      serviceName: name ?? "Sem servico vinculado",
      isRecurring,
      projectIds: new Set<string>(),
      contractedCents: 0n,
      expensesCents: 0n,
    };
    serviceMap.set(key, created);
    return created;
  };

  for (const p of input.projects) {
    ensureSvc(p.serviceId, p.serviceName, p.serviceIsRecurring).projectIds.add(p.id);
  }

  for (const c of input.contracts) {
    const proj = c.projectId ? input.projectMap.get(c.projectId) : undefined;
    const svcId = c.serviceId ?? proj?.serviceId ?? null;
    const svcName = c.serviceName ?? proj?.serviceName ?? null;
    const isRec = c.isRecurring || Boolean(proj?.serviceIsRecurring);
    ensureSvc(svcId, svcName, isRec).contractedCents += c.totalCents;
  }

  for (const exp of input.expenses) {
    if (exp.status === "CANCELED" || !exp.projectId) continue;
    const proj = input.projectMap.get(exp.projectId);
    if (!proj) continue;
    ensureSvc(proj.serviceId, proj.serviceName, proj.serviceIsRecurring).expensesCents +=
      exp.amountCents;
  }

  return Array.from(serviceMap.values())
    .map((s) => {
      const marginCents = s.contractedCents - s.expensesCents;
      return {
        serviceId: s.serviceId,
        serviceName: s.serviceName,
        isRecurring: s.isRecurring,
        projectsCount: s.projectIds.size,
        contractedCents: s.contractedCents,
        expensesCents: s.expensesCents,
        marginCents,
        marginPercent: computePct(marginCents, s.contractedCents),
      };
    })
    .sort((a, b) => (b.contractedCents > a.contractedCents ? 1 : -1));
}
