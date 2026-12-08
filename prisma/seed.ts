import { Prisma, PrismaClient } from "@prisma/client";
import { clientManifest } from "../src/client";
import { getNichePreset } from "../src/core/config/presets";

const prisma = new PrismaClient();

export async function seedOrganizationFromPreset(
  organizationId: string,
  presetId = clientManifest.presetId,
): Promise<void> {
  const preset = getNichePreset(presetId);

  await prisma.organizationSettings.upsert({
    where: { organizationId },
    update: {},
    create: {
      organizationId,
      timezone: "America/Sao_Paulo",
      currency: "BRL",
      metadataJson: { seededPreset: preset.id },
    },
  });

  for (const stage of preset.pipelineStages) {
    await prisma.pipelineStage.upsert({
      where: { organizationId_slug: { organizationId, slug: stage.slug } },
      update: {
        name: stage.name,
        position: stage.position,
        isWon: stage.isWon,
        isLost: stage.isLost,
        colorToken: stage.colorToken,
      },
      create: {
        organizationId,
        name: stage.name,
        slug: stage.slug,
        position: stage.position,
        isWon: stage.isWon,
        isLost: stage.isLost,
        colorToken: stage.colorToken,
      },
    });
  }

  for (const cat of preset.financialCategories) {
    await prisma.financialCategory.upsert({
      where: { organizationId_slug: { organizationId, slug: cat.slug } },
      update: { name: cat.name, type: cat.type },
      create: { organizationId, name: cat.name, slug: cat.slug, type: cat.type },
    });
  }

  const serviceBySlug = new Map<string, string>();
  for (const svc of preset.services) {
    const saved = await prisma.serviceCatalog.upsert({
      where: { organizationId_slug: { organizationId, slug: svc.slug } },
      update: {
        name: svc.name,
        description: svc.description,
        defaultPriceCents: BigInt(svc.defaultPriceCents),
        isRecurring: svc.isRecurring,
      },
      create: {
        organizationId,
        name: svc.name,
        slug: svc.slug,
        description: svc.description,
        defaultPriceCents: BigInt(svc.defaultPriceCents),
        isRecurring: svc.isRecurring,
      },
    });
    serviceBySlug.set(svc.slug, saved.id);
  }

  for (const tpl of preset.projectTemplates) {
    const existing = await prisma.projectTemplate.findFirst({
      where: { organizationId, name: tpl.name },
    });
    if (!existing) {
      await prisma.projectTemplate.create({
        data: {
          organizationId,
          name: tpl.name,
          description: tpl.description,
          serviceId: serviceBySlug.get(tpl.serviceSlug) ?? null,
          tasks: {
            create: tpl.tasks.map((task) => ({
              title: task.title,
              description: task.description,
              relativeDueDays: task.relativeDueDays,
              position: task.position,
            })),
          },
        },
      });
    }
  }

  await prisma.formDefinition.upsert({
    where: {
      organizationId_slug: {
        organizationId,
        slug: preset.defaultLeadForm.slug,
      },
    },
    update: {},
    create: {
      organizationId,
      slug: preset.defaultLeadForm.slug,
      title: preset.defaultLeadForm.title,
      description: preset.defaultLeadForm.description,
      defaultOrigin: preset.defaultLeadForm.defaultOrigin,
      schemaJson: JSON.parse(
        JSON.stringify({ fields: preset.defaultLeadForm.fields }),
      ) as Prisma.InputJsonValue,
    },
  });
}

async function main(): Promise<void> {
  const slug = clientManifest.brand.clientSlug;
  const org = await prisma.organization.upsert({
    where: { slug },
    update: { name: clientManifest.brand.commercialName },
    create: {
      clerkOrgId: `pending_clerk_${slug}`,
      slug,
      name: clientManifest.brand.commercialName,
    },
  });

  await seedOrganizationFromPreset(org.id, clientManifest.presetId);
  console.log(
    `[seed] Organizacao "${org.name}" (${org.slug}) populada com preset "${clientManifest.presetId}".`,
  );
}

main()
  .catch((error) => {
    console.error("[seed] Falha:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
