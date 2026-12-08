import { notFound } from "next/navigation";
import { withAuthorizedContext } from "@/core/auth/guard";
import { hasPermission } from "@/core/auth/permissions";
import { AppError } from "@/core/errors/app-error";
import { serializeJson } from "@/core/http/json";
import { getProjectDetail } from "@/core/modules/operations/projects.service";
import { listAssignableMembers } from "@/core/modules/operations/tasks.service";
import { ProjectDetailView } from "@/core/ui/modules/operations/project-detail-view";

export const dynamic = "force-dynamic";

export default async function ProjetoDetailPage(props: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await props.params;

  const data = await withAuthorizedContext(
    { module: "projects", permission: "projects:read" },
    async (ctx) => {
      try {
        const canAssignAll = hasPermission(ctx.role, "tasks:read_all");
        const [project, members] = await Promise.all([
          getProjectDetail(ctx, id),
          canAssignAll
            ? listAssignableMembers(ctx.organizationId)
            : Promise.resolve([]),
        ]);
        return {
          project: serializeJson(project),
          members: serializeJson(members),
          canWriteProject: hasPermission(ctx.role, "projects:write"),
          canWriteTasks: hasPermission(ctx.role, "tasks:write"),
          canUploadFiles: hasPermission(ctx.role, "files:upload"),
        };
      } catch (error) {
        if (error instanceof AppError && error.code === "NOT_FOUND") {
          return null;
        }
        throw error;
      }
    },
  );

  if (!data) {
    notFound();
  }

  return (
    <ProjectDetailView
      project={data.project}
      members={data.members}
      canWriteProject={data.canWriteProject}
      canWriteTasks={data.canWriteTasks}
      canUploadFiles={data.canUploadFiles}
    />
  );
}
