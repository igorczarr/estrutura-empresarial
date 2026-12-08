import { z } from "zod";
import type { MemberRole } from "@/core/auth/permissions";
import { AppError } from "@/core/errors/app-error";

export const AssignableRoleSchema = z.enum([
  "OWNER",
  "ADMIN",
  "COMMERCIAL",
  "FINANCE",
  "OPERATIONS",
  "COLLABORATOR",
  "CLIENT_PORTAL",
]);
export type AssignableRole = z.infer<typeof AssignableRoleSchema>;

export const InviteMemberSchema = z
  .object({
    email: z.string().trim().email("E-mail invalido."),
    role: AssignableRoleSchema.default("COLLABORATOR"),
    clientId: z.string().trim().min(1).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.role === "CLIENT_PORTAL" && !data.clientId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["clientId"],
        message: "Selecione o cliente vinculado ao acesso do portal.",
      });
    }
    if (data.role !== "CLIENT_PORTAL" && data.clientId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["clientId"],
        message: "clientId so pode ser informado para o papel CLIENT_PORTAL.",
      });
    }
  });

export const UpdateMembershipSchema = z.object({
  role: AssignableRoleSchema.optional(),
  isActive: z.boolean().optional(),
  clientId: z.string().trim().min(1).nullable().optional(),
});

export function mapAppRoleToClerkInvitationRole(
  role: AssignableRole,
): "org:admin" | "org:member" {
  return role === "OWNER" || role === "ADMIN" ? "org:admin" : "org:member";
}

export function assertRoleMutationAllowed(params: {
  actorRole: MemberRole;
  targetCurrentRole: MemberRole;
  targetNextRole?: AssignableRole;
  targetCurrentActive: boolean;
  targetNextActive?: boolean;
  activeOwnerCount: number;
}): void {
  if (
    params.actorRole !== "OWNER" &&
    (params.targetCurrentRole === "OWNER" || params.targetNextRole === "OWNER")
  ) {
    throw new AppError(
      "FORBIDDEN",
      "Apenas um OWNER pode promover ou alterar outro OWNER.",
    );
  }

  const isCurrentlyActiveOwner =
    params.targetCurrentRole === "OWNER" && params.targetCurrentActive;
  const demotingOwner =
    params.targetNextRole !== undefined && params.targetNextRole !== "OWNER";
  const deactivatingOwner = params.targetNextActive === false;

  if (
    isCurrentlyActiveOwner &&
    params.activeOwnerCount <= 1 &&
    (demotingOwner || deactivatingOwner)
  ) {
    throw new AppError(
      "CONFLICT",
      "Nao e possivel rebaixar ou desativar o ultimo OWNER ativo da organizacao.",
    );
  }
}
