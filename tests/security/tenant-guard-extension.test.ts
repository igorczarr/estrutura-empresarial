import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PrismaClient } from "@prisma/client";
import { describe, expect, it } from "vitest";
import {
  TENANT_SCOPED_MODELS,
  assertTenantQueryScoped,
  createTenantGuardedPrismaClient,
} from "@/core/db/tenant-guard-extension";

function extractTenantModelsFromSchema(): string[] {
  const schemaPath = join(process.cwd(), "prisma", "schema.prisma");
  const content = readFileSync(schemaPath, "utf8");
  const modelRegex = /model\s+([A-Za-z0-9_]+)\s*\{([\s\S]*?)^\}/gm;
  const models: string[] = [];

  for (const match of content.matchAll(modelRegex)) {
    const modelName = match[1];
    const body = match[2];
    if (modelName && body && /^\s*organizationId\s+String\b/m.test(body)) {
      models.push(modelName);
    }
  }
  return models.sort();
}

describe("Prisma Client Extension: Multi-Tenant Organization Guard", () => {
  it("cobre exatamente todos os modelos com organizationId em prisma/schema.prisma", () => {
    const schemaTenantModels = extractTenantModelsFromSchema();
    const configuredModels = Array.from(TENANT_SCOPED_MODELS).sort();
    expect(configuredModels).toEqual(schemaTenantModels);
    expect(configuredModels.length).toBeGreaterThanOrEqual(26);
  });

  it("bloqueia queries de leitura, alteracao e criacao sem organizationId", () => {
    const blockedCases: Array<[string, string, unknown]> = [
      ["Lead", "findMany", {}],
      ["Lead", "findFirst", { where: { email: "a@b.com" } }],
      ["Contract", "findUnique", { where: { id: "ctr_1" } }],
      ["Contract", "findMany", { where: { organizationId: "" } }],
      ["Task", "count", { where: { status: "TODO" } }],
      ["ReceivableInstallment", "aggregate", { where: {} }],
      ["Client", "update", { where: { id: "cli_1" }, data: { name: "X" } }],
      ["Client", "updateMany", { where: { isActive: true }, data: { isActive: false } }],
      ["Task", "delete", { where: { id: "tsk_1" } }],
      ["Task", "deleteMany", { where: {} }],
      ["Lead", "create", { data: { name: "Sem Org" } }],
      [
        "ReceivableInstallment",
        "createMany",
        {
          data: [
            { organizationId: "org_A", amountCents: 100n },
            { amountCents: 200n },
          ],
        },
      ],
      [
        "FormDefinition",
        "upsert",
        {
          where: { id: "frm_1" },
          create: { organizationId: "org_A", slug: "s", title: "T", schemaJson: {} },
          update: {},
        },
      ],
      [
        "FormDefinition",
        "upsert",
        {
          where: { organizationId_slug: { organizationId: "org_A", slug: "s" } },
          create: { slug: "s", title: "T", schemaJson: {} },
          update: {},
        },
      ],
    ];

    for (const [model, op, args] of blockedCases) {
      expect(
        () => assertTenantQueryScoped(model, op, args),
        `Esperava bloqueio em ${model}.${op}`,
      ).toThrow(/Query multi-tenant bloqueada/);
    }
  });

  it("permite queries validas com organizationId, chave composta, AND ou modelos globais", () => {
    expect(() =>
      assertTenantQueryScoped("Lead", "findMany", {
        where: { organizationId: "org_A" },
      }),
    ).not.toThrow();

    expect(() =>
      assertTenantQueryScoped("FormDefinition", "findUnique", {
        where: { organizationId_slug: { organizationId: "org_A", slug: "contato" } },
      }),
    ).not.toThrow();

    expect(() =>
      assertTenantQueryScoped("Client", "findMany", {
        where: { AND: [{ organizationId: "org_A" }, { isActive: true }] },
      }),
    ).not.toThrow();

    expect(() =>
      assertTenantQueryScoped("Membership", "findFirst", {
        where: {
          isActive: true,
          organization: { clerkOrgId: "org_clerk_1", isActive: true },
        },
      }),
    ).not.toThrow();

    expect(() =>
      assertTenantQueryScoped("Lead", "create", {
        data: { organizationId: "org_A", name: "Lead Seguro" },
      }),
    ).not.toThrow();

    expect(() =>
      assertTenantQueryScoped("Organization", "findUnique", {
        where: { slug: "estrutura-empresarial" },
      }),
    ).not.toThrow();

    expect(() =>
      assertTenantQueryScoped("User", "findUnique", {
        where: { clerkUserId: "user_1" },
      }),
    ).not.toThrow();
  });

  it("extension acoplada no PrismaClient intercepta e lanca FORBIDDEN antes de ir ao banco", async () => {
    const guarded = createTenantGuardedPrismaClient(new PrismaClient());

    await expect(guarded.lead.findMany()).rejects.toMatchObject({
      code: "FORBIDDEN",
    });

    await expect(
      guarded.contract.update({
        where: { id: "ctr_1" },
        data: { title: "Sem tenant" },
      }),
    ).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
  });
});
