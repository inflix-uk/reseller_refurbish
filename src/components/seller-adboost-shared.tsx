"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Loader2, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { Pill } from "@/components/ui";

/** Shared types and small pieces for the AdBoost (overview) and Boost (per listing) screens. */

export type BoostStats = { orders: number; units: number; sales: number; boostFees: number; views: number | null };

export type Boost = {
  id: string;
  offerId: string;
  productName: string;
  variantName: string;
  image: string;
  price: number | null;
  offerActive: boolean;
  offerMissing: boolean;
  rate: number;
  ratePct: number;
  active: boolean;
  startedAt: string;
  endedAt: string | null;
  rateChanges: { rate: number; ratePct: number; at: string }[];
  stats: BoostStats;
};

export type Standing = "featured" | "tied" | "outbid" | "only" | "oos" | "paused";

export type BoostListing = {
  offerId: string;
  productId: string;
  variantId: string;
  productName: string;
  variantName: string;
  image: string;
  sku: string;
  price: number;
  stock: number;
  active: boolean;
  live: boolean;
  state: Standing;
  featuredByBoost: boolean;
  competitors: number;
  lowestOtherPrice: number | null;
  matchCut: number;
  cutToWin: number;
  suggestedRate: number | null;
  suggestedRatePct: number | null;
  note: string;
  boost: { id: string; rate: number; ratePct: number; startedAt: string } | null;
};

export type Limits = { minPct: number; maxPct: number };
export type Fees = { commissionRate: number; fixedFee: number };

export type ListingsResponse = { items: BoostListing[]; limits: Limits; fees: Fees };

export type OverviewResponse = {
  days: number;
  summary: {
    activeBoosts: number;
    boostedOrders: number;
    boostedUnits: number;
    boostedSales: number;
    boostFees: number;
    allUnits: number;
    allSales: number;
    boostedShare: number;
    viewsTracked: boolean;
  };
  series: { date: string; boostedUnits: number; otherUnits: number; boostFees: number }[];
  boosts: Boost[];
  limits: Limits;
};

export const DEFAULT_LIMITS: Limits = { minPct: 3, maxPct: 20 };

export const STANDING: Record<Standing, { label: string; tone: "mint" | "brass" | "danger" | "muted" }> = {
  featured: { label: "Featured", tone: "mint" },
  only: { label: "Only seller", tone: "mint" },
  tied: { label: "Same price as another seller", tone: "brass" },
  outbid: { label: "Outbid", tone: "brass" },
  oos: { label: "Out of stock", tone: "danger" },
  paused: { label: "Paused", tone: "muted" },
};

export function StandingPill({ l }: { l: Pick<BoostListing, "state" | "featuredByBoost"> }) {
  const s = STANDING[l.state];
  return <Pill tone={s.tone}>{l.featuredByBoost ? "Featured by boost" : s.label}</Pill>;
}

export const listingTitle = (o: { productName: string; variantName: string }) =>
  [o.productName, o.variantName].filter(Boolean).join(" · ");

/** Boost fee on one unit at a price. */
export const boostFee = (price: number, pct: number) => (price * pct) / 100;

/** What the seller keeps from one unit with the usual fees plus a boost. */
export const keepWithBoost = (price: number, pct: number, fees: Fees) =>
  Math.max(0, price - price * (fees.commissionRate + pct / 100) - fees.fixedFee);

/** 3–20% slider in the demo's look. */
export function BoostSlider({
  value,
  onChange,
  limits,
  label,
  className = "w-40",
}: {
  value: number;
  onChange: (v: number) => void;
  limits: Limits;
  label: string;
  className?: string;
}) {
  const fill = ((value - limits.minPct) / (limits.maxPct - limits.minPct)) * 100;
  return (
    <div className="flex items-center gap-3">
      <input
        type="range"
        min={limits.minPct}
        max={limits.maxPct}
        step={1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label={label}
        className={`boost-range ${className}`}
        style={{ ["--fill" as string]: `${fill}%` }}
      />
      <span className="w-10 text-right text-sm font-semibold tabular-nums text-brass">{value}%</span>
    </div>
  );
}

export type ToastMsg = { text: string; tone?: "ok" | "error" } | null;

/** Short status message at the bottom of the screen. */
export function useToast() {
  const [toast, setToast] = useState<ToastMsg>(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);
  return [toast, setToast] as const;
}

export function Toast({ toast }: { toast: ToastMsg }) {
  if (!toast || typeof document === "undefined") return null;
  const error = toast.tone === "error";
  return createPortal(
    <div
      role="status"
      className="animate-fade-up fixed bottom-6 left-1/2 z-50 flex max-w-[90vw] -translate-x-1/2 items-center gap-2 rounded-full border border-border bg-ink-raised px-4 py-2.5 text-sm text-foreground shadow-[0_18px_50px_-12px_rgba(0,0,0,0.6)]"
    >
      {error ? <TriangleAlert className="h-4 w-4 shrink-0 text-danger" /> : <Check className="h-4 w-4 shrink-0 text-mint" />}
      <span className="truncate">{toast.text}</span>
    </div>,
    document.body,
  );
}

export function Segmented<T extends string | number>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: ReadonlyArray<readonly [T, string]>;
  onChange: (v: T) => void;
}) {
  return (
    <div className="inline-flex rounded-lg border border-border bg-ink-raised p-0.5">
      {options.map(([v, label]) => (
        <button
          key={String(v)}
          type="button"
          aria-pressed={value === v}
          onClick={() => onChange(v)}
          className={`rounded-md px-3 py-1.5 text-sm tabular-nums transition-colors ${
            value === v ? "bg-ink-hover font-medium text-foreground" : "text-muted hover:text-foreground"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export function MiniStat({ label, value, tone }: { label: string; value: ReactNode; tone?: "brass" | "mint" }) {
  return (
    <div>
      <p className="text-[11px] text-muted">{label}</p>
      <p className={`text-sm font-semibold tabular-nums ${tone === "brass" ? "text-brass" : tone === "mint" ? "text-mint" : "text-foreground"}`}>
        {value}
      </p>
    </div>
  );
}

/** Brass (boost) or soft mint (price) action button with a busy state. */
export function ActionButton({
  tone = "brass",
  busy,
  children,
  className = "",
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { tone?: "brass" | "mint"; busy?: boolean }) {
  const look =
    tone === "brass"
      ? "bg-brass text-on-accent hover:opacity-90"
      : "border border-mint/40 bg-mint-soft text-mint hover:bg-mint/25";
  return (
    <button
      type="button"
      {...rest}
      disabled={rest.disabled || busy}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${look} ${className}`}
    >
      {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
      {children}
    </button>
  );
}
