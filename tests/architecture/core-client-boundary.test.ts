import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

function collectSourceFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    const stat = statSync(fullPath);
    if (stat.isDirectory()) {
      results.push(...collectSourceFiles(fullPath));
    } else if (fullPath.endsWith(".ts") || fullPath.endsWith(".tsx")) {
      results.push(fullPath);
    }
  }
  return results;
}

describe("Architecture Boundary: src/core vs src/client", () => {
  it("nenhum modulo em src/core importa arquivos internos de src/client", () => {
    const coreDir = join(process.cwd(), "src", "core");
    const files = collectSourceFiles(coreDir);
    const forbiddenPattern = /from\s+["'](@\/client\/|(?:\.\.\/)+client\/)/;

    const violations: string[] = [];
    for (const file of files) {
      const content = readFileSync(file, "utf8");
      if (forbiddenPattern.test(content)) {
        violations.push(relative(process.cwd(), file));
      }
    }

    expect(violations).toEqual([]);
  });
});
