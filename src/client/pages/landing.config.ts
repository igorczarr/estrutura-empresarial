export interface LandingSectionConfig {
  eyebrow: string;
  headline: string;
  subheadline: string;
  primaryCtaLabel: string;
  primaryCtaHref: string;
  pillars: ReadonlyArray<{
    title: string;
    description: string;
  }>;
}

export const landingConfig: LandingSectionConfig = {
  eyebrow: "Agencia orientada a processos",
  headline: "Transformamos demanda dispersa em operacao comercial e entrega previsivel.",
  subheadline:
    "Unimos posicionamento, aquisicao e execucao acompanhada para empresas que precisam crescer com controle.",
  primaryCtaLabel: "Solicitar Diagnostico",
  primaryCtaHref: "/f/diagnostico-comercial",
  pillars: [
    {
      title: "Diagnostico Objetivo",
      description: "Mapeamos canais, gargalos comerciais e oportunidades de maior retorno.",
    },
    {
      title: "Execucao com Prazos Reais",
      description: "Cada projeto nasce com cronograma, responsaveis e marcos de aprovacao.",
    },
    {
      title: "Indicadores Confiaveis",
      description: "Acompanhamento claro de investimento, entregas e evolucao mensal.",
    },
  ],
};
