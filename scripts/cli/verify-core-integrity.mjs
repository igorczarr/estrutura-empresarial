#!/usr/bin/env node
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();
const CORE_DIR = join(ROOT, "src", "core");
const SCAN_DIRS = [join(ROOT, "src"), join(ROOT, "prisma"), join(ROOT, "scripts")];

const FORBIDDEN_CLIENT_IMPORT = /from\s+["'](@\/client\/|(?:\.\.\/)+client\/)/;
const SECRET_PATTERNS = [
  /sk_live_[A-Za-z0-9]{16,}/,
  /pk_live_[A-Za-z0-9]{16,}/,
  /\bre_[A-Za-z0-9_]{20,}\b/,
  /tr_prod_[A-Za-z0-9_]{16,}/,
  /-----BEGIN (?:RSA |EC )?PRIVATE KEY-----/,
  /whsec_[A-Za-z0-9+/=]{20,}/,
];

function walk(dir, exts) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) {
      out.push(...walk(full, exts));
    } else if (exts.some((ext) => full.endsWith(ext))) {
      out.push(full);
    }
  }
  return out;
}

const errors = [];
const warnings = [];

for (const file of walk(CORE_DIR, [".ts", ".tsx"])) {
  const content = readFileSync(file, "utf8");
  const rel = relative(ROOT, file).replace(/\\/g, "/");
  if (FORBIDDEN_CLIENT_IMPORT.test(content)) {
    errors.push(`Fronteira violada em ${rel}: importe apenas '@/client'.`);
  }
  const lines = content.split(/\r?\n/).length;
  if (lines > 300) {
    warnings.push(`Modularidade: ${rel} possui ${lines} linhas (alvo <= 300).`);
  }
}

for (const dir of SCAN_DIRS) {
  for (const file of walk(dir, [".ts", ".tsx", ".mjs", ".prisma"])) {
    const rel = relative(ROOT, file).replace(/\\/g, "/");
    if (rel === "scripts/cli/verify-core-integrity.mjs") continue;
    const content = readFileSync(file, "utf8");
    for (const pattern of SECRET_PATTERNS) {
      if (pattern.test(content)) {
        errors.push(`Possivel segredo hardcoded detectado em ${rel}.`);
      }
    }
  }
}

if (warnings.length > 0) {
  for (const w of warnings) console.warn(`[WARN] ${w}`);
}

if (errors.length > 0) {
  for (const e of errors) console.error(`[ERROR] ${e}`);
  process.exit(1);
}

console.log("[verify:core] Fronteira core/client e scan de segredos OK.");
