import { withAuthorizedContext } from "@/core/auth/guard";
import { hasPermission } from "@/core/auth/permissions";
import { hasModule } from "@/core/config/plans";
import { prisma } from "@/core/db/prisma";
import { serializeJson } from "@/core/http/json";
import { listProjectTemplates } from "@/core/modules/operations/project-templates.service";
import { listProjects } from "@/core/modules/operations/projects.service";
import { listServices } from "@/core/modules/operations/services.service";
import {
  listAssignableMembers,
  listTasks,
} from "@/core/modules/operations/tasks.service";
import { OperationsWorkspace } from "@/core/ui/modules/operations/operations-workspace";

export const dynamic = "force-dynamic";

export default async function OperacaoPage(props: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await props.searchParams;

  const data = await withAuthorizedContext(
    { module: "tasks_basic", permission: "tasks:read_assigned" },
    async (ctx) => {
      const canReadServices =
        hasModule(ctx.plan, "services", ctx.extraModules) &&
        hasPermission(ctx.role, "services:read");
      const canReadProjects =
        hasModule(ctx.plan, "projects", ctx.extraModules) &&
        hasPermission(ctx.role, "projects:read");
      const canWriteProjects =
        hasModule(ctx.plan, "projects", ctx.extraModules) &&
        hasPermission(ctx.role, "projects:write");
      const canAssignAll = hasPermission(ctx.role, "tasks:read_all");

      const [tasks, services, members, projects, templates, clients] =
        await Promise.all([
          listTasks(ctx),
          canReadServices ? listServices(ctx.organizationId) : Promise.resolve([]),
          canAssignAll
            ? listAssignableMembers(ctx.organizationId)
            : Promise.resolve([]),
          canReadProjects ? listProjects(ctx) : Promise.resolve([]),
          canReadProjects
            ? listProjectTemplates(ctx.organizationId)
            : Promise.resolve([]),
          canReadProjects
            ? prisma.client.findMany({
                where: { organizationId: ctx.organizationId, isActive: true },
                orderBy: { name: "asc" },
                select: { id: true, name: true },
              })
            : Promise.resolve([]),
        ]);

      return {
        tasks: serializeJson(tasks),
        services: serializeJson(services),
        members: serializeJson(members),
        projects: serializeJson(projects),
        templates: serializeJson(templates),
        clients: serializeJson(clients),
        canWriteTasks: hasPermission(ctx.role, "tasks:write"),
        canAssignAll,
        canReadServices,
        canWriteServices: hasPermission(ctx.role, "services:write"),
        canReadProjects,
        canWriteProjects,
      };
    },
  );

  const prefill =
    query.newProject === "1"
      ? {
          openProjectForm: true,
          clientId:
            typeof query.clientId === "string" ? query.clientId : undefined,
          title: typeof query.title === "string" ? query.title : undefined,
        }
      : undefined;

  return (
    <OperationsWorkspace
      tasks={data.tasks}
      services={data.services}
      members={data.members}
      projects={data.projects}
      templates={data.templates}
      clients={data.clients}
      canWriteTasks={data.canWriteTasks}
      canAssignAll={data.canAssignAll}
      canReadServices={data.canReadServices}
      canWriteServices={data.canWriteServices}
      canReadProjects={data.canReadProjects}
      canWriteProjects={data.canWriteProjects}
      prefill={prefill}
    />
  );
}
