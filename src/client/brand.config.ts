import { BrandConfigSchema, type BrandConfig } from "@/core/config/theme";

export const brandConfig: BrandConfig = BrandConfigSchema.parse({
  clientSlug: "estrutura-empresarial",
  commercialName: "Estrutura Empresarial",
  legalName: "Estrutura Empresarial Servicos e Estrategia Ltda.",
  tagline: "Operacao organizada, entregas previsiveis e controle financeiro em um unico ambiente.",
  faviconUrl: "/favicon.ico",
  supportEmail: "operacao@estruturaempresarial.com.br",
  emailFooter:
    "Enviado pela plataforma Estrutura Empresarial.",
  palette: {
    canvas: "#F8F9FB",
    surface: "#FFFFFF",
    surfaceMuted: "#F1F4F9",
    ink: "#0F172A",
    inkMuted: "#475569",
    border: "#E2E8F0",
    primary: "#0F172A",
    primaryForeground: "#FFFFFF",
    accent: "#2563EB",
    positive: "#059669",
    warning: "#D97706",
    danger: "#DC2626",
  },
  typography: {
    sansFont: "Plus Jakarta Sans",
    monoFont: "JetBrains Mono",
    radiusPx: 8,
  },
});
