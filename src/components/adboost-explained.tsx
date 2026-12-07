"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Ban,
  CheckCircle2,
  Clock,
  Eye,
  Gauge,
  Layers,
  Megaphone,
  Play,
  RotateCcw,
  Settings,
  ShieldCheck,
  TrendingDown,
  type LucideIcon,
} from "lucide-react";

/** Drop the real video URL here when it's ready; the placeholder hides itself. */
const VIDEO_SRC: string | null = null;
const VIDEO_LENGTH = "1:05";

const gbp = (n: number) =>
  `£${n.toLocaleString("en-GB", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;

export function AdBoostExplainedView() {
  return (
    <div className="animate-fade-up w-full space-y-6 px-6 py-8 lg:px-10">
      <header>
        <Link
          href="/adboost"
          className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          AdBoost
        </Link>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-foreground">AdBoost explained</h1>
        <p className="mt-1 text-sm text-muted">What boost costs, what it does, and how to use it well.</p>
      </header>

      <div className="grid gap-6 xl:grid-cols-2">
      <VideoBlock />

      {/* What it costs */}
      <Card title="What it costs" icon={Gauge}>
        <p className="text-sm leading-relaxed text-foreground/90">
          Boost is a share of each sale, on top of the referral fee. You choose: <b>Off</b>, or anything from{" "}
          <b>5% to 20%</b>. You pay it only when an item sells, plus VAT. Nothing up front.
        </p>
        <CostCalculator />
      </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">

      {/* What it does */}
      <Card title="What it does" icon={Eye}>
        <div className="space-y-3">
          <Point
            icon={Layers}
            tone="mint"
            title="It counts towards which offer is shown"
            body="When more than one seller offers the same product, your boost counts alongside your price in choosing the offer shoppers see on the product page."
          />
          <Point
            icon={Megaphone}
            tone="mint"
            title="From 5%, it moves the page up an A1 ad campaign"
            body="A1 runs and pays for the advertising. While your offer is the one shown, a boost of 5% or more places that product page in a higher A1 ad campaign."
          />
        </div>
      </Card>

      {/* Refunds */}
      <Card title="If an order is refunded" icon={RotateCcw}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Outcome
            icon={CheckCircle2}
            tone="mint"
            badge="Boost refunded"
            title="Cancelled before dispatch at the customer’s request"
            body="The boost on the cancelled items is refunded to you."
          />
          <Outcome
            icon={Ban}
            tone="brass"
            badge="Boost stays"
            title="Returned, or refunded for any other reason"
            body="We pay advertisers and partners to bring you the customer at the moment of the sale, and that money has gone whether or not the order comes back. If your return rate is high, start with a lower boost on the products that come back most."
          />
        </div>
      </Card>
      </div>

      {/* Changing it */}
      <Card title="Changing it" icon={Settings}>
        <ul className="grid gap-x-8 gap-y-2.5 md:grid-cols-2">
          <Rule icon={Clock}>A new rate applies from the next sale.</Rule>
          <Rule icon={TrendingDown}>Lowering it or turning it off works any time, as often as you like.</Rule>
          <Rule icon={ShieldCheck}>
            Raising it: up to 3 rises in 24 hours, each at least 1 point, so a slip of the finger can’t run up a bill.
          </Rule>
          <Rule icon={ShieldCheck}>
            Raising your account rate above 10%, or raising more than 50 listings at once, asks you to confirm first
            and shows what it would have cost on last month’s sales.
          </Rule>
          <Rule icon={Settings}>
            Set one rate for your whole account in Settings, or a different one on any listing.
          </Rule>
        </ul>
      </Card>

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <Link
          href="/adboost"
          className="group inline-flex items-center gap-2 rounded-lg bg-mint px-4 py-2.5 text-sm font-semibold text-on-accent shadow-[0_8px_20px_-8px_var(--mint)] transition-opacity hover:opacity-90"
        >
          See your Boost page
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
        <Link
          href="/settings/general#listings"
          className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-ink-hover"
        >
          <Settings className="h-4 w-4 text-muted" />
          Set it in Settings
        </Link>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- */

function VideoBlock() {
  if (VIDEO_SRC) {
    return (
      <video
        src={VIDEO_SRC}
        controls
        preload="metadata"
        className="aspect-video w-full rounded-2xl border border-border bg-black"
      />
    );
  }

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-border bg-ink-raised">
      <div
        aria-hidden
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 60% 70% at 15% 20%, color-mix(in srgb, var(--brass) 22%, transparent), transparent 70%), radial-gradient(ellipse 55% 60% at 90% 90%, color-mix(in srgb, var(--mint) 18%, transparent), transparent 70%)",
        }}
      />
      <div className="relative flex h-full flex-col justify-between p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <p className="text-3xl font-bold leading-[1.05] tracking-tight text-foreground sm:text-5xl">
            Priced right.
            <br />
            <span className="text-muted">But invisible.</span>
          </p>
          <span className="shrink-0 rounded-full border border-border bg-ink/70 px-2.5 py-1 text-[11px] font-medium text-muted backdrop-blur">
            Video coming soon
          </span>
        </div>

        <div className="flex items-center justify-center">
          <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-mint text-on-accent shadow-[0_12px_36px_-8px_var(--mint)]">
            <span className="absolute inset-0 animate-ping rounded-full bg-mint/40 motion-reduce:animate-none" />
            <Play className="relative ml-1 h-7 w-7 fill-current" />
          </span>
        </div>

        <div className="flex items-center gap-3 text-xs tabular-nums text-muted">
          <span>0:00</span>
          <span className="h-1 flex-1 rounded-full bg-foreground/15" />
          <span>{VIDEO_LENGTH}</span>
        </div>
      </div>
    </div>
  );
}

function CostCalculator() {
  const [sale, setSale] = useState(300);
  const [pct, setPct] = useState(5);
  const fee = (sale * pct) / 100;

  return (
    <div className="mt-4 overflow-hidden rounded-xl border border-border bg-ink">
      <div className="grid gap-4 p-4 sm:grid-cols-[1fr_auto] sm:items-end">
        <div>
          <p className="text-xs text-muted">
            On a {gbp(sale)} sale at {pct === 0 ? "Off" : `${pct}%`}
          </p>
          <p className="mt-1 text-3xl font-semibold tracking-tight text-foreground">
            {pct === 0 ? (
              "No boost charge"
            ) : (
              <>
                Boost is <span className="tabular-nums text-brass">{gbp(fee)}</span>
              </>
            )}
          </p>
        </div>
        <div className="inline-flex flex-wrap gap-1 rounded-lg border border-border bg-ink-raised p-0.5">
          {[0, 5, 10, 15, 20].map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPct(p)}
              aria-pressed={pct === p}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                pct === p ? "bg-brass text-on-accent" : "text-muted hover:text-foreground"
              }`}
            >
              {p === 0 ? "Off" : `${p}%`}
            </button>
          ))}
        </div>
      </div>

      {/* share of the sale */}
      <div className="px-4">
        <div className="flex h-2.5 overflow-hidden rounded-full bg-ink-hover">
          <div className="h-full rounded-full bg-brass transition-[width] duration-500" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-2 text-xs text-muted">
          {pct === 0
            ? "Boost is off, so only the referral fee applies."
            : `${gbp(fee)} of ${gbp(sale)}, charged when the order is placed and shown on your statement.`}
        </p>
      </div>

      <label className="mt-3 flex items-center gap-3 border-t border-border px-4 py-3 text-xs text-muted">
        Try a sale price
        <input
          type="range"
          min={50}
          max={1000}
          step={10}
          value={sale}
          onChange={(e) => setSale(Number(e.target.value))}
          className="boost-range flex-1"
          style={{ ["--fill" as string]: `${((sale - 50) / 950) * 100}%` }}
          aria-label="Sale price"
        />
        <span className="w-14 text-right font-semibold tabular-nums text-foreground">{gbp(sale)}</span>
      </label>
    </div>
  );
}

