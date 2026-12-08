import { z } from "zod";

const SafeColorTokenSchema = z
  .string()
  .regex(
    /^(#[0-9a-fA-F]{6}|#[0-9a-fA-F]{3}|oklch\([0-9.% /-]+\)|hsl\([0-9.% ,/-]+\))$/,
    "Token de cor deve ser hexadecimal (#RRGGBB), oklch(...) ou hsl(...) valido.",
  );

export const BrandConfigSchema = z.object({
  clientSlug: z
    .string()
    .regex(/^[a-z0-9-]+$/, "clientSlug deve conter apenas a-z, 0-9 e hifen."),
  commercialName: z.string().min(2).max(80),
  legalName: z.string().min(2).max(120),
  tagline: z.string().min(4).max(160),
  logoLightUrl: z.string().min(1).optional(),
  logoDarkUrl: z.string().min(1).optional(),
  faviconUrl: z.string().min(1).default("/favicon.ico"),
  supportEmail: z.string().email(),
  emailFooter: z.string().min(4).max(240),
  palette: z.object({
    canvas: SafeColorTokenSchema,
    surface: SafeColorTokenSchema,
    surfaceMuted: SafeColorTokenSchema,
    ink: SafeColorTokenSchema,
    inkMuted: SafeColorTokenSchema,
    border: SafeColorTokenSchema,
    primary: SafeColorTokenSchema,
    primaryForeground: SafeColorTokenSchema,
    accent: SafeColorTokenSchema,
    positive: SafeColorTokenSchema,
    warning: SafeColorTokenSchema,
    danger: SafeColorTokenSchema,
  }),
  typography: z.object({
    sansFont: z.enum(["Plus Jakarta Sans", "Inter", "DM Sans"]),
    monoFont: z.enum(["JetBrains Mono", "IBM Plex Mono"]),
    radiusPx: z.number().int().min(0).max(16),
  }),
});

export type BrandConfig = z.infer<typeof BrandConfigSchema>;

export function buildThemeCssVariables(
  brand: BrandConfig,
): Record<string, string> {
  const safe = BrandConfigSchema.parse(brand);
  return {
    "--brand-canvas": safe.palette.canvas,
    "--brand-surface": safe.palette.surface,
    "--brand-surface-muted": safe.palette.surfaceMuted,
    "--brand-ink": safe.palette.ink,
    "--brand-ink-muted": safe.palette.inkMuted,
    "--brand-border": safe.palette.border,
    "--brand-primary": safe.palette.primary,
    "--brand-primary-foreground": safe.palette.primaryForeground,
    "--brand-accent": safe.palette.accent,
    "--brand-positive": safe.palette.positive,
    "--brand-warning": safe.palette.warning,
    "--brand-danger": safe.palette.danger,
    "--brand-radius": `${safe.typography.radiusPx}px`,
  };
}
