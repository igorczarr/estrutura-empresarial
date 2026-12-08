export interface LinkpageItem {
  id: string;
  label: string;
  description: string;
  href: string;
  category: "primary" | "service" | "channel";
  external?: boolean;
}

export interface LinkpageConfig {
  badgeText: string;
  headline: string;
  bio: string;
  locationLabel: string;
  primaryCta: {
    label: string;
    href: string;
  };
  links: readonly LinkpageItem[];
  footerNote: string;
}

export const linkpageConfig: LinkpageConfig = {
  badgeText: "Operacao estruturada · Agencia & Estudio",
  headline: "Estrutura Empresarial",
  bio: "Estrategia, identidade e performance digital com gestao transparente de prazos, entregas e resultados.",
  locationLabel: "Atendimento nacional · Sao Paulo & Remoto",
  primaryCta: {
    label: "Solicitar Diagnostico Comercial",
    href: "/f/diagnostico-comercial",
  },
  links: [
    {
      id: "diagnostico",
      label: "Formulario de Briefing & Diagnostico",
      description: "Envie o contexto da sua empresa para receber uma proposta.",
      href: "/f/diagnostico-comercial",
      category: "primary",
    },
    {
      id: "servicos",
      label: "Conhecer Servicos & Metodologia",
      description: "Gestao de trafego, identidade visual e paginas de conversao.",
      href: "/servicos",
      category: "service",
    },
    {
      id: "painel",
      label: "Acesso da Equipe",
      description: "Entrar no ambiente de gestao operacional e financeiro.",
      href: "/dashboard",
      category: "channel",
    },
  ],
  footerNote: "Estrutura Empresarial · Camada publica controlada pela engenharia.",
};
