export interface CrmStageDto {
  id: string;
  name: string;
  slug: string;
  position: number;
  isWon: boolean;
  isLost: boolean;
  colorToken: string;
}

export interface CrmOpportunityDto {
  id: string;
  title: string;
  stageId: string;
  leadId: string | null;
  clientId: string | null;
  estimatedCents: string;
  status: "OPEN" | "WON" | "LOST";
  lossReason: string | null;
  nextActionNote: string | null;
  updatedAt: string;
  stage: { id: string; name: string; isWon: boolean; isLost: boolean };
  lead: { id: string; name: string; companyName: string | null } | null;
  client: { id: string; name: string } | null;
}

export interface CrmLeadDto {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  companyName: string | null;
  origin: string | null;
  status: "NEW" | "QUALIFIED" | "DISQUALIFIED" | "CONVERTED";
  convertedClientId: string | null;
  convertedClient: { id: string; name: string } | null;
  createdAt: string;
}

export interface CrmClientDto {
  id: string;
  name: string;
  tradeName: string | null;
  document: string | null;
  email: string | null;
  phone: string | null;
  segment: string | null;
  isActive: boolean;
  _count: { contracts: number; opportunities: number };
}

export interface CrmActivityDto {
  id: string;
  type: string;
  summary: string;
  createdAt: string;
}

export interface CrmProposalDto {
  id: string;
  code: string;
  title: string;
  totalCents: string;
  status: "DRAFT" | "SENT" | "ACCEPTED" | "REJECTED" | "EXPIRED";
  validUntil: string | null;
  notes: string | null;
  createdAt: string;
  opportunity: {
    id: string;
    title: string;
    status: "OPEN" | "WON" | "LOST";
    client: { id: string; name: string } | null;
    lead: { id: string; name: string; companyName: string | null } | null;
  };
}
