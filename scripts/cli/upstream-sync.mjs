#!/usr/bin/env node
import { spawnSync } from "node:child_process";

const dryRun = process.argv.includes("--dry-run");
const upstreamBranch = process.argv.find((a) => a.startsWith("--branch="))?.split("=")[1] ?? "upstream/main";

function run(cmd, args) {
  const res = spawnSync(cmd, args, { stdio: "inherit", shell: process.platform === "win32" });
  if (res.status !== 0) {
    process.exit(res.status ?? 1);
  }
}

function capture(cmd, args) {
  return spawnSync(cmd, args, { encoding: "utf8", shell: process.platform === "win32" });
}

const status = capture("git", ["status", "--porcelain"]);
if (status.status !== 0) {
  console.error("[upstream:sync] Repositorio git nao inicializado.");
  process.exit(1);
}
if (status.stdout.trim().length > 0) {
  console.error("[upstream:sync] Arvore git com alteracoes pendentes. Faca commit ou stash antes do sync.");
  process.exit(1);
}

console.log(`[upstream:sync] Verificando integridade do nucleo...`);
run("node", ["scripts/cli/verify-core-integrity.mjs"]);

if (dryRun) {
  console.log(`[upstream:sync] --dry-run ativo. Nenhuma alteracao aplicada (alvo: ${upstreamBranch}).`);
  process.exit(0);
}

console.log(`[upstream:sync] Buscando atualizacoes de ${upstreamBranch}...`);
run("git", ["fetch", "upstream"]);
run("git", ["merge", "--no-edit", upstreamBranch]);
run("npx", ["prisma", "migrate", "deploy"]);
run("npm", ["run", "verify:fast"]);
console.log("[upstream:sync] Sincronizacao concluida com sucesso.");
