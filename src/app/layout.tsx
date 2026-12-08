import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import type { CSSProperties, ReactNode } from "react";
import { clientManifest } from "@/client";
import { buildThemeCssVariables } from "@/core/config/theme";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans-loaded",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono-loaded",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: clientManifest.brand.commercialName,
    template: `%s | ${clientManifest.brand.commercialName}`,
  },
  description: clientManifest.brand.tagline,
  icons: {
    icon: clientManifest.brand.faviconUrl,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const themeVars = buildThemeCssVariables(
    clientManifest.brand,
  ) as CSSProperties;
  const hasClerkKey = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);
  const skipProviderInStaticBuild =
    process.env.SKIP_ENV_VALIDATION === "1" && !hasClerkKey;

  const content = (
    <html
      lang="pt-BR"
      style={themeVars}
      className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-canvas text-ink antialiased">
        {children}
      </body>
    </html>
  );

  if (skipProviderInStaticBuild) {
    return content;
  }

  return <ClerkProvider afterSignOutUrl="/links">{content}</ClerkProvider>;
}
