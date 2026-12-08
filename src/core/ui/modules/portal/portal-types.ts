import type { ProjectStatusDto } from "@/core/ui/modules/operations/operations-types";
import type { InstallmentStatusDto } from "@/core/ui/modules/finance/finance-types";

export interface PortalOverviewDto {
  client: {
    id: string;
    name: string;
    tradeName: string | null;
    email: string | null;
  };
  projects: Array<{
    id: string;
    name: string;
    status: ProjectStatusDto;
    serviceName: string | null;
    startDate: string | null;
    dueDate: string | null;
    completedAt: string | null;
    taskSummary: {
      total: number;
      done: number;
    };
  }>;
  financeSummary: {
    totalContractedCents: string;
    totalPaidCents: string;
    totalOpenCents: string;
    totalOverdueCents: string;
  };
  contracts: Array<{
    id: string;
    title: string;
    totalCents: string;
    signedAt: string | null;
    installments: Array<{
      id: string;
      installmentNumber: number;
      dueDate: string;
      amountCents: string;
      paidCents: string;
      openCents: string;
      status: InstallmentStatusDto;
    }>;
  }>;
}

export interface PortalProjectDetailDto {
  id: string;
  name: string;
  status: ProjectStatusDto;
  startDate: string | null;
  dueDate: string | null;
  completedAt: string | null;
  client: { id: string; name: string };
  serviceName: string | null;
  ownerName: string | null;
  tasks: Array<{
    id: string;
    title: string;
    status: "TODO" | "IN_PROGRESS" | "BLOCKED" | "IN_REVIEW" | "DONE";
    dueDate: string | null;
  }>;
  comments: Array<{
    id: string;
    body: string;
    createdAt: string;
    author: { id: string; name: string };
  }>;
  fileAssets: Array<{
    id: string;
    fileName: string;
    mimeType: string;
    sizeBytes: string;
    createdAt: string;
    uploadedBy: { name: string };
  }>;
}
