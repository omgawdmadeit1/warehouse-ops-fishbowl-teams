import { createFileRoute, Link } from "@tanstack/react-router";
import { GROK_PROVIDERS, authEnabled, signIn } from "@/lib/auth/client";
import { Package } from "lucide-react";

export const Route = createFileRoute("/login")({ component: Login });

function Login() {
  return (
    <main className="grid min-h-[calc(100dvh-var(--grok-banner-h,0px))] place-items-center bg-bg p-6">
      <div className="w-full max-w-sm space-y-6 rounded-2xl border border-border bg-bg-elevated p-8 shadow-md">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-fg">
            <Package className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-fg">
              Warehouse Ops
            </h1>
            <p className="text-sm text-fg-muted">Sign in to continue</p>
          </div>
        </div>

        {authEnabled ? (
          <div className="space-y-2">
            {GROK_PROVIDERS.map((p) => (
              <button
                key={p.providerId}
                type="button"
                onClick={() => signIn(p.providerId, { callbackURL: "/" })}
                className="flex h-11 w-full items-center justify-center rounded-lg border border-border bg-bg-elevated text-sm font-medium text-fg transition-colors hover:bg-bg-subtle"
              >
                Continue with {p.label}
              </button>
            ))}
          </div>
        ) : (
          <p className="text-sm text-fg-muted">Sign-in is disabled.</p>
        )}

        <Link
          to="/"
          className="block text-center text-sm font-medium text-primary hover:underline"
        >
          Continue as guest
        </Link>
      </div>
    </main>
  );
}
