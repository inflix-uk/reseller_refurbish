import { BadgePoundSterling, ShieldCheck, Truck } from "lucide-react";
import { LampToggle } from "@/components/lamp-toggle";
import { LoginForm } from "@/components/login-form";
import { LoginShowcase } from "@/components/login-showcase";
import { STOREFRONT_URL } from "@/lib/api";

export default function LoginPage() {
  return (
    <div className="relative grid min-h-dvh w-full max-w-[100vw] flex-1 overflow-x-hidden lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <section className="relative hidden overflow-hidden border-r border-border bg-ink-raised/40 lg:flex lg:flex-col">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 60% 45% at 20% 15%, color-mix(in srgb, var(--mint) 14%, transparent), transparent 60%), radial-gradient(ellipse 50% 40% at 85% 90%, color-mix(in srgb, var(--brass) 12%, transparent), transparent 55%)",
          }}
        />
        <div
          aria-hidden
          className="login-grid pointer-events-none absolute inset-0 opacity-40"
        />

        <div className="relative flex items-center gap-3 px-10 pt-8">
          <span data-login-logo className="flex h-9 w-9 items-center justify-center rounded-full bg-mint text-sm font-semibold text-on-accent">
            RM
          </span>
          <div>
            <p className="text-sm font-semibold text-foreground">
              Seller Dashboard
            </p>
            <p className="text-xs text-muted">Refurb Market seller portal</p>
          </div>
        </div>

        <div className="relative flex flex-1 flex-col justify-center gap-8 px-10 py-10 xl:px-16">
          <div className="max-w-md">
            <h2 className="text-4xl leading-tight font-semibold tracking-tight text-foreground">
              Your storefront,{" "}
              <span className="text-mint">without</span> the clutter.
            </h2>
            <p className="mt-3 text-sm leading-6 text-muted">
              Sign in when you&apos;re ready to list, pack, and get paid — not
              to stare at another wall of numbers.
            </p>
          </div>

          <LoginShowcase />

          <ul className="flex flex-wrap gap-2">
            {[
              [Truck, "Ship with your own carrier"],
              [BadgePoundSterling, "Clear fees and payouts"],
              [ShieldCheck, "Refurb Market handles payments"],
            ].map(([Icon, label]) => {
              const I = Icon as typeof Truck;
              return (
                <li
                  key={label as string}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-ink/60 px-3 py-1.5 text-xs text-muted backdrop-blur"
                >
                  <I className="h-3.5 w-3.5 text-mint" /> {label as string}
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section className="relative flex flex-col">
        <div className="flex h-14 items-center justify-between px-6 lg:justify-end">
          <span className="flex items-center gap-2 lg:hidden">
            <span data-login-logo className="flex h-8 w-8 items-center justify-center rounded-full bg-mint text-xs font-semibold text-on-accent">
              RM
            </span>
            <span className="text-sm font-semibold text-foreground">
              Seller Dashboard
            </span>
          </span>
          <LampToggle />
        </div>

        <div className="flex flex-1 items-center justify-center px-6 py-10">
          <div className="w-full max-w-sm">
            <h1 className="text-3xl font-semibold tracking-tight text-foreground">
              Welcome back
            </h1>
            <p className="mt-1.5 text-sm text-muted">
              Sign in to manage listings, orders and payouts.
            </p>
            <div className="mt-8">
              <LoginForm />
            </div>
          </div>
        </div>

        <p className="px-6 pb-6 text-center text-xs text-muted">
          New to Refurb Market?{" "}
          <a href={`${STOREFRONT_URL}/seller/register`} className="font-medium text-mint hover:underline">
            Apply to sell
          </a>
        </p>
      </section>
    </div>
  );
}
