#!/usr/bin/env node
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const args = process.argv.slice(2);
function getArg(flag, fallback) {
  const idx = args.indexOf(flag);
  if (idx !== -1 && args[idx + 1]) return args[idx + 1];
  return fallback;
}

const slug = getArg("--slug", "cliente-demo");
const name = getArg("--name", "Cliente Demo");
const plan = getArg("--plan", "management");
const preset = getArg("--preset", "agency");
const primary = getArg("--primary", "#0F172A");

if (!/^[a-z0-9-]+$/.test(slug)) {
  console.error("[client:init] --slug deve conter apenas a-z, 0-9 e hifen.");
  process.exit(1);
}
if (!["essential", "management", "intelligence"].includes(plan)) {
  console.error("[client:init] --plan deve ser essential | management | intelligence.");
  process.exit(1);
}
if (!["agency", "consulting", "design-studio"].includes(preset)) {
  console.error("[client:init] --preset deve ser agency | consulting | design-studio.");
  process.exit(1);
}
if (!/^#[0-9a-fA-F]{6}$/.test(primary)) {
  console.error("[client:init] --primary deve ser hex #RRGGBB valido.");
  process.exit(1);
}

const brandPath = resolve("src/client/brand.config.ts");
const planPath = resolve("src/client/plan.config.ts");
const presetPath = resolve("src/client/preset.config.ts");

if (!existsSync(brandPath) || !existsSync(planPath) || !existsSync(presetPath)) {
  console.error("[client:init] Arquivos de configuracao em src/client/ nao encontrados.");
  process.exit(1);
}

let brandSrc = readFileSync(brandPath, "utf8");
brandSrc = brandSrc
  .replace(/clientSlug:\s*"[^"]+"/, `clientSlug: "${slug}"`)
  .replace(/commercialName:\s*"[^"]+"/, `commercialName: "${name}"`)
  .replace(/legalName:\s*"[^"]+"/, `legalName: "${name} Ltda."`)
  .replace(/primary:\s*"#[0-9a-fA-F]{3,6}"/, `primary: "${primary}"`);
writeFileSync(brandPath, brandSrc, "utf8");

let planSrc = readFileSync(planPath, "utf8");
planSrc = planSrc.replace(/plan:\s*"[^"]+"/, `plan: "${plan}"`);
writeFileSync(planPath, planSrc, "utf8");

let presetSrc = readFileSync(presetPath, "utf8");
presetSrc = presetSrc.replace(/parse\("[^"]+"\)/, `parse("${preset}")`);
writeFileSync(presetPath, presetSrc, "utf8");

console.log(`[client:init] Configuracao aplicada para "${name}" (${slug}).`);
console.log(`  - Plano: ${plan} | Preset: ${preset} | Cor primaria: ${primary}`);
console.log("Proximos passos:");
console.log("  1. Copie .env.example para .env e preencha credenciais reais.");
console.log("  2. Rode: npx prisma migrate deploy && npm run db:seed");
console.log("  3. Valide: npm run verify:fast");
