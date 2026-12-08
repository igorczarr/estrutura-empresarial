export type ProjectStatusDto =
  | "PLANNED"
  | "IN_PROGRESS"
  | "AWAITING_APPROVAL"
  | "COMPLETED"
  | "PAUSED"
  | "CANCELED";

export interface ProjectListItemDto {
  id: string;
  name: string;
  status: ProjectStatusDto;
  startDate: string | null;
  dueDate: string | null;
  completedAt: string | null;
  client: { id: string; name: string };
  service: { id: string; name: string } | null;
  owner: { id: string; name: string } | null;
  template: { id: string; name: string } | null;
  taskSummary: {
    total: number;
    done: number;
    overdue: number;
  };
  financialSummary: {
    contractedCents: string;
    expensesCents: string;
  };
}

export interface ProjectTemplateTaskDto {
  id: string;
  title: string;
  description: string | null;
  relativeDueDays: number;
  position: number;
}

export interface ProjectTemplateDto {
  id: string;
  name: string;
  description: string | null;
  serviceId: string | null;
  service: { id: string; name: string } | null;
  tasks: ProjectTemplateTaskDto[];
}

export interface ProjectClientOptionDto {
  id: string;
  name: string;
}

export interface ProjectTaskNodeDto {
  id: string;
  title: string;
  description: string | null;
  status: "TODO" | "IN_PROGRESS" | "BLOCKED" | "IN_REVIEW" | "DONE";
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  dueDate: string | null;
  assigneeId: string | null;
  assignee: { id: string; name: string } | null;
  subtasks: Array<{
    id: string;
    title: string;
    status: "TODO" | "IN_PROGRESS" | "BLOCKED" | "IN_REVIEW" | "DONE";
    dueDate: string | null;
    assignee: { id: string; name: string } | null;
  }>;
}

export interface ProjectCommentDto {
  id: string;
  body: string;
  isClientVisible: boolean;
  createdAt: string;
  author: { id: string; name: string };
}

export interface ProjectFileAssetDto {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: string;
  isClientVisible: boolean;
  createdAt: string;
  uploadedBy: { id: string; name: string };
}

export interface ProjectDetailDto {
  id: string;
  name: string;
  status: ProjectStatusDto;
  startDate: string | null;
  dueDate: string | null;
  completedAt: string | null;
  client: { id: string; name: string };
  service: { id: string; name: string } | null;
  owner: { id: string; name: string } | null;
  template: { id: string; name: string } | null;
  tasks: ProjectTaskNodeDto[];
  comments: ProjectCommentDto[];
  fileAssets: ProjectFileAssetDto[];
  contracts: Array<{
    id: string;
    title: string;
    totalCents: string;
  }>;
  expenses: Array<{
    id: string;
    description: string;
    amountCents: string;
    status: string;
  }>;
  financialSummary: {
    contractedCents: string;
    receivedCents: string;
    expensesCents: string;
    marginCents: string;
  };
}
