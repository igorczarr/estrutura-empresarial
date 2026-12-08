import type { NichePresetDefinition } from "./types";

export const CONSULTING_PRESET: NichePresetDefinition = {
  id: "consulting",
  label: "Consultoria Empresarial",
  description:
    "Configuracao orientada a diagnosticos, projetos consultivos por fases e acompanhamento de entregas.",
  pipelineStages: [
    { name: "Contato Inicial", slug: "contato-inicial", position: 1, isWon: false, isLost: false, colorToken: "neutral" },
    { name: "Reuniao de Descoberta", slug: "descoberta", position: 2, isWon: false, isLost: false, colorToken: "info" },
    { name: "Diagnostico Tecnico", slug: "diagnostico-tecnico", position: 3, isWon: false, isLost: false, colorToken: "info" },
    { name: "Proposta Comercial", slug: "proposta-comercial", position: 4, isWon: false, isLost: false, colorToken: "warning" },
    { name: "Contrato Fechado", slug: "contrato-fechado", position: 5, isWon: true, isLost: false, colorToken: "positive" },
    { name: "Declinado", slug: "declinado", position: 6, isWon: false, isLost: true, colorToken: "danger" },
  ],
  financialCategories: [
    { name: "Honorarios de Consultoria", slug: "honorarios-consultoria", type: "INCOME" },
    { name: "Diagnostico Inicial", slug: "diagnostico-inicial", type: "INCOME" },
    { name: "Consultores Associados", slug: "consultores-associados", type: "EXPENSE" },
    { name: "Despesas Operacionais", slug: "despesas-operacionais", type: "EXPENSE" },
  ],
  services: [
    {
      name: "Diagnostico & Reestruturacao Operacional",
      slug: "diagnostico-operacional",
      description: "Mapeamento completo de processos, gargalos e plano de acao em 30 dias.",
      defaultPriceCents: 850000,
      isRecurring: false,
    },
    {
      name: "Acompanhamento Executivo Mensal",
      slug: "acompanhamento-mensal",
      description: "Comite quinzenal de indicadores, metas e governanca de processos.",
      defaultPriceCents: 480000,
      isRecurring: true,
    },
  ],
  projectTemplates: [
    {
      name: "Ciclo de Consultoria 90 Dias",
      description: "Estrutura padrao de diagnostico, plano de acao e implantacao assistida.",
      serviceSlug: "diagnostico-operacional",
      tasks: [
        { title: "Coleta de Dados e Entrevistas", description: "Levantar processos atuais da equipe.", relativeDueDays: 7, position: 1 },
        { title: "Entrega do Mapa de Gargalos", description: "Apresentar diagnostico a diretoria.", relativeDueDays: 14, position: 2 },
        { title: "Implantacao dos Novos Fluxos", description: "Treinar lideres e ativar rotinas.", relativeDueDays: 45, position: 3 },
        { title: "Revisao de Indicadores", description: "Comparar baseline inicial vs atual.", relativeDueDays: 90, position: 4 },
      ],
    },
  ],
  defaultLeadForm: {
    slug: "agendar-diagnostico",
    title: "Agendar Diagnostico Empresarial",
    description: "Preencha os dados da sua operacao para avaliarmos o melhor formato de projeto.",
    defaultOrigin: "Portal Institucional",
    fields: [
      { key: "name", label: "Nome do responsavel", type: "text", required: true },
      { key: "email", label: "E-mail", type: "email", required: true },
      { key: "phone", label: "Telefone / WhatsApp", type: "tel", required: true },
      { key: "companyName", label: "Empresa", type: "text", required: true },
      { key: "notes", label: "Principal desafio atual", type: "textarea", required: true },
    ],
  },
};
