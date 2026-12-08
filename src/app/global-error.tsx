"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="pt-BR">
      <body className="flex min-h-screen items-center justify-center bg-canvas p-6 text-ink">
        <div className="max-w-md space-y-4 rounded-lg border border-border bg-surface p-6">
          <h2 className="text-lg font-semibold">Ocorreu um erro inesperado</h2>
          <p className="text-sm text-ink-muted">
            O incidente foi registrado automaticamente. Tente recarregar a pagina.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          >
            Tentar novamente
          </button>
        </div>
      </body>
    </html>
  );
}
