"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Check, ChevronDown, Info, PlayCircle, PoundSterling, Rocket, Scissors, ShoppingBag, TrendingUp, X, type LucideIcon } from "lucide-react";
import { api } from "@/lib/api";
import { useSeller } from "@/components/seller-session";
import { gbp, shortDate } from "@/lib/format";
import { Button, ErrorNote, Loading } from "@/components/ui";
import {
  ActionButton,
  BoostSlider,
  DEFAULT_LIMITS,
  MiniStat,
  Segmented,
  StandingPill,
  Toast,
  boostFee,
  listingTitle,
  useToast,
  type Boost,
  type BoostListing,
  type ListingsResponse,
  type OverviewResponse,
} from "@/components/seller-adboost-shared";

type Period = 7 | 30 | 90;

/** AdBoost overview: what boosts earned and cost, where a boost would help, and every boosted listing. */
export function SellerAdBoost() {
  const { role } = useSeller();
  const [days, setDays] = useState<Period>(30);
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [listings, setListings] = useState<ListingsResponse | null>(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [showPast, setShowPast] = useState(false);

  const load = useCallback(() => {
    Promise.all([api<OverviewResponse>(`/seller/adboost?days=${days}`), api<ListingsResponse>("/seller/adboost/listings")])
      .then(([o, l]) => {
        setError("");
        setOverview(o);
        setListings(l);
      })
      .catch((e) => setError(e.message));
  }, [days]);

  useEffect(load, [load]);

  const limits = overview?.limits || listings?.limits || DEFAULT_LIMITS;

  // Listings where another seller is shown and a boost or a price change would fix it.
  const opportunities = useMemo(
    () =>
      (listings?.items || [])
        .filter((l) => (l.state === "tied" || l.state === "outbid") && !l.boost)
        .sort((a, b) => a.matchCut - b.matchCut || b.price - a.price),
    [listings],
  );
  const tied = opportunities.filter((o) => o.state === "tied" && o.suggestedRatePct !== null);
  const visible = expanded ? opportunities : opportunities.slice(0, 10);
  const active = (overview?.boosts || []).filter((b) => b.active);
  const past = (overview?.boosts || []).filter((b) => !b.active);

  async function run(key: string, fn: () => Promise<string>) {
    setBusy(key);
    try {
      const msg = await fn();
      setToast({ text: msg });
      load();
    } catch (e) {
      setToast({ text: e instanceof Error ? e.message : "Could not save.", tone: "error" });
    } finally {
      setBusy(null);
    }
  }

  const startBoost = (l: BoostListing, pct: number) =>
    api("/seller/adboost/boosts", { method: "POST", body: { offerId: l.offerId, ratePct: pct } });

  const boostOne = (l: BoostListing) =>
    run(l.offerId, async () => {
      await startBoost(l, l.suggestedRatePct ?? limits.minPct);
      return `Boost ${l.suggestedRatePct ?? limits.minPct}% on · ${l.productName}`;
    });

  const boostAll = () =>
    run("all", async () => {
      for (const l of tied) await startBoost(l, l.suggestedRatePct ?? limits.minPct);
      return `Boost on for ${tied.length} listing${tied.length === 1 ? "" : "s"}`;
    });

  const matchPrice = (l: BoostListing) =>
    run(l.offerId, async () => {
      if (l.lowestOtherPrice === null) return "Nothing to match.";
      await api(`/seller/offers/${l.offerId}`, { method: "PATCH", body: { price: l.lowestOtherPrice } });
      return `Price set to ${gbp(l.lowestOtherPrice)} · ${l.productName}`;
    });

  const changeRate = (b: Boost, pct: number) =>
    run(b.id, async () => {
      await api(`/seller/adboost/boosts/${b.id}`, { method: "PATCH", body: { ratePct: pct } });
      return `Boost changed to ${pct}% · ${b.productName}`;
    });

  const stop = (b: Boost) =>
    run(b.id, async () => {
      await api(`/seller/adboost/boosts/${b.id}/stop`, { method: "POST" });
      return `Boost off · ${b.productName}`;
    });

  const s = overview?.summary;

  return (
    <div className="animate-fade-up w-full space-y-6 px-6 py-8 lg:px-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="mt-1 flex h-10 w-10 items-center justify-center rounded-xl bg-brass-soft text-brass">
            <Rocket className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-foreground">AdBoost</h1>
            <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-muted">
              Extra commission on a listing, paid only when it sells · {limits.minPct}–{limits.maxPct}%
              <Info className="h-3.5 w-3.5" aria-label="The boost fee is a % of the sale price" />
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start">
          <Link
            href="/boost/explained"
            className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-ink-hover"
          >
            <PlayCircle className="h-4 w-4 text-mint" />
            AdBoost explained
          </Link>
          <Link
            href="/boost"
            className="inline-flex items-center gap-2 rounded-lg bg-brass px-3.5 py-2 text-sm font-semibold text-on-accent transition-opacity hover:opacity-90"
          >
            <Rocket className="h-4 w-4" />
            Boost a listing
          </Link>
        </div>
      </header>

      {role === "staff" ? (
        <p className="flex items-start gap-2 rounded-xl border border-border bg-ink-raised px-4 py-3 text-sm text-muted">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-mint" />
          Your role (Staff) can see boosts but not start, change or stop them. Ask the account owner or a manager.
        </p>
      ) : null}
      {error ? <ErrorNote message={error} onRetry={load} /> : null}
      {!overview && !error ? <Loading label="Loading AdBoost" /> : null}

      {overview && s ? (
        <>
          {/* Results */}
          <section className="rounded-xl border border-border bg-ink-raised">
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5">
              <h2 className="inline-flex items-center gap-2 text-base font-semibold text-foreground">
                <TrendingUp className="h-4 w-4 text-muted" />
                Boosted sales
              </h2>
              <Segmented
                value={days}
                options={[
                  [7, "7 days"],
                  [30, "30 days"],
                  [90, "90 days"],
                ]}
                onChange={setDays}
              />
            </div>

            <div className="mx-5 mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border lg:grid-cols-4">
              <Kpi icon={PoundSterling} label="Boosted sales" value={gbp(s.boostedSales)} sub={`${Math.round(s.boostedShare * 100)}% of your sales`} hint="Sales of listings while their boost was on." />
              <Kpi icon={ShoppingBag} label="Units sold with boost" value={s.boostedUnits.toLocaleString("en-GB")} sub={`${s.boostedOrders} order${s.boostedOrders === 1 ? "" : "s"} · ${s.allUnits} units in all`} hint="Units sold on boosted listings." />
              <Kpi icon={Rocket} label="Boost fees" value={gbp(s.boostFees)} sub="charged on those sales" tone="brass" hint="The extra commission, charged only on boosted sales." />
              <Kpi icon={Check} label="Boosts on" value={String(s.activeBoosts)} sub={`${past.length} ended`} hint="Listings with a boost running now." />
            </div>

            <div className="px-5 pb-5 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Legend
                  items={[
                    { color: "bg-brass", label: "Units sold with boost" },
                    { color: "bg-muted/50", label: "Units sold without boost" },
                  ]}
                />
                {!s.viewsTracked ? <p className="text-xs text-muted">Page views aren’t tracked yet, so results count orders.</p> : null}
              </div>
              <div className="mt-3 h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={overview.series} margin={{ top: 4, right: 4, left: -16, bottom: 0 }} barCategoryGap="22%">
                    <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 6" />
                    <XAxis
                      dataKey="date"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: "var(--muted)", fontSize: 11 }}
                      tickFormatter={(d: string) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                      interval={days > 30 ? 13 : days > 10 ? 6 : 0}
                      dy={6}
                    />
                    <YAxis tickLine={false} axisLine={false} tick={{ fill: "var(--muted)", fontSize: 11 }} width={44} allowDecimals={false} />
                    <Tooltip cursor={{ fill: "color-mix(in srgb, var(--brass) 7%, transparent)" }} content={<DayTooltip />} />
                    <Bar dataKey="boostedUnits" stackId="u" fill="var(--brass)" radius={[0, 0, 3, 3]} maxBarSize={28} />
                    <Bar dataKey="otherUnits" stackId="u" fill="var(--muted)" fillOpacity={0.38} radius={[3, 3, 0, 0]} maxBarSize={28} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          {/* Opportunities */}
          <section className="overflow-hidden rounded-xl border border-border bg-ink-raised">
            <div className="flex flex-wrap items-start justify-between gap-3 px-5 py-5">
              <div>
                <h2 className="inline-flex items-center gap-2 text-base font-semibold text-foreground">
                  <TrendingUp className="h-4 w-4 text-mint" />
                  Get featured on more pages
                </h2>
                <p className="mt-1 text-sm text-muted">
                  {opportunities.length} listing{opportunities.length === 1 ? "" : "s"} where another seller is shown. A boost puts you first among
                  offers at the same price; it never beats a cheaper offer.
                </p>
              </div>
              {tied.length > 0 && (
                <ActionButton onClick={boostAll} busy={busy === "all"} className="px-3.5 py-2 shadow-[0_8px_20px_-8px_var(--brass)]">
                  <Rocket className="h-4 w-4" />
                  Boost {tied.length} tied listing{tied.length === 1 ? "" : "s"}
                </ActionButton>
              )}
            </div>

            {opportunities.length === 0 ? (
              <div className="border-t border-border px-5 py-14 text-center">
                <Check className="mx-auto h-6 w-6 text-mint" />
                <p className="mt-2 font-medium text-foreground">You’re featured everywhere you have stock</p>
                <p className="mt-1 text-sm text-muted">Or another seller can’t be matched. See every listing on the Boost page.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[920px] text-sm">
                  <thead className="border-y border-border bg-ink/40 text-xs text-muted">
                    <tr>
                      <Th className="text-left">Listing</Th>
                      <Th hint="Lowest price of the other sellers on this product.">Lowest other</Th>
                      <Th hint="Price drop to match the lowest other offer.">Match price</Th>
                      <Th hint="Boost that puts you first at that price, and its fee on one sale.">Boost</Th>
                      <Th>Next step</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((o) => (
                      <tr key={o.offerId} className="border-b border-border transition-colors last:border-0 hover:bg-ink-hover/50">
                        <td className="px-5 py-3">
                          <p className="max-w-[420px] truncate font-medium text-foreground" title={listingTitle(o)}>
                            {listingTitle(o)}
                          </p>
                          <p className="mt-0.5 flex items-center gap-2 text-xs text-muted">
                            Your price {gbp(o.price)} <StandingPill l={o} />
                          </p>
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-foreground">{gbp(o.lowestOtherPrice)}</td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          {o.matchCut > 0 ? <span className="font-semibold text-mint">−{gbp(o.matchCut)}</span> : <span className="text-muted">Already matched</span>}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {o.suggestedRatePct === null ? (
                            <p className="text-muted" title={o.note}>
                              —
                            </p>
                          ) : (
                            <div>
                              <p className="font-semibold tabular-nums text-brass">{o.suggestedRatePct}%</p>
                              <p className="text-[11px] tabular-nums text-muted">
                                {gbp(boostFee(o.lowestOtherPrice ?? o.price, o.suggestedRatePct))} a sale
                              </p>
                            </div>
                          )}
                        </td>
                        <td className="px-5 py-3 text-right">
                          {o.state === "tied" && o.suggestedRatePct !== null ? (
                            <ActionButton onClick={() => boostOne(o)} busy={busy === o.offerId} className="w-32">
                              <Rocket className="h-3.5 w-3.5" />
                              Boost {o.suggestedRatePct}%
                            </ActionButton>
                          ) : o.lowestOtherPrice !== null ? (
                            <ActionButton
                              tone="mint"
                              onClick={() => matchPrice(o)}
                              busy={busy === o.offerId}
                              className="w-32"
                              title="Sets your price to the lowest other price. Then a boost can put you first."
                            >
                              <Scissors className="h-3.5 w-3.5" />
                              Match {gbp(o.lowestOtherPrice)}
                            </ActionButton>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {opportunities.length > 10 && (
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                className="flex w-full items-center justify-center gap-1.5 border-t border-border py-3 text-sm font-medium text-muted transition-colors hover:bg-ink-hover hover:text-foreground"
              >
                <ChevronDown className={`h-4 w-4 transition-transform ${expanded ? "rotate-180" : ""}`} />
                {expanded ? "Show less" : `Show ${opportunities.length - 10} more`}
              </button>
            )}
          </section>

          {/* Boosted listings */}
          <section className="overflow-hidden rounded-xl border border-border bg-ink-raised">
            <div className="flex flex-wrap items-start justify-between gap-3 px-5 py-5">
              <div>
                <h2 className="inline-flex items-center gap-2 text-base font-semibold text-foreground">
                  <Rocket className="h-4 w-4 text-brass" />
                  Your boosted listings
                </h2>
                <p className="mt-1 text-sm text-muted">
                  {active.length} listing{active.length === 1 ? "" : "s"} · boost fees {gbp(active.reduce((t, b) => t + b.stats.boostFees, 0))} on{" "}
                  {active.reduce((t, b) => t + b.stats.units, 0)} units since each boost started
                </p>
              </div>
            </div>

            {active.length === 0 ? (
              <div className="border-t border-border px-5 py-14 text-center">
                <div className="boost-orbit relative mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brass-soft text-brass">
                  <Rocket className="h-6 w-6" />
                </div>
                <p className="mt-4 font-semibold text-foreground">No listing has boost on</p>
                <p className="mt-1 text-sm text-muted">
                  Use a <b className="text-foreground">Boost</b> move above, or pick a listing on the{" "}
                  <Link href="/boost" className="font-medium text-mint hover:underline">
                    Boost page
                  </Link>
                  .
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-border border-t border-border">
                {active.map((b) => (
                  <BoostedRow key={`${b.id}-${b.ratePct}`} b={b} limits={limits} busy={busy === b.id} onSave={changeRate} onStop={stop} />
                ))}
              </ul>
            )}

            {past.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => setShowPast((v) => !v)}
                  className="flex w-full items-center justify-center gap-1.5 border-t border-border py-3 text-sm font-medium text-muted transition-colors hover:bg-ink-hover hover:text-foreground"
                >
                  <ChevronDown className={`h-4 w-4 transition-transform ${showPast ? "rotate-180" : ""}`} />
                  {showPast ? "Hide ended boosts" : `Ended boosts (${past.length})`}
                </button>
                {showPast && (
                  <ul className="divide-y divide-border border-t border-border">
                    {past.map((b) => (
                      <li key={b.id} className="flex flex-wrap items-center gap-4 px-5 py-3">
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-foreground">{listingTitle(b)}</p>
                          <p className="text-xs text-muted">
                            {b.ratePct}% · {shortDate(b.startedAt)} – {shortDate(b.endedAt)}
                          </p>
                        </div>
                        <StatsRow b={b} />
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </section>
        </>
      ) : null}

      <Toast toast={toast} />
    </div>
  );
}

/* ---------------------------------------------------------------- */

function BoostedRow({
  b,
  limits,
  busy,
  onSave,
  onStop,
}: {
  b: Boost;
  limits: { minPct: number; maxPct: number };
  busy: boolean;
  onSave: (b: Boost, pct: number) => void;
  onStop: (b: Boost) => void;
}) {
  const [pct, setPct] = useState(b.ratePct);
  const changed = pct !== b.ratePct;
  return (
    <li className="animate-fade-up flex flex-wrap items-center gap-4 px-5 py-3">
      <div className="min-w-0 flex-1">
        <Link href={`/boost?offer=${b.offerId}`} className="block truncate font-medium text-foreground hover:text-mint">
          {listingTitle(b)}
        </Link>
        <p className="text-xs text-muted">
          {b.price !== null ? (
            <>
              Your price {gbp(b.price)} · <span className="text-brass">{gbp(boostFee(b.price, pct))} a sale</span> ·{" "}
            </>
          ) : null}
          since {shortDate(b.startedAt)}
          {!b.offerActive ? <span className="text-danger"> · not on sale now</span> : null}
        </p>
      </div>
      <StatsRow b={b} />
      <div className="flex items-center gap-3">
        <BoostSlider value={pct} onChange={setPct} limits={limits} label={`Boost for ${listingTitle(b)}`} className="w-36" />
        {changed ? (
          <Button type="button" onClick={() => onSave(b, pct)} busy={busy} className="py-1.5">
            Save
          </Button>
        ) : null}
        <button
          type="button"
          onClick={() => onStop(b)}
          disabled={busy}
          aria-label={`Turn off boost for ${listingTitle(b)}`}
          title="Turn off boost"
          className="rounded-lg p-1.5 text-muted transition-colors hover:bg-ink-hover hover:text-foreground disabled:opacity-50"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </li>
  );
}

function StatsRow({ b }: { b: Boost }) {
  return (
    <div className="grid grid-cols-4 gap-4 text-right">
      <MiniStat label="Orders" value={b.stats.orders} />
      <MiniStat label="Units" value={b.stats.units} />
      <MiniStat label="Sales" value={gbp(b.stats.sales)} />
      <MiniStat label="Boost fees" value={gbp(b.stats.boostFees)} tone="brass" />
    </div>
  );
}

function Kpi({ icon: Icon, label, value, sub, hint, tone }: { icon: LucideIcon; label: string; value: string; sub: string; hint: string; tone?: "brass" }) {
  return (
    <div className="bg-ink-raised p-4">
      <p className="inline-flex items-center gap-1.5 text-xs text-muted" title={hint}>
        <Icon className="h-3.5 w-3.5" />
        {label}
        <Info className="h-3 w-3 opacity-70" />
      </p>
      <p className={`mt-2 text-2xl font-semibold tabular-nums ${tone === "brass" ? "text-brass" : "text-foreground"}`}>{value}</p>
      <p className="text-xs text-muted">{sub}</p>
    </div>
  );
}

function Legend({ items }: { items: Array<{ color: string; label: string }> }) {
  return (
    <div className="flex flex-wrap items-center gap-4 text-xs text-muted">
      {items.map((i) => (
        <span key={i.label} className="inline-flex items-center gap-1.5">
          <span className={`h-2.5 w-2.5 rounded-sm ${i.color}`} />
          {i.label}
        </span>
      ))}
    </div>
  );
}

function DayTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload?: { date: string; boostedUnits: number; otherUnits: number; boostFees: number } }>;
}) {
  const d = payload?.[0]?.payload;
  if (!active || !d) return null;
  return (
    <div className="min-w-44 rounded-lg border border-border bg-ink-raised px-3 py-2 text-xs shadow-[0_12px_30px_rgba(0,0,0,0.45)]">
      <p className="mb-1.5 font-semibold text-foreground">{shortDate(d.date)}</p>
      <TipRow color="bg-brass" label="With boost" value={String(d.boostedUnits)} />
      <TipRow color="bg-muted/50" label="Without boost" value={String(d.otherUnits)} />
      <div className="my-1.5 border-t border-border" />
      <TipRow color="bg-brass/60" label="Boost fees" value={gbp(d.boostFees)} />
    </div>
  );
}

function TipRow({ color, label, value }: { color: string; label: string; value: string }) {
  return (
    <p className="flex items-center gap-2 text-muted">
      <span className={`h-2 w-2 rounded-sm ${color}`} />
      {label}
      <span className="ml-auto font-medium tabular-nums text-foreground">{value}</span>
    </p>
  );
}

function Th({ children, hint, className = "text-right" }: { children: React.ReactNode; hint?: string; className?: string }) {
  return (
    <th className={`px-4 py-2.5 font-medium first:px-5 last:px-5 ${className}`}>
      <span className="inline-flex items-center gap-1" title={hint}>
        {children}
        {hint && <Info className="h-3 w-3 opacity-70" />}
      </span>
    </th>
  );
}
