export interface ExecutiveReportDto {
  commercial: {
    leadsCount: number;
    convertedLeadsCount: number;
    leadConversionPercent: number;
    openOpportunities: number;
    wonOpportunities: number;
    lostOpportunities: number;
    winRatePercent: number;
    wonValueCents: string;
    averageTicketCents: string;
    proposalsTotal: number;
    proposalsAccepted: number;
    lossReasons: Array<{ reason: string; count: number }>;
  };
  operations: {
    projectsByStatus: Array<{ status: string; count: number }>;
    tasksDone: number;
    tasksOpen: number;
    tasksOverdue: number;
    memberWorkload: Array<{
      name: string;
      openTasks: number;
      overdueTasks: number;
      doneTasks: number;
    }>;
  };
  finance: {
    snapshot: {
      contractedCents: string;
      billedCents: string;
      receivedCents: string;
      pendingCents: string;
      overdueCents: string;
      expensesCents: string;
      netCashCents: string;
    };
    monthlyCashflow: Array<{
      month: string;
      realizedInflowCents: string;
      realizedOutflowCents: string;
      realizedNetCents: string;
    }>;
    projectMargins: Array<{
      projectId: string;
      projectName: string;
      clientName: string;
      marginCents: string;
      marginPercent: number;
    }>;
  };
}

export interface BiBigIntDeltaDto {
  current: string;
  previous: string;
  deltaPercent: number | null;
}

export interface BiNumberDeltaDto {
  current: number;
  previous: number;
  deltaValue: number;
}

export interface AdvancedBiReportDto {
  periodComparison: {
    previousAvailable: boolean;
    previousLabel: string | null;
    receivedCents: BiBigIntDeltaDto;
    contractedCents: BiBigIntDeltaDto;
    netCashCents: BiBigIntDeltaDto;
    leadsCount: BiNumberDeltaDto;
    winRatePercent: BiNumberDeltaDto;
    tasksDone: BiNumberDeltaDto;
  };
  recurring: {
    mrrCents: string;
    arrCents: string;
    activeRecurringContracts: number;
  };
  cashForecast: Array<{
    horizon: "30d" | "60d" | "90d";
    label: string;
    expectedInflowCents: string;
    expectedOutflowCents: string;
    projectedNetCents: string;
  }>;
  clientProfitability: Array<{
    clientId: string;
    clientName: string;
    contractedCents: string;
    receivedCents: string;
    expensesCents: string;
    marginCents: string;
    marginPercent: number;
    revenueSharePercent: number;
  }>;
  serviceProfitability: Array<{
    serviceId: string;
    serviceName: string;
    isRecurring: boolean;
    projectsCount: number;
    contractedCents: string;
    expensesCents: string;
    marginCents: string;
    marginPercent: number;
  }>;
  sla: {
    tasksEvaluated: number;
    tasksOnTime: number;
    taskOnTimePercent: number;
    projectsEvaluated: number;
    projectsOnTime: number;
    projectOnTimePercent: number;
    avgSalesCycleDays: number;
  };
}
