import { describe, expect, it } from "vitest";
import {
  validateDynamicSubmission,
  type FormFieldDefinition,
} from "@/core/modules/forms/form-schema";

const SAMPLE_FIELDS: FormFieldDefinition[] = [
  { key: "name", label: "Nome completo", type: "text", required: true },
  { key: "email", label: "E-mail", type: "email", required: true },
  { key: "companyName", label: "Empresa", type: "text", required: false },
  {
    key: "serviceInterest",
    label: "Interesse",
    type: "select",
    required: true,
    options: ["Trafego", "Website"],
  },
  { key: "budget", label: "Verba", type: "number", required: false },
];

describe("Dynamic Form Validation & Lead Extraction", () => {
  it("normaliza campos padrao do Lead e separa campos extras em customValues", () => {
    const result = validateDynamicSubmission(SAMPLE_FIELDS, {
      name: "  Maria Silva  ",
      email: "maria@acme.com.br",
      companyName: "Acme Ltda",
      serviceInterest: "Trafego",
      budget: "5000",
    });

    expect(result.lead).toEqual({
      name: "Maria Silva",
      email: "maria@acme.com.br",
      phone: null,
      companyName: "Acme Ltda",
      notes: null,
    });
    expect(result.customValues).toEqual({
      serviceInterest: "Trafego",
      budget: "5000",
    });
  });

  it("rejeita campos obrigatorios ausentes, e-mail invalido e opcao fora da lista", () => {
    expect(() =>
      validateDynamicSubmission(SAMPLE_FIELDS, {
        name: "",
        email: "invalido",
        serviceInterest: "OpcaoInexistente",
      }),
    ).toThrow(/Verifique os campos obrigatorios/);
  });
});
