"use client";

import { useEffect, useState } from "react";
import { BadgePercent, Check, ClipboardCopy, Copy, ExternalLink, Info, Mail, Sparkles } from "lucide-react";

type Offer = {
  partner: string;
  tagline: string;
  description: string;
  discount: string;
  code: string;
  /** Partner checkout. Replace with the partner's real URL. */
  url: string;
  terms: string;
  perks: string[];
};

const OFFERS: Offer[] = [
  {
    partner: "invtri",
    tagline: "Multi-channel listing software",
    description:
      "List your products on Amazon, eBay, TikTok Shop, OnBuy and Temu alongside A1 Tech Deals, all from one dashboard. Automated pricing, real-time stock sync and order routing, sold as a perpetual licence: pay once and the software is yours, with no per-order fees.",
    discount: "10% off",
    code: "A1TD10",
    url: "#",
    terms: "Enter the code and your A1 Tech Deals account email at invtri checkout. Free 7-day trial included.",
    perks: ["Perpetual licence", "No per-order fees", "Real-time stock sync", "Free 7-day trial"],
  },
];

export function PartnershipsView() {
  return (
    <div className="animate-fade-up w-full space-y-6 px-6 py-8 lg:px-10">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">Partnerships</h1>
        <p className="mt-1 text-sm text-muted">Exclusive offers from partners who support A1 Tech Deals as a sales channel.</p>
      </header>

      {OFFERS.map((o) => (
        <OfferCard key={o.partner} o={o} />
      ))}

      <section className="grid gap-3 md:grid-cols-3">
        {[
          { icon: ClipboardCopy, title: "Copy the code", body: "Each offer has a code that’s only for A1 Tech Deals sellers." },
          { icon: ExternalLink, title: "Claim on the partner’s site", body: "Claim offer opens the partner’s checkout in a new tab." },
          { icon: Mail, title: "Use your A1 account email", body: "Partners check it to confirm you sell on A1 Tech Deals." },
        ].map((s, i) => (
          <div key={s.title} className="flex gap-3 rounded-2xl border border-border bg-ink-raised p-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ink-hover text-muted">
              <s.icon className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-medium text-foreground">
                <span className="mr-1.5 text-muted tabular-nums">{i + 1}.</span>
                {s.title}
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted">{s.body}</p>
            </div>
          </div>
        ))}
      </section>

      <p className="flex items-start gap-1.5 text-xs text-muted">
        <Info className="mt-px h-3.5 w-3.5 shrink-0" />
        Offers are provided by the partners and redeemed on their sites. A1 Tech Deals may receive a referral fee when you take up an offer.
      </p>
    </div>
  );
}

function OfferCard({ o }: { o: Offer }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(t);
  }, [copied]);

  return (
    <section className="relative grid overflow-hidden rounded-2xl border border-border bg-ink-raised lg:grid-cols-[minmax(0,1fr)_340px]">
      {/* Offer */}
      <div className="relative p-6">
        <div className="pointer-events-none absolute -top-24 -left-16 h-56 w-56 rounded-full bg-mint/10 blur-3xl" />
        <div className="relative flex items-start gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-border bg-ink text-sm font-bold tracking-tight text-mint">
            {o.partner}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold text-foreground">{o.partner}</h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-mint-soft px-2 py-0.5 text-[11px] font-semibold text-mint">
                <Sparkles className="h-3 w-3" /> Exclusive to A1 sellers
              </span>
            </div>
            <p className="text-sm text-muted">{o.tagline}</p>
          </div>
        </div>
        <p className="relative mt-4 max-w-3xl text-sm leading-relaxed text-muted">{o.description}</p>
        <ul className="relative mt-4 flex flex-wrap gap-2">
          {o.perks.map((p) => (
            <li key={p} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-ink px-2.5 py-1 text-xs text-foreground">
              <Check className="h-3 w-3 text-mint" /> {p}
            </li>
          ))}
        </ul>
      </div>

      {/* Coupon stub */}
      <div className="relative flex flex-col justify-center gap-4 border-t border-dashed border-border bg-ink/60 p-6 lg:border-t-0 lg:border-l">
        {/* ticket notches */}
        <span className="absolute -top-3 -left-3 hidden h-6 w-6 rounded-full border border-border bg-background lg:block" />
        <span className="absolute -bottom-3 -left-3 hidden h-6 w-6 rounded-full border border-border bg-background lg:block" />

        <div className="flex items-center gap-2 text-brass">
          <BadgePercent className="h-5 w-5" />
          <span className="text-3xl font-semibold tracking-tight">{o.discount}</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-sm text-muted">Code</span>
          <code className="flex-1 rounded-lg border border-dashed border-mint/50 bg-mint-soft/40 px-3 py-2 text-center font-mono text-base font-bold tracking-[0.2em] text-foreground">
            {o.code}
          </code>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(o.code);
              setCopied(true);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-medium transition-colors ${
              copied ? "bg-mint-soft text-mint" : "text-foreground hover:bg-ink-hover"
            }`}
            aria-live="polite"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>

        <a
          href={o.url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-mint px-4 py-2.5 text-sm font-semibold text-on-accent shadow-[0_8px_20px_-8px_var(--mint)] transition-opacity hover:opacity-90"
        >
          Claim offer <ExternalLink className="h-4 w-4" />
        </a>
        <p className="text-xs leading-relaxed text-muted">{o.terms}</p>
      </div>
    </section>
  );
}
