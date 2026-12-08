import * as Sentry from "@sentry/nextjs";
import { clientManifest } from "@/client";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  tracesSampleRate: 0.1,
  initialScope: {
    tags: {
      clientSlug: clientManifest.brand.clientSlug,
      plan: clientManifest.plan.plan,
    },
  },
});
