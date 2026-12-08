import { z } from "zod";

export const CORE_VERSION = "0.1.0";

const optionalPlanOverride = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z.enum(["essential", "management", "intelligence"]).optional(),
);

const optionalNonEmpty = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z.string().min(1).optional(),
);

export const ServerEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL e obrigatoria"),
  NEXT_PUBLIC_APP_URL: z.string().url("NEXT_PUBLIC_APP_URL deve ser uma URL valida"),
  CLIENT_PLAN_OVERRIDE: optionalPlanOverride,

  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: z
    .string()
    .min(1, "NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY e obrigatoria"),
  CLERK_SECRET_KEY: z.string().min(1, "CLERK_SECRET_KEY e obrigatoria"),
  CLERK_WEBHOOK_SIGNING_SECRET: z
    .string()
    .min(1, "CLERK_WEBHOOK_SIGNING_SECRET e obrigatoria"),

  RESEND_API_KEY: z.string().min(1, "RESEND_API_KEY e obrigatoria"),
  EMAIL_FROM: z.string().min(3, "EMAIL_FROM e obrigatoria"),

  R2_ACCOUNT_ID: z.string().min(1, "R2_ACCOUNT_ID e obrigatoria"),
  R2_ACCESS_KEY_ID: z.string().min(1, "R2_ACCESS_KEY_ID e obrigatoria"),
  R2_SECRET_ACCESS_KEY: z.string().min(1, "R2_SECRET_ACCESS_KEY e obrigatoria"),
  R2_BUCKET_NAME: z.string().min(1, "R2_BUCKET_NAME e obrigatoria"),

  TRIGGER_SECRET_KEY: z.string().min(1, "TRIGGER_SECRET_KEY e obrigatoria"),
  TRIGGER_PROJECT_REF: z.string().min(1, "TRIGGER_PROJECT_REF e obrigatoria"),

  SENTRY_DSN: z.string().url("SENTRY_DSN deve ser uma URL valida"),
  NEXT_PUBLIC_SENTRY_DSN: z
    .string()
    .url("NEXT_PUBLIC_SENTRY_DSN deve ser uma URL valida"),
  SENTRY_AUTH_TOKEN: optionalNonEmpty,
});

export type ServerEnv = z.infer<typeof ServerEnvSchema>;

let cachedEnv: ServerEnv | null = null;

export function isEnvValidationSkipped(): boolean {
  return (
    process.env.SKIP_ENV_VALIDATION === "1" &&
    process.env.NODE_ENV !== "production"
  );
}

export function getServerEnv(): ServerEnv {
  if (cachedEnv) {
    return cachedEnv;
  }

  const parsed = ServerEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const missing = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(
      `[Estrutura Empresarial] Configuracao de ambiente invalida. Preencha o .env corretamente: ${missing}`,
    );
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}

export function resetServerEnvCache(): void {
  cachedEnv = null;
}
