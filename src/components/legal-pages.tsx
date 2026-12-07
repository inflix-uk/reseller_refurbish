"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, FileText, Printer, RotateCcw, ShieldCheck, Truck, type LucideIcon } from "lucide-react";
import { COMPANY, policies, type Policy } from "@/lib/legal-data";

const ICON: Record<Policy["icon"], LucideIcon> = { terms: FileText, shipping: Truck, returns: RotateCcw, warranty: ShieldCheck };
const minutes = (p: Policy) => Math.max(1, Math.round(p.sections.flatMap((s) => s.body).join(" ").split(/\s+/).length / 200));

export function LegalHubView() {
  return (
    <div className="animate-fade-up w-full space-y-8 px-6 py-8 lg:px-10">
      <div>
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-medium text-mint hover:underline">
          <ArrowLeft className="h-4 w-4" /> Back to dashboard
        </Link>
        <p className="mt-5 text-sm text-muted">
          {COMPANY.tradingAs} · <span className="font-medium text-mint">Seller policies</span>
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-foreground">Seller policies</h1>
        <p className="mt-1 text-sm text-muted">Terms, conditions, and policies for sellers on the {COMPANY.tradingAs} marketplace.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {policies.map((p, i) => {
          const Icon = ICON[p.icon];
          return (
            <Link
              key={p.slug}
              href={`/legal/${p.slug}`}
              className="group relative flex gap-4 overflow-hidden rounded-2xl border border-border bg-ink-raised p-5 transition-colors hover:border-mint/40 hover:bg-ink-hover/40"
            >
              <span className="pointer-events-none absolute -right-2 -bottom-6 text-[96px] leading-none font-bold text-foreground/[0.03] tabular-nums select-none">
                0{i + 1}
              </span>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-mint-soft text-mint">
                <Icon className="h-5 w-5" />
              </span>
              <div className="relative min-w-0 flex-1">
                <h2 className="flex items-center gap-2 text-base font-semibold text-mint">
                  {p.title}
                  <ArrowRight className="h-4 w-4 -translate-x-1 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" />
                </h2>
                <p className="mt-1 text-sm text-muted">{p.summary}</p>
                <p className="mt-3 text-xs text-muted">
                  Updated {p.updated} · {p.sections.length} sections · {minutes(p)} min read
                </p>
              </div>
            </Link>
          );
        })}
      </div>

      <CompanyFooter />
    </div>
  );
}

export function CompanyFooter() {
  return (
    <footer className="border-t border-border pt-6 text-center text-sm text-muted">
      <p>
        <b className="font-semibold text-foreground">{COMPANY.name}</b> t/a {COMPANY.tradingAs}
      </p>
      <p className="mt-1">{COMPANY.address}</p>
      <p className="mt-1">
        <b className="font-semibold text-foreground">VAT No:</b> {COMPANY.vat} <span className="mx-1.5 text-border">|</span>
        <b className="font-semibold text-foreground">Company No:</b> {COMPANY.companyNo}
      </p>
      <p className="mt-3 text-xs">
        © {COMPANY.name} t/a {COMPANY.tradingAs}
      </p>
    </footer>
  );
}

export function PolicyView({ p }: { p: Policy }) {
  const [active, setActive] = useState(p.sections[0]?.id);
  const Icon = ICON[p.icon];
  const others = policies.filter((o) => o.slug !== p.slug);

  useEffect(() => {
    const els = p.sections.map((s) => document.getElementById(s.id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (hit) setActive(hit.target.id);
      },
      { rootMargin: "0px 0px -65% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [p]);

  return (
    <div className="animate-fade-up w-full space-y-8 px-6 py-8 lg:px-10">
      <div>
        <Link href="/legal" className="inline-flex items-center gap-1.5 text-sm font-medium text-mint hover:underline">
          <ArrowLeft className="h-4 w-4" /> All seller policies
        </Link>
        <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-mint-soft text-mint">
              <Icon className="h-6 w-6" />
            </span>
            <div>
              <h1 className="text-3xl font-semibold tracking-tight text-foreground">{p.title}</h1>
              <p className="mt-1 text-sm text-muted">
                Last updated {p.updated} · {minutes(p)} min read
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 self-start rounded-lg border border-border px-3 py-2 text-sm text-foreground hover:bg-ink-hover sm:self-auto"
          >
            <Printer className="h-4 w-4 text-muted" /> Print
          </button>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
        <nav className="hidden lg:block">
          <div className="sticky top-6 space-y-6">
            <div>
              <p className="mb-2 text-xs font-medium tracking-wide text-muted uppercase">On this page</p>
              <ul className="space-y-0.5 border-l border-border">
                {p.sections.map((s) => (
                  <li key={s.id}>
                    <a
                      href={`#${s.id}`}
                      className={`-ml-px block border-l-2 py-1.5 pl-3 text-sm transition-colors ${
                        active === s.id ? "border-mint font-medium text-foreground" : "border-transparent text-muted hover:text-foreground"
                      }`}
                    >
                      {s.heading.replace(/^\d+\.\s*/, "")}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="mb-2 text-xs font-medium tracking-wide text-muted uppercase">Other policies</p>
              <ul className="space-y-1">
                {others.map((o) => (
                  <li key={o.slug}>
                    <Link href={`/legal/${o.slug}`} className="text-sm text-mint hover:underline">
                      {o.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </nav>

        <article className="rounded-2xl border border-border bg-ink-raised p-6 lg:p-8">
          <p className="rounded-xl bg-ink px-4 py-3 text-sm leading-relaxed text-muted">{p.summary}</p>
          <div className="mt-6 space-y-8">
            {p.sections.map((s) => (
              <section key={s.id} id={s.id} className="scroll-mt-6">
                <h2 className="text-lg font-semibold text-foreground">{s.heading}</h2>
                <div className="mt-2 space-y-3">
                  {s.body.map((para, i) => (
                    <p key={i} className="max-w-3xl text-sm leading-7 text-muted">
                      {para}
                    </p>
                  ))}
                </div>
              </section>
            ))}
          </div>
          <p className="mt-10 border-t border-border pt-5 text-sm text-muted">
            Questions about this policy? Email{" "}
            <a href={`mailto:${COMPANY.email}`} className="font-medium text-mint hover:underline">
              {COMPANY.email}
            </a>{" "}
            or{" "}
            <Link href="/inbox" className="font-medium text-mint hover:underline">
              ask A1 in your inbox
            </Link>
            .
          </p>
        </article>
      </div>

      <CompanyFooter />
    </div>
  );
}