function Card({ title, icon: Icon, children }: { title: string; icon: LucideIcon; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-border bg-ink-raised p-5 sm:p-6">
      <h2 className="mb-4 inline-flex items-center gap-2 text-base font-semibold text-foreground">
        <Icon className="h-4 w-4 text-muted" />
        {title}
      </h2>
      {children}
    </section>
  );
}

function Point({
  icon: Icon,
  tone,
  title,
  body,
}: {
  icon: LucideIcon;
  tone: "mint" | "brass";
  title: string;
  body: string;
}) {
  return (
    <div className="flex gap-3">
      <span
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
          tone === "mint" ? "bg-mint-soft text-mint" : "bg-brass-soft text-brass"
        }`}
      >
        <Icon className="h-4 w-4" />
      </span>
      <div>
        <p className="text-sm font-semibold text-foreground">{title}</p>
        <p className="mt-0.5 text-sm leading-relaxed text-muted">{body}</p>
      </div>
    </div>
  );
}

function Outcome({
  icon: Icon,
  tone,
  badge,
  title,
  body,
}: {
  icon: LucideIcon;
  tone: "mint" | "brass";
  badge: string;
  title: string;
  body: string;
}) {
  const t = tone === "mint" ? "bg-mint-soft text-mint" : "bg-brass-soft text-brass";
  return (
    <div className="rounded-xl border border-border bg-ink p-4">
      <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ${t}`}>
        <Icon className="h-3 w-3" />
        {badge}
      </span>
      <p className="mt-2.5 text-sm font-semibold text-foreground">{title}</p>
      <p className="mt-1 text-sm leading-relaxed text-muted">{body}</p>
    </div>
  );
}

function Rule({ icon: Icon, children }: { icon: LucideIcon; children: React.ReactNode }) {
  return (
    <li className="flex gap-3 text-sm leading-relaxed text-foreground/90">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-mint" />
      <span>{children}</span>
    </li>
  );
}
