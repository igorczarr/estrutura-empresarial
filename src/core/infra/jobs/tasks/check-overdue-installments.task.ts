import { schedules } from "@trigger.dev/sdk/v3";
import { prisma } from "@/core/db/prisma";
import { runOverdueInstallmentsCheckForOrg } from "@/core/modules/automations/automation-runner.service";

export const checkOverdueInstallmentsTask = schedules.task({
  id: "check-overdue-installments",
  cron: "0 11 * * *",
  run: async () => {
    const orgs = await prisma.organization.findMany({
      where: { isActive: true },
      select: { id: true },
    });

    const results = [];
    for (const org of orgs) {
      results.push(await runOverdueInstallmentsCheckForOrg(org.id));
    }

    return {
      processedOrganizations: orgs.length,
      results,
    };
  },
});
