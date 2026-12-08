import { after } from "next/server";
import { logger } from "@/core/infra/telemetry/logger";

/**
 * Agenda tarefa pos-resposta via `after()` de `next/server` para evitar
 * encerramento prematuro em runtimes serverless, com fallback seguro em CLI/testes.
 */
export function runAfterResponse(task: () => Promise<void>): void {
  const execute = async () => {
    try {
      await task();
    } catch (error) {
      logger.warn("after_response_task_failed", {
        reason: error instanceof Error ? error.message : "unknown_error",
      });
    }
  };

  try {
    after(execute);
  } catch {
    void execute();
  }
}
