import { withAuthorizedContext } from "@/core/auth/guard";
import { hasPermission } from "@/core/auth/permissions";
import { serializeJson } from "@/core/http/json";
import {
  extractFormFields,
  listForms,
  listFormSubmissions,
} from "@/core/modules/forms/forms.service";
import { FormsManager } from "@/core/ui/modules/forms/forms-manager";

export const dynamic = "force-dynamic";

export default async function FormulariosPage() {
  const data = await withAuthorizedContext(
    { module: "forms", permission: "forms:read" },
    async (ctx) => {
      const [forms, submissions] = await Promise.all([
        listForms(ctx.organizationId),
        listFormSubmissions(ctx.organizationId),
      ]);
      return {
        canWrite: hasPermission(ctx.role, "forms:write"),
        quotaLimit: ctx.quotas.forms,
        forms: forms.map((f) => ({
          id: f.id,
          slug: f.slug,
          title: f.title,
          description: f.description,
          defaultOrigin: f.defaultOrigin,
          isActive: f.isActive,
          fields: extractFormFields(f.schemaJson),
          submissionsCount: f._count.submissions,
        })),
        submissions: submissions.map((s) => ({
          id: s.id,
          createdAt: s.createdAt.toISOString(),
          originSource: s.originSource,
          formTitle: s.form.title,
          leadId: s.lead?.id ?? null,
          leadName: s.lead?.name ?? null,
          leadEmail: s.lead?.email ?? null,
          payloadJson: serializeJson(
            (s.payloadJson ?? {}) as Record<string, unknown>,
          ),
        })),
      };
    },
  );

  return (
    <FormsManager
      initialForms={data.forms}
      initialSubmissions={data.submissions}
      quotaLimit={data.quotaLimit}
      canWrite={data.canWrite}
    />
  );
}
