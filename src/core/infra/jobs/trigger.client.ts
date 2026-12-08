import { tasks } from "@trigger.dev/sdk/v3";
import type { Prisma } from "@prisma/client";
import { getServerEnv } from "@/core/config/env";
import { prisma } from "@/core/db/prisma";
import { logger } from "@/core/infra/telemetry/logger";

export async function dispatchDurableJob<TPayload extends Record<string, unknown>>(params: {
  organizationId: string;
  jobName: string;
  idempotencyKey: string;
  payload: TPayload;
  ruleId?: string;
}): Promise<{ runId: string }> {
  getServerEnv();

  await prisma.automationExecutionLog.upsert({
    where: {
      idempotencyKey: params.idempotencyKey,
      organizationId: params.organizationId,
    },
    update: {},
    create: {
      organizationId: params.organizationId,
      ruleId: params.ruleId ?? null,
      jobName: params.jobName,
      idempotencyKey: params.idempotencyKey,
      status: "QUEUED",
      payloadJson: params.payload as Prisma.InputJsonValue,
    },
  });

  const handle = await tasks.trigger(
    params.jobName,
    { organizationId: params.organizationId, ...params.payload },
    { idempotencyKey: params.idempotencyKey },
  );

  logger.info("durable_job_dispatched", {
    jobName: params.jobName,
    runId: handle.id,
    organizationId: params.organizationId,
  });

  return { runId: handle.id };
}
