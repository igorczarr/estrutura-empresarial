import type { NichePresetDefinition } from "./types";

export const DESIGN_STUDIO_PRESET: NichePresetDefinition = {
  id: "design-studio",
  label: "Estudio de Design & Criacao",
  description:
    "Configuracao especializada em briefings criativos, rodadas de revisao, aprovacoes e entrega de ativos.",
  pipelineStages: [
    { name: "Briefing Recebido", slug: "briefing-recebido", position: 1, isWon: false, isLost: false, colorToken: "neutral" },
    { name: "Alinhamento de Escopo", slug: "alinhamento-escopo", position: 2, isWon: false, isLost: false, colorToken: "info" },
    { name: "Orcamento Enviado", slug: "orcamento-enviado", position: 3, isWon: false, isLost: false, colorToken: "warning" },
    { name: "Aprovado", slug: "aprovado", position: 4, isWon: true, isLost: false, colorToken: "positive" },
    { name: "Nao Fechado", slug: "nao-fechado", position: 5, isWon: false, isLost: true, colorToken: "danger" },
  ],
  financialCategories: [
    { name: "Projetos de Identidade & Marca", slug: "projetos-marca", type: "INCOME" },
    { name: "Producao & Materiais", slug: "producao-materiais", type: "INCOME" },
    { name: "Terceirizacao Criativa", slug: "terceirizacao-criativa", type: "EXPENSE" },
    { name: "Licencas & Fontes", slug: "licencas-fontes", type: "EXPENSE" },
  ],
  services: [
    {
      name: "Sistema de Identidade Visual",
      slug: "sistema-identidade-visual",
      description: "Estrategia visual, logotipo, paleta, tipografia e aplicacoes.",
      defaultPriceCents: 750000,
      isRecurring: false,
    },
    {
      name: "Direcao de Arte & Design Mensal",
      slug: "direcao-arte-mensal",
      description: "Pacote recorrente de demandas visuais e desdobramentos de campanha.",
      defaultPriceCents: 420000,
      isRecurring: true,
    },
  ],
  projectTemplates: [
    {
      name: "Projeto Completo de Identidade Visual",
      description: "Do briefing criativo a aprovacao final e entrega do pacote de arquivos.",
      serviceSlug: "sistema-identidade-visual",
      tasks: [
        { title: "Imersao & Briefing Criativo", description: "Consolidar referencias e posicionamento.", relativeDueDays: 3, position: 1 },
        { title: "Apresentacao de Conceito Visual", description: "Mostrar rotas criativas ao cliente.", relativeDueDays: 12, position: 2 },
        { title: "Rodada de Refinamento", description: "Aplicar ajustes aprovados.", relativeDueDays: 18, position: 3 },
        { title: "Entrega de Arquivos & Brandbook", description: "Disponibilizar pacote final.", relativeDueDays: 24, position: 4 },
      ],
    },
  ],
  defaultLeadForm: {
    slug: "briefing-criativo",
    title: "Enviar Briefing de Projeto",
    description: "Compartilhe detalhes do projeto para prepararmos sua proposta criativa.",
    defaultOrigin: "Portfolio / Linkpage",
    fields: [
      { key: "name", label: "Seu nome", type: "text", required: true },
      { key: "email", label: "E-mail", type: "email", required: true },
      { key: "phone", label: "WhatsApp", type: "tel", required: true },
      { key: "companyName", label: "Marca / Empresa", type: "text", required: true },
      { key: "notes", label: "Descreva o projeto e prazo ideal", type: "textarea", required: true },
    ],
  },
};
