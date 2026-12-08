import { z } from "zod";

export const PortalCommentSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, "Escreva uma mensagem antes de enviar.")
    .max(2000, "Mensagem excede o limite de 2000 caracteres."),
});

export const PortalApprovalSchema = z
  .object({
    decision: z.enum(["APPROVE", "REQUEST_REVISION"]),
    note: z.string().trim().max(2000).optional(),
  })
  .superRefine((data, ctx) => {
    if (
      data.decision === "REQUEST_REVISION" &&
      (!data.note || data.note.length < 5)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["note"],
        message: "Descreva os ajustes desejados com pelo menos 5 caracteres.",
      });
    }
  });
