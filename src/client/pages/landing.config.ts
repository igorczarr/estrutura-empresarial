export interface LandingSectionConfig {
  slug: string;
  eyebrow: string;
  headline: string;
  subheadline: string;
  primaryCtaLabel: string;
  primaryCtaHref: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
  metrics?: ReadonlyArray<{
    value: string;
    label: string;
  }>;
  pillars: ReadonlyArray<{
    title: string;
    description: string;
  }>;
  offerings?: ReadonlyArray<{
    title: string;
    summary: string;
    highlights: readonly string[];
  }>;
  faq?: ReadonlyArray<{
    question: string;
    answer: string;
  }>;
  embeddedFormSlug?: string;
  finalCta?: {
    headline: string;
    description: string;
    buttonLabel: string;
    buttonHref: string;
  };
}

export const landingConfig: LandingSectionConfig = {
  slug: "principal",
  eyebrow: "Agencia orientada a processos",
  headline:
    "Transformamos demanda dispersa em operacao comercial e entrega previsivel.",
  subheadline:
    "Unimos posicionamento, aquisicao e execucao acompanhada para empresas que precisam crescer com controle.",
  primaryCtaLabel: "Solicitar Diagnostico",
  primaryCtaHref: "#diagnostico",
  secondaryCtaLabel: "Ver canais e links",
  secondaryCtaHref: "/links",
  metrics: [
    { value: "48h", label: "Para estruturar o diagnostico inicial" },
    { value: "100%", label: "Entregas com cronograma e responsavel" },
    { value: "D+0", label: "Visibilidade de caixa, funil e margem" },
  ],
  pillars: [
    {
      title: "Diagnostico Objetivo",
      description:
        "Mapeamos canais, gargalos comerciais e oportunidades de maior retorno.",
    },
    {
      title: "Execucao com Prazos Reais",
      description:
        "Cada projeto nasce com cronograma, responsaveis e marcos de aprovacao.",
    },
    {
      title: "Indicadores Confiaveis",
      description:
        "Acompanhamento claro de investimento, entregas e evolucao mensal.",
    },
  ],
  offerings: [
    {
      title: "Aquisicao & Posicionamento",
      summary:
        "Paginas de alta conversao e captacao qualificada integrada ao funil comercial.",
      highlights: [
        "Landing pages dedicadas por oferta",
        "Formularios inteligentes com rastreamento UTM",
        "Entrada automatica de leads no pipeline",
      ],
    },
    {
      title: "Gestao & Entrega Estruturada",
      summary:
        "Operacao padronizada com templates de entrega, aprovacoes e controle financeiro por projeto.",
      highlights: [
        "Templates de projeto com prazos automaticos",
        "Propostas comerciais e contratos recorrentes",
        "Visao executiva de rentabilidade e fluxo de caixa",
      ],
    },
  ],
  faq: [
    {
      question: "Como funciona a etapa de diagnostico?",
      answer:
        "Voce envia o contexto pelo formulario abaixo, nossa equipe analisa os canais atuais e apresenta um plano pratico com escopo e investimento.",
    },
    {
      question: "Em quanto tempo o projeto entra em operacao?",
      answer:
        "Apos a aprovacao da proposta, o onboarding e iniciado na mesma semana com cronograma de entregas definido.",
    },
  ],
  embeddedFormSlug: "diagnostico-comercial",
  finalCta: {
    headline: "Pronto para operar com previsibilidade?",
    description:
      "Converse com nossa equipe e receba um plano sob medida para sua operacao.",
    buttonLabel: "Iniciar Diagnostico",
    buttonHref: "/f/diagnostico-comercial",
  },
};

export const campaignLandingPages: readonly LandingSectionConfig[] = [
  {
    slug: "diagnostico-estrategico",
    eyebrow: "Campanha · Diagnostico Comercial & Operacional",
    headline:
      "Estruture seu funil de vendas e padrao de entrega em 30 dias.",
    subheadline:
      "Programa intensivo para pequenas empresas de servico que querem sair do improviso comercial e ganhar previsibilidade.",
    primaryCtaLabel: "Agendar avaliacao",
    primaryCtaHref: "#diagnostico",
    secondaryCtaLabel: "Voltar ao inicio",
    secondaryCtaHref: "/",
    pillars: [
      {
        title: "Funil & Propostas",
        description:
          "Etapas claras de qualificacao, proposta formalizada e follow-up sem perda de oportunidades.",
      },
      {
        title: "Onboarding em Templates",
        description:
          "Transforme cada venda fechada em projeto com tarefas, datas e responsaveis definidos.",
      },
      {
        title: "Margem por Cliente",
        description:
          "Controle de contratos, parcelas e despesas alocadas em cada entrega.",
      },
    ],
    embeddedFormSlug: "diagnostico-comercial",
  },
];
