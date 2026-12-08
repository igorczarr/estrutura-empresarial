import { SignIn } from "@clerk/nextjs";
import { clientManifest } from "@/client";

export const dynamic = "force-dynamic";

export default function SignInPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-12">
      <div className="mb-6 text-center">
        <p className="text-sm font-semibold tracking-tight text-ink">
          {clientManifest.brand.commercialName}
        </p>
        <p className="text-xs text-ink-muted">
          Acesso ao ambiente operacional
        </p>
      </div>
      <SignIn fallbackRedirectUrl="/dashboard" />
    </main>
  );
}
