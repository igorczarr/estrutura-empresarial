import type { AuthContext } from "@/core/auth/context";
import { prisma } from "@/core/db/prisma";
import { AppError } from "@/core/errors/app-error";
import { effectiveInstallmentStatus } from "@/core/modules/finance/installment-status";
import {
  assertPortalClientId,
  createPortalComment,
  decidePortalProjectApproval,
} from "./portal-actions.service";

export {
  assertPortalClientId,
  createPortalComment,
  decidePortalProjectApproval,
};

export async function getPortalOverview(ctx: AuthContext, now = new Date()) {
  const clientId = assertPortalClientId(ctx);

  const [client, projects, contracts] = await Promise.all([
    prisma.client.findFirst({
      where: { id: clientId, organizationId: ctx.organizationId },
      select: { id: true, name: true, tradeName: true, email: true },
    }),
    prisma.project.findMany({
      where: { organizationId: ctx.organizationId, clientId },
      orderBy: [{ updatedAt: "desc" }],
      include: {
        service: { select: { name: true } },
        tasks: {
          where: { organizationId: ctx.organizationId },
          select: { status: true },
        },
      },
    }),
    prisma.contract.findMany({
      where: { organizationId: ctx.organizationId, clientId },
      orderBy: { createdAt: "desc" },
      include: {
        installments: {
          where: {
            organizationId: ctx.organizationId,
            status: { not: "CANCELED" },
          },
          orderBy: { dueDate: "asc" },
        },
      },
    }),
  ]);

  if (!client) {
    throw new AppError("NOT_FOUND", "Cadastro do cliente nao encontrado.");
  }

  let totalContractedCents = 0n;
  let totalPaidCents = 0n;
  let totalOpenCents = 0n;
  let totalOverdueCents = 0n;

  const contractSummaries = contracts.map((contract) => {
    totalContractedCents += contract.totalCents;
    const installments = contract.installments.map((inst) => {
      const effectiveStatus = effectiveInstallmentStatus(inst, now);
      const openCents =
        inst.amountCents > inst.paidCents
          ? inst.amountCents - inst.paidCents
          : 0n;
      totalPaidCents += inst.paidCents;
      if (effectiveStatus !== "PAID") {
        totalOpenCents += openCents;
      }
      if (effectiveStatus === "OVERDUE") {
        totalOverdueCents += openCents;
      }
      return {
        id: inst.id,
        installmentNumber: inst.installmentNumber,
        dueDate: inst.dueDate,
        amountCents: inst.amountCents,
        paidCents: inst.paidCents,
        openCents,
        status: effectiveStatus,
      };
    });

    return {
      id: contract.id,
      title: contract.title,
      totalCents: contract.totalCents,
      signedAt: contract.signedAt,
      installments,
    };
  });

  return {
    client,
    projects: projects.map((project) => {
      const totalTasks = project.tasks.length;
      const doneTasks = project.tasks.filter((t) => t.status === "DONE").length;
      return {
        id: project.id,
        name: project.name,
        status: project.status,
        serviceName: project.service?.name ?? null,
        startDate: project.startDate,
        dueDate: project.dueDate,
        completedAt: project.completedAt,
        taskSummary: {
          total: totalTasks,
          done: doneTasks,
        },
      };
    }),
    financeSummary: {
      totalContractedCents,
      totalPaidCents,
      totalOpenCents,
      totalOverdueCents,
    },
    contracts: contractSummaries,
  };
}

export async function getPortalProjectDetail(
  ctx: AuthContext,
  projectId: string,
) {
  const clientId = assertPortalClientId(ctx);

  const project = await prisma.project.findFirst({
    where: {
      id: projectId,
      organizationId: ctx.organizationId,
      clientId,
    },
    include: {
      client: { select: { id: true, name: true } },
      service: { select: { name: true } },
      owner: { select: { name: true } },
      tasks: {
        where: { organizationId: ctx.organizationId, parentTaskId: null },
        orderBy: [{ position: "asc" }, { createdAt: "asc" }],
        select: {
          id: true,
          title: true,
          status: true,
          dueDate: true,
        },
      },
      comments: {
        where: { organizationId: ctx.organizationId, isClientVisible: true },
        orderBy: { createdAt: "desc" },
        include: { author: { select: { id: true, name: true } } },
      },
    },
  });

  if (!project) {
    throw new AppError("NOT_FOUND", "Projeto nao encontrado no portal.");
  }

  const fileAssets = await prisma.fileAsset.findMany({
    where: {
      organizationId: ctx.organizationId,
      entityType: "project",
      entityId: project.id,
      isClientVisible: true,
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      fileName: true,
      mimeType: true,
      sizeBytes: true,
      createdAt: true,
      uploadedBy: { select: { name: true } },
    },
  });

  return {
    id: project.id,
    name: project.name,
    status: project.status,
    startDate: project.startDate,
    dueDate: project.dueDate,
    completedAt: project.completedAt,
    client: project.client,
    serviceName: project.service?.name ?? null,
    ownerName: project.owner?.name ?? null,
    tasks: project.tasks,
    comments: project.comments,
    fileAssets,
  };
}
