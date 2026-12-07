"use client";

import Link from "next/link";
import { DateRangePicker, type DateRange } from "@/components/date-range-picker";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Check,
  ChevronDown,
  Eye,
  Info,
  MousePointerClick,
  PlayCircle,
  Rocket,
  Scissors,
  ShoppingBag,
  TrendingUp,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  bestMove,
  boostNet,
  cutNet,
  daily,
  DATA_END,
  DATA_START,
  opportunities as seed,
  type Opportunity,
} from "@/lib/adboost-data";

const gbp = (n: number) =>
  `£${n.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;


type Boosted = { id: string; title: string; price: number; pct: number };

export function AdBoostPageView() {
  const [range, setRange] = useState<DateRange>({ from: DATA_START, to: DATA_END });
  const [rows, setRows] = useState<Opportunity[]>(seed);
  const [boosted, setBoosted] = useState<Boosted[]>([]);
  const [expanded, setExpanded] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  const data = useMemo(() => daily.filter((d) => d.at >= range.from && d.at <= range.to), [range]);
  const days = data.length;
  const kpi = useMemo(() => {
    const sum = (k: "yours" | "others" | "sold" | "missed") => data.reduce((a, d) => a + d[k], 0);
    const views = sum("yours");
    const viewsMissed = sum("others");
    const sold = sum("sold");
    return {
      views,
      viewsMissed,
      sold,
      salesMissed: sum("missed"),
      perViews: sold ? Math.round(views / sold) : 0,
      share: views + viewsMissed ? views / (views + viewsMissed) : 0,
    };
  }, [data]);

  const sorted = useMemo(
    () => [...rows].sort((a, b) => b.salesMissed - a.salesMissed || b.viewsMissed - a.viewsMissed),
    [rows],
  );
  const visible = expanded ? sorted : sorted.slice(0, 10);
  const boostable = rows.filter((o) => bestMove(o) === "boost");
  const maxViews = Math.max(1, ...rows.map((r) => r.viewsMissed));

  const applyBoost = (list: Opportunity[]) => {
    const ids = new Set(list.map((o) => o.id));
    setRows((r) => r.filter((o) => !ids.has(o.id)));
    setBoosted((b) => [
      ...list.map((o) => ({ id: o.id, title: o.title, price: o.price, pct: o.boost ?? 5 })),
      ...b,
    ]);
    setToast(list.length === 1 ? `Boost ${list[0].boost}% on · ${list[0].title}` : `Boost on for ${list.length} listings`);
  };

  const applyCut = (o: Opportunity) => {
    setRows((r) => r.filter((x) => x.id !== o.id));
    setToast(`Price set to ${gbp(o.price - o.cut)} · ${o.title} is now featured`);
  };

  return (
    <div className="animate-fade-up w-full space-y-6 px-6 py-8 lg:px-10">
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="mt-1 flex h-10 w-10 items-center justify-center rounded-xl bg-brass-soft text-brass">
            <Rocket className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-foreground">AdBoost</h1>
            <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-muted">
              Paid only when a unit sells · Off, or 5–20%
              <Info className="h-3.5 w-3.5" aria-label="AdBoost fee is a % of the sale price" />
            </p>
          </div>
        </div>
        <Link
          href="/boost/explained"
          className="inline-flex items-center gap-2 self-start rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-ink-hover"
        >
          <PlayCircle className="h-4 w-4 text-mint" />
          AdBoost explained
        </Link>
      </header>

      {/* Views and sales */}
      <section className="rounded-xl border border-border bg-ink-raised">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5">
          <h2 className="inline-flex items-center gap-2 text-base font-semibold text-foreground">
            <Eye className="h-4 w-4 text-muted" />
            Views and sales
          </h2>
          <DateRangePicker value={range} onChange={setRange} min={DATA_START} max={DATA_END} />
        </div>

        {/* KPIs */}
        <div className="mx-5 mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border lg:grid-cols-4">
          <Kpi icon={Eye} label="Views on your offer" value={kpi.views} sub="while featured" hint="Views while your offer was the featured one." />
          <Kpi icon={ShoppingBag} label="Units you sold" value={kpi.sold} sub={kpi.sold ? `1 per ${kpi.perViews} views` : "no sales in this range"} hint="Units sold from those views." />
          <Kpi icon={MousePointerClick} label="Views you missed" value={kpi.viewsMissed} sub="you had stock" tone="brass" hint="Another seller was featured while you had stock." />
          <Kpi icon={TrendingUp} label="Sales you missed" value={kpi.salesMissed} sub="you had stock" tone="brass" hint="Units sold by the featured seller while you had stock." />
        </div>

        {/* Share of views */}
        <div className="mx-5 mt-4 flex items-center gap-4">
          <div className="flex h-2 flex-1 overflow-hidden rounded-full bg-ink-hover">
            <div className="h-full rounded-full bg-mint transition-[width] duration-500" style={{ width: `${kpi.share * 100}%` }} />
          </div>
          <p className="shrink-0 text-xs text-muted">
            You were shown for <b className="text-foreground">{Math.round(kpi.share * 100)}%</b> of views you could have had
          </p>
        </div>

        {/* Charts */}
        <div className="px-5 pb-5 pt-5">
          <Legend
            items={[
              { color: "bg-mint", label: "Your offer" },
              { color: "bg-muted/50", label: "Another seller shown, you had stock" },
            ]}
          />
          <div className="mt-3 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} syncId="adboost" margin={{ top: 4, right: 4, left: -16, bottom: 0 }} barCategoryGap="22%">
                <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 6" />
                <XAxis dataKey="date" hide />
                <YAxis tickLine={false} axisLine={false} tick={{ fill: "var(--muted)", fontSize: 11 }} width={44} />
                <Tooltip cursor={{ fill: "color-mix(in srgb, var(--mint) 7%, transparent)" }} content={<DayTooltip />} />
                <Bar dataKey="yours" stackId="v" fill="var(--mint)" radius={[0, 0, 3, 3]} maxBarSize={28} />
                <Bar dataKey="others" stackId="v" fill="var(--muted)" fillOpacity={0.38} radius={[3, 3, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 flex items-center justify-between">
            <p className="text-xs font-medium text-muted">Units sold</p>
            <Legend
              items={[
                { color: "bg-mint", label: "Sold" },
                { color: "bg-brass/60", label: "Missed" },
              ]}
            />
          </div>
          <div className="mt-2 h-28">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} syncId="adboost" margin={{ top: 4, right: 4, left: -16, bottom: 0 }} barCategoryGap="22%">
                <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 6" />
                <XAxis
                  dataKey="date"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "var(--muted)", fontSize: 11 }}
                  interval={days > 21 ? 6 : days > 10 ? 2 : 0}
                  dy={6}
                />
                <YAxis tickLine={false} axisLine={false} tick={{ fill: "var(--muted)", fontSize: 11 }} width={44} allowDecimals={false} />
                <Tooltip cursor={{ fill: "color-mix(in srgb, var(--mint) 7%, transparent)" }} content={<DayTooltip />} />
                <Bar dataKey="sold" stackId="u" fill="var(--mint)" radius={[0, 0, 3, 3]} maxBarSize={28} />
                <Bar dataKey="missed" stackId="u" fill="var(--brass)" fillOpacity={0.6} radius={[3, 3, 0, 0]} maxBarSize={28} />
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
              {rows.length} listings · you have stock, another seller is shown. We pick the cheaper fix for each.
            </p>
          </div>
          {boostable.length > 0 && (
            <button
              type="button"
              onClick={() => applyBoost(boostable)}
              className="inline-flex items-center gap-2 rounded-lg bg-brass px-3.5 py-2 text-sm font-semibold text-on-accent shadow-[0_8px_20px_-8px_var(--brass)] transition-opacity hover:opacity-90"
            >
              <Rocket className="h-4 w-4" />
              Boost {boostable.length} listing{boostable.length === 1 ? "" : "s"}
            </button>
          )}
        </div>

        {rows.length === 0 ? (
          <div className="border-t border-border px-5 py-14 text-center">
            <Check className="mx-auto h-6 w-6 text-mint" />
            <p className="mt-2 font-medium text-foreground">You’re featured everywhere you have stock</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-sm">
              <thead className="border-y border-border bg-ink/40 text-xs text-muted">
                <tr>
                  <Th className="text-left">Listing</Th>
                  <Th hint="Units the featured seller sold while you had stock.">Sales missed</Th>
                  <Th hint="Views shown to another seller while you had stock.">Views missed</Th>
                  <Th hint="Price drop needed to become the featured offer.">Price cut</Th>
                  <Th hint="Boost % that gets you featured without changing price.">Boost</Th>
                  <Th hint="The option that costs you less per sale.">Best move</Th>
                </tr>
              </thead>
              <tbody>
                {visible.map((o) => {
                  const best = bestMove(o);
                  return (
                    <tr key={o.id} className="border-b border-border transition-colors last:border-0 hover:bg-ink-hover/50">
                      <td className="px-5 py-3">
                        <p className="max-w-[440px] truncate font-medium text-foreground" title={o.title}>
                          {o.title}
                        </p>
                        <p className="text-xs text-muted">Your price {gbp(o.price)}</p>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className={`font-semibold tabular-nums ${o.salesMissed > 0 ? "text-brass" : "text-muted"}`}>
                          {o.salesMissed}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <span className="h-1 w-14 overflow-hidden rounded-full bg-ink-hover">
                            <span className="block h-full rounded-full bg-muted/60" style={{ width: `${(o.viewsMissed / maxViews) * 100}%` }} />
                          </span>
                          <span className="w-8 text-right tabular-nums text-foreground">{o.viewsMissed}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Option
                          winner={best === "cut"}
                          tone="mint"
                          main={`−${gbp(o.cut)}`}
                          sub={`${gbp(cutNet(o.cut))} less a sale`}
                        />
                      </td>
                      <td className="px-4 py-3">
                        {o.boost == null ? (
                          <p className="text-right text-muted" title="Boost alone can’t win this page">—</p>
                        ) : (
                          <Option
                            winner={best === "boost"}
                            tone="brass"
                            main={`${o.boost}%`}
                            sub={`${gbp(boostNet(o.price, o.boost))} less a sale`}
                          />
                        )}
                      </td>
                      <td className="px-5 py-3 text-right">
                        {best === "boost" ? (
                          <button
                            type="button"
                            onClick={() => applyBoost([o])}
                            className="inline-flex w-28 items-center justify-center gap-1.5 rounded-lg bg-brass px-3 py-1.5 text-sm font-semibold text-on-accent transition-opacity hover:opacity-90"
                          >
                            <Rocket className="h-3.5 w-3.5" />
                            Boost {o.boost}%
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => applyCut(o)}
                            className="inline-flex w-28 items-center justify-center gap-1.5 rounded-lg border border-mint/40 bg-mint-soft px-3 py-1.5 text-sm font-semibold text-mint transition-colors hover:bg-mint/25"
                          >
                            <Scissors className="h-3.5 w-3.5" />
                            Cut {gbp(o.cut).replace(".00", "")}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {rows.length > 10 && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="flex w-full items-center justify-center gap-1.5 border-t border-border py-3 text-sm font-medium text-muted transition-colors hover:bg-ink-hover hover:text-foreground"
          >
            <ChevronDown className={`h-4 w-4 transition-transform ${expanded ? "rotate-180" : ""}`} />
            {expanded ? "Show less" : `Show ${rows.length - 10} more`}
          </button>
        )}
      </section>

      {/* Boosted listings */}
      <section className="overflow-hidden rounded-xl border border-border bg-ink-raised">
        <div className="px-5 py-5">
          <h2 className="inline-flex items-center gap-2 text-base font-semibold text-foreground">
            <Rocket className="h-4 w-4 text-brass" />
            Your boosted listings
          </h2>
          <p className="mt-1 text-sm text-muted">
            {boosted.length} listing{boosted.length === 1 ? "" : "s"} · boost paid £0 on 0 sales
          </p>
        </div>

        {boosted.length === 0 ? (
          <div className="border-t border-border px-5 py-14 text-center">
            <div className="boost-orbit relative mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brass-soft text-brass">
              <Rocket className="h-6 w-6" />
            </div>
            <p className="mt-4 font-semibold text-foreground">No listing has boost on</p>
            <p className="mt-1 text-sm text-muted">
              Use a <b className="text-foreground">Boost</b> move above, or set a boost from any listing’s side panel.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-border border-t border-border">
            {boosted.map((b) => (
              <li key={b.id} className="animate-fade-up flex flex-wrap items-center gap-4 px-5 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-foreground">{b.title}</p>
                  <p className="text-xs text-muted">
                    Your price {gbp(b.price)} · <span className="text-brass">{gbp(boostNet(b.price, b.pct))} a sale</span>
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={5}
                    max={20}
                    value={b.pct}
                    onChange={(e) =>
                      setBoosted((all) => all.map((x) => (x.id === b.id ? { ...x, pct: Number(e.target.value) } : x)))
                    }
                    aria-label={`Boost for ${b.title}`}
                    className="boost-range w-36"
                    style={{ ["--fill" as string]: `${((b.pct - 5) / 15) * 100}%` }}
                  />
                  <span className="w-10 text-right text-sm font-semibold tabular-nums text-brass">{b.pct}%</span>
                  <button
                    type="button"
                    onClick={() => {
                      setBoosted((all) => all.filter((x) => x.id !== b.id));
                      const original = seed.find((o) => o.id === b.id);
                      if (original) setRows((r) => [...r, original]);
                    }}
                    aria-label={`Turn off boost for ${b.title}`}
                    className="rounded-lg p-1.5 text-muted transition-colors hover:bg-ink-hover hover:text-foreground"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {toast &&
        createPortal(
        <div
          role="status"
          className="animate-fade-up fixed bottom-6 left-1/2 z-50 flex max-w-[90vw] -translate-x-1/2 items-center gap-2 rounded-full border border-border bg-ink-raised px-4 py-2.5 text-sm text-foreground shadow-[0_18px_50px_-12px_rgba(0,0,0,0.6)]"
        >
          <Check className="h-4 w-4 shrink-0 text-mint" />
          <span className="truncate">{toast}</span>
        </div>,
          document.body,
        )}
    </div>
  );
}

/* ---------------------------------------------------------------- */

function Kpi({
  icon: Icon,
  label,
  value,
  sub,
  hint,
  tone,
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  sub: string;
  hint: string;
  tone?: "brass";
}) {
  return (
    <div className="bg-ink-raised p-4">
      <p className="inline-flex items-center gap-1.5 text-xs text-muted" title={hint}>
        <Icon className="h-3.5 w-3.5" />
        {label}
        <Info className="h-3 w-3 opacity-70" />
      </p>
      <p className={`mt-2 text-2xl font-semibold tabular-nums ${tone === "brass" ? "text-brass" : "text-foreground"}`}>
        {value.toLocaleString("en-GB")}
      </p>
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
  label,
}: {
  active?: boolean;
  payload?: Array<{ payload?: { yours: number; others: number; sold: number; missed: number } }>;
  label?: string;
}) {
  const d = payload?.[0]?.payload;
  if (!active || !d) return null;
  return (
    <div className="min-w-44 rounded-lg border border-border bg-ink-raised px-3 py-2 text-xs shadow-[0_12px_30px_rgba(0,0,0,0.45)]">
      <p className="mb-1.5 font-semibold text-foreground">{label}</p>
      <TipRow color="bg-mint" label="Your views" value={d.yours} />
      <TipRow color="bg-muted/50" label="Views missed" value={d.others} />
      <div className="my-1.5 border-t border-border" />
      <TipRow color="bg-mint" label="Sold" value={d.sold} />
      <TipRow color="bg-brass/60" label="Sales missed" value={d.missed} />
    </div>
  );
}

function TipRow({ color, label, value }: { color: string; label: string; value: number }) {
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

/** One of the two fixes; the cheaper one is highlighted as the winner. */
function Option({ winner, tone, main, sub }: { winner: boolean; tone: "mint" | "brass"; main: string; sub: string }) {
  const color = tone === "mint" ? "text-mint" : "text-brass";
  return (
    <div className={`text-right transition-opacity ${winner ? "" : "opacity-50"}`}>
      <p className={`inline-flex items-center gap-1 font-semibold tabular-nums ${winner ? color : "text-foreground"}`}>
        {winner && <Check className="h-3.5 w-3.5" />}
        {main}
      </p>
      <p className="text-[11px] tabular-nums text-muted">{sub}</p>
    </div>
  );
}
