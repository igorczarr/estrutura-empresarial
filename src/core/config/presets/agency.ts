import type { NichePresetDefinition } from "./types";

export const AGENCY_PRESET: NichePresetDefinition = {
  id: "agency",
  label: "Agencia & Estudio de Servicos",
  description:
    "Configuracao padrao para agencias de marketing, comunicacao e servicos digitais recorrentes.",
  pipelineStages: [
    { name: "Novo Lead", slug: "novo-lead", position: 1, isWon: false, isLost: false, colorToken: "neutral" },
    { name: "Qualificacao", slug: "qualificacao", position: 2, isWon: false, isLost: false, colorToken: "info" },
    { name: "Diagnostico", slug: "diagnostico", position: 3, isWon: false, isLost: false, colorToken: "info" },
    { name: "Proposta Enviada", slug: "proposta-enviada", position: 4, isWon: false, isLost: false, colorToken: "warning" },
    { name: "Negociacao", slug: "negociacao", position: 5, isWon: false, isLost: false, colorToken: "warning" },
    { name: "Fechado Ganho", slug: "fechado-ganho", position: 6, isWon: true, isLost: false, colorToken: "positive" },
    { name: "Perdido", slug: "perdido", position: 7, isWon: false, isLost: true, colorToken: "danger" },
  ],
  financialCategories: [
    { name: "Mensalidade / Fee Recorrente", slug: "fee-recorrente", type: "INCOME" },
    { name: "Projeto Pontual", slug: "projeto-pontual", type: "INCOME" },
    { name: "Implantacao & Setup", slug: "implantacao-setup", type: "INCOME" },
    { name: "Equipe & Freelancers", slug: "equipe-freelancers", type: "EXPENSE" },
    { name: "Softwares & Infraestrutura", slug: "softwares-infra", type: "EXPENSE" },
    { name: "Midia & Producao", slug: "midia-producao", type: "EXPENSE" },
  ],
  services: [
    {
      name: "Gestao de Trafego & Performance",
      slug: "gestao-trafego",
      description: "Planejamento, operacao e otimizacao continua de campanhas de aquisicao.",
      defaultPriceCents: 350000,
      isRecurring: true,
    },
    {
      name: "Identidade Visual & Posicionamento",
      slug: "identidade-visual",
      description: "Construcao completa de sistema visual, manual de marca e ativos digitais.",
      defaultPriceCents: 680000,
      isRecurring: false,
    },
    {
      name: "Website Institucional & Conversao",
      slug: "website-institucional",
      description: "Arquitetura, copy, design e publicacao de pagina comercial de alta conversao.",
      defaultPriceCents: 540000,
      isRecurring: false,
    },
  ],
  projectTemplates: [
    {
      name: "Onboarding de Campanha Recorrente",
      description: "Fluxo padrao de entrada de cliente para gestao continua de performance.",
      serviceSlug: "gestao-trafego",
      tasks: [
        { title: "Reuniao de Kickoff e Briefing", description: "Validar metas, publico e acessos.", relativeDueDays: 2, position: 1 },
        { title: "Auditoria de Contas e Rastreamento", description: "Configurar pixels, tags e UTMs.", relativeDueDays: 5, position: 2 },
        { title: "Aprovacao de Criativos e Copy", description: "Validar pecas iniciais com cliente.", relativeDueDays: 9, position: 3 },
        { title: "Publicacao e Relatorio D+15", description: "Subir campanhas e revisar primeiros KPIs.", relativeDueDays: 15, position: 4 },
      ],
    },
  ],
  defaultLeadForm: {
    slug: "diagnostico-comercial",
    title: "Solicitar Diagnostico Comercial",
    description: "Conte sobre sua empresa para estruturarmos uma proposta sob medida.",
    defaultOrigin: "Linkpage / Site",
    fields: [
      { key: "name", label: "Nome completo", type: "text", required: true },
      { key: "email", label: "E-mail corporativo", type: "email", required: true },
      { key: "phone", label: "WhatsApp", type: "tel", required: true },
      { key: "companyName", label: "Empresa", type: "text", required: true },
      {
        key: "serviceInterest",
        label: "Principal necessidade",
        type: "select",
        required: true,
        options: ["Gestao de Trafego", "Identidade Visual", "Website Institucional", "Outro"],
      },
      { key: "notes", label: "Contexto atual", type: "textarea", required: false },
    ],
  },
};
