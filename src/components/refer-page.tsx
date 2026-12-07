"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  BadgeCheck,
  Calculator,
  Calendar,
  Check,
  CircleHelp,
  Copy,
  FileSignature,
  Info,
  Link2,
  Mail,
  PoundSterling,
  Share2,
  ShoppingBag,
  UserPlus,
  X,
  type LucideIcon,
} from "lucide-react";

const CODE = "AVTN5UEH";
const LINK = `a1techdeals.com/sell-with-us?ref=${CODE}`;
const FEE = 0.07; // A1 referral fee on sales
const FIRST = 0.5;
const AFTER = 0.1;

const gbp = (n: number, dp = 2) => `£${n.toLocaleString("en-GB", { minimumFractionDigits: dp, maximumFractionDigits: dp })}`;

const STAGES: Array<{ icon: LucideIcon; label: string; body: string }> = [
  { icon: FileSignature, label: "Applied", body: "They apply with your link or code" },
  { icon: BadgeCheck, label: "Approved", body: "A1 approves the business" },
  { icon: ShoppingBag, label: "Selling", body: "50% of our fees for 30 days" },
  { icon: PoundSterling, label: "Earning", body: "Then 10% until month 12" },
];

export function ReferView() {
  const [how, setHow] = useState(false);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(t);
  }, [copied]);

  const mailto = `mailto:?subject=${encodeURIComponent("Sell on A1 Tech Deals")}&body=${encodeURIComponent(
    `Hi,\n\nWe sell on A1 Tech Deals and thought it could work for you too. You can apply here: https://${LINK}\n\nOr use code ${CODE} on the application form.\n`,
  )}`;

  return (
    <div className="animate-fade-up w-full space-y-6 px-6 py-8 lg:px-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-4xl">
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">Refer a seller</h1>
          <p className="mt-1 text-sm text-muted">
            Share your link. When a business you introduce sells on A1, you earn 50% of our fees on what they sell for their first 30 days, then 10% until 12
            months from their approval. It is credited to your payouts every month.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setHow(true)}
          className="inline-flex shrink-0 items-center gap-2 self-start rounded-lg border border-border bg-ink-raised px-3 py-2 text-sm font-medium text-foreground hover:bg-ink-hover"
        >
          <CircleHelp className="h-4 w-4 text-mint" /> How it works
        </button>
      </header>

      {/* Earnings */}
      <section className="relative overflow-hidden rounded-2xl border border-mint/25 bg-gradient-to-br from-mint/15 via-ink-raised to-ink-raised p-6">
        <div className="pointer-events-none absolute -top-20 right-1/3 h-52 w-52 rounded-full bg-mint/10 blur-3xl" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="flex items-center gap-1.5 text-sm text-muted">
              Earned this month
              <span className="group relative">
                <Info className="h-3.5 w-3.5" />
                <span className="pointer-events-none absolute top-6 left-1/2 z-10 w-60 -translate-x-1/2 rounded-lg border border-border bg-ink-raised p-2.5 text-xs text-muted opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                  Your share of A1’s fees on sales by sellers you referred, from 1 Dec. It’s credited before VAT on 1 Jan.
                </span>
              </span>
            </p>
            <p className="mt-1 text-5xl font-semibold tracking-tight text-foreground tabular-nums">{gbp(0)}</p>
            <p className="mt-1 text-sm text-muted">At this pace £0 · credited 1 Jan</p>
          </div>
          <dl className="grid grid-cols-3 gap-6 lg:gap-10">
            <div>
              <dt className="text-xs text-muted">To date</dt>
              <dd className="mt-1 text-2xl font-semibold text-foreground tabular-nums">{gbp(0)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Scheme year</dt>
              <dd className="mt-1 text-2xl font-semibold text-foreground tabular-nums">£0</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Your share</dt>
              <dd className="mt-1 text-2xl font-semibold text-mint tabular-nums">
                50% <span className="text-xs font-normal text-muted">then</span> 10%
              </dd>
              <dd className="text-[11px] text-muted">first 30 days · then to month 12</dd>
            </div>
          </dl>
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        {/* Link */}
        <section className="rounded-2xl border border-border bg-ink-raised p-5">
          <div className="flex items-center gap-2">
            <Share2 className="h-4 w-4 text-mint" />
            <h2 className="text-sm font-semibold text-foreground">Your referral link</h2>
          </div>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-border bg-ink px-3 py-2.5 text-sm text-foreground">
              <Link2 className="h-4 w-4 shrink-0 text-muted" />
              <span className="truncate select-all">{LINK}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(`https://${LINK}`);
                setCopied(true);
              }}
              className={`inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors ${
                copied ? "bg-mint-soft text-mint" : "bg-mint text-on-accent hover:opacity-90"
              }`}
              aria-live="polite"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? "Copied" : "Copy link"}
            </button>
            <a href={mailto} className="inline-flex items-center justify-center gap-2 rounded-lg border border-border px-3.5 py-2 text-sm font-medium text-foreground hover:bg-ink-hover">
              <Mail className="h-4 w-4" /> Email it
            </a>
          </div>
          <p className="mt-3 text-sm text-muted">
            Code{" "}
            <code className="rounded-md border border-dashed border-mint/50 bg-mint-soft/40 px-1.5 py-0.5 font-mono font-bold tracking-wider text-foreground">
              {CODE}
            </code>{" "}
            works on the application form too.
          </p>
        </section>

        <Estimator />
      </div>

      {/* Referrals */}
      <section className="rounded-2xl border border-border bg-ink-raised">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-foreground">Your referrals</h2>
            <p className="text-xs text-muted">Each business moves through these stages</p>
          </div>
          <span className="rounded-full bg-ink-hover px-2 py-0.5 text-xs text-muted tabular-nums">0</span>
        </div>
        <ol className="grid grid-cols-2 gap-px bg-border md:grid-cols-4">
          {STAGES.map((s, i) => (
            <li key={s.label} className="flex items-center gap-3 bg-ink-raised px-5 py-4">
              <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-dashed border-border text-muted">
                <s.icon className="h-4 w-4" />
                <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-ink-hover text-[9px] font-semibold text-muted">
                  {i + 1}
                </span>
              </span>
              <div>
                <p className="text-sm font-medium text-foreground">
                  {s.label} <span className="text-muted tabular-nums">· 0</span>
                </p>
                <p className="text-xs text-muted">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="flex flex-col items-center border-t border-border px-6 py-12 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-mint-soft text-mint">
            <UserPlus className="h-5 w-5" />
          </span>
          <p className="mt-4 text-base font-semibold text-foreground">No referrals yet</p>
          <p className="mt-1 max-w-sm text-sm text-muted">Businesses that apply with your link appear here with their stage and what you have earned.</p>
        </div>
      </section>

      <p className="text-xs text-muted">
        Credits are added to your{" "}
        <Link href="/payouts" className="font-medium text-mint hover:underline">
          Payouts ledger
        </Link>{" "}
        at the start of each month, before VAT.{" "}
        <button type="button" onClick={() => setHow(true)} className="font-medium text-mint hover:underline">
          Programme terms
        </button>{" "}
        ·{" "}
        <Link href="/legal/seller-terms#referrals" className="font-medium text-mint hover:underline">
          Seller terms §7
        </Link>
      </p>

      {how && <HowItWorks onClose={() => setHow(false)} />}
    </div>
  );
}

/* ---------------------------------------------------------------- */

function Estimator() {
  const [sales, setSales] = useState(10000);
  const fees = sales * FEE;
  const first = fees * FIRST;
  const rest = fees * AFTER * 11;
  const max = 50000;
  return (
    <section className="rounded-2xl border border-border bg-ink-raised p-5">
      <div className="flex items-center gap-2">
        <Calculator className="h-4 w-4 text-brass" />
        <h2 className="text-sm font-semibold text-foreground">What could one referral earn?</h2>
      </div>
      <label className="mt-4 block">
        <span className="flex items-baseline justify-between text-xs text-muted">
          Their monthly sales on A1
          <b className="text-base font-semibold text-foreground tabular-nums">{gbp(sales, 0)}</b>
        </span>
        <input
          type="range"
          min={0}
          max={max}
          step={500}
          value={sales}
          onChange={(e) => setSales(Number(e.target.value))}
          className="boost-range mt-2 w-full"
          style={{ ["--fill" as string]: `${(sales / max) * 100}%` }}
          aria-label="Referred seller's monthly sales"
        />
      </label>
      <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg bg-ink px-2 py-2.5">
          <dt className="text-[11px] text-muted">First 30 days</dt>
          <dd className="text-sm font-semibold text-foreground tabular-nums">{gbp(first, 0)}</dd>
        </div>
        <div className="rounded-lg bg-ink px-2 py-2.5">
          <dt className="text-[11px] text-muted">Months 2–12</dt>
          <dd className="text-sm font-semibold text-foreground tabular-nums">{gbp(rest, 0)}</dd>
        </div>
        <div className="rounded-lg bg-mint-soft px-2 py-2.5">
          <dt className="text-[11px] text-mint">First year</dt>
          <dd className="text-sm font-semibold text-mint tabular-nums">{gbp(first + rest, 0)}</dd>
        </div>
      </dl>
      <p className="mt-3 text-[11px] text-muted">Estimate based on a 7% referral fee and steady sales. Actual credits depend on what they sell.</p>
    </section>
  );
}

function HowItWorks({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const steps = [
    { icon: Share2, title: "Share your link or code", body: `Send ${LINK} to a business that sells tech, or ask them to enter ${CODE} when they apply.` },
    { icon: BadgeCheck, title: "They’re approved", body: "Your 12 months start on the day A1 approves them as a seller. Businesses already applying don’t qualify." },
    { icon: ShoppingBag, title: "50% of our fees for 30 days", body: "For their first 30 days you get half of the referral fees A1 charges on their sales." },
    { icon: PoundSterling, title: "Then 10% until month 12", body: "After that you keep 10% of our fees on their sales until 12 months from approval." },
    { icon: Calendar, title: "Paid monthly", body: "Credits are added to your Payouts ledger on the 1st of each month, before VAT, and paid out with your sales." },
  ];

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="How referrals work">
      <div className="drawer-scrim absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <section className="menu-pop relative max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-ink-raised p-6 shadow-[0_24px_60px_rgba(0,0,0,0.5)]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-foreground">How referrals work</h2>
            <p className="text-sm text-muted">Earn from every business you bring to A1 Tech Deals.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-md p-1 text-muted hover:bg-ink-hover hover:text-foreground">
            <X className="h-4 w-4" />
          </button>
        </div>
        <ol className="mt-5">
          {steps.map((s, i) => (
            <li key={s.title} className="relative flex gap-4 pb-5 last:pb-0">
              {i < steps.length - 1 && <span className="absolute top-9 bottom-0 left-[17px] w-px bg-border" />}
              <span className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-mint-soft text-mint">
                <s.icon className="h-4 w-4" />
              </span>
              <div className="pt-1">
                <p className="text-sm font-semibold text-foreground">{s.title}</p>
                <p className="mt-0.5 text-sm leading-relaxed break-words text-muted">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-6 flex items-center justify-between gap-3 border-t border-border pt-4">
          <Link href="/legal/seller-terms#referrals" className="text-sm font-medium text-mint hover:underline">
            Read the full terms
          </Link>
          <button type="button" onClick={onClose} className="rounded-lg bg-mint px-3.5 py-2 text-sm font-semibold text-on-accent hover:opacity-90">
            Got it
          </button>
        </div>
      </section>
    </div>,
    document.body,
  );
}
