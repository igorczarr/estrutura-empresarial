#!/usr/bin/env node
import { spawnSync } from "node:child_process";

const steps = [
  { name: "verify:core", cmd: "node", args: ["scripts/cli/verify-core-integrity.mjs"] },
  {
    name: "prisma:validate",
    cmd: "npx",
    args: ["prisma", "validate"],
    extraEnv: {
      DATABASE_URL:
        process.env.DATABASE_URL ??
        "postgresql://validate:validate@localhost:5432/validate",
    },
  },
  { name: "typecheck", cmd: "npx", args: ["tsc", "--noEmit"] },
  { name: "lint", cmd: "npm", args: ["run", "lint"] },
  { name: "test", cmd: "npm", args: ["run", "test"] },
  {
    name: "build",
    cmd: "npm",
    args: ["run", "build"],
    extraEnv: { SKIP_ENV_VALIDATION: "1" },
  },
];

for (const step of steps) {
  const started = Date.now();
  const res = spawnSync(step.cmd, step.args, {
    encoding: "utf8",
    shell: process.platform === "win32",
    env: { ...process.env, ...(step.extraEnv ?? {}) },
  });
  const elapsed = ((Date.now() - started) / 1000).toFixed(1);

  if (res.status !== 0) {
    console.error(`[FAIL] ${step.name} (${elapsed}s)`);
    const output = `${res.stdout ?? ""}\n${res.stderr ?? ""}`
      .trim()
      .split(/\r?\n/)
      .slice(-20)
      .join("\n");
    console.error(output);
    process.exit(res.status ?? 1);
  }
  console.log(`[PASS] ${step.name} (${elapsed}s)`);
}

console.log("[verify:fast] Todas as verificacoes passaram.");
