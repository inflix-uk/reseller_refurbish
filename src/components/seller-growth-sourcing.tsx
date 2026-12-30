"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Search, SearchX, Sparkles, TrendingDown, TrendingUp, X } from "lucide-react";
import { api } from "@/lib/api";
import { gbp } from "@/lib/format";
import { Card, ErrorNote, Loading, Page, PageHeader, Pill, Stat, inputCls } from "@/components/ui";

type Position = "cheapest" | "tied" | "above" | "not live" | "only seller";

type Row = {
  variantId: string;
  productId: string | null;
  productName: string;
  variantName: string;
  brand: string;
  category: string;
  inCatalogue: boolean;
  units: number;
  prevUnits: number;
  orders: number;
  trend: number | null;
  sellers: number;
  supply: "none" | "few" | "ok";
  priceRange: { min: number; max: number; median: number | null } | null;
  you: {
    price: number;
    live: boolean;
    rank: number | null;
    of: number;
    lowestOther: number | null;
    gap: number | null;
    position: Position;
  } | null;
};

type Data = {
  days: number;
  summary: {
    units: number;
    variantsSold: number;
    gaps: number;
    fewSellers: number;
    yourListings: number;
    yourCheapest: number;
    yourAbove: number;
  };
  fewSellers: number;
  brands: string[];
  items: Row[];
};

type Period = 30 | 90 | 365;
type View = "all" | "fast" | "gaps" | "mine";

const PERIODS: Array<[Period, string]> = [
  [30, "30 days"],
  [90, "90 days"],
  [365, "12 months"],
];
const VIEWS: Array<[View, string]> = [
  ["all", "All"],
  ["fast", "Fast sellers"],
  ["gaps", "Supply gaps"],
  ["mine", "My listings"],
];
const PAGE_SIZE = 25;

const num = (n: number) => n.toLocaleString("en-GB");
const ordinal = (n: number) => {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
};

const POSITION: Record<Position, { label: string; tone: "mint" | "brass" | "danger" | "muted" }> = {
  cheapest: { label: "Cheapest", tone: "mint" },
  "only seller": { label: "Only seller", tone: "mint" },
  tied: { label: "Tied", tone: "brass" },
  above: { label: "Above lowest", tone: "danger" },
  "not live": { label: "Not live", tone: "muted" },
};

export function SellerSourcing() {
  const [period, setPeriod] = useState<Period>(30);
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<View>("all");
  const [q, setQ] = useState("");
  const [brand, setBrand] = useState("");
  const [page, setPage] = useState(0);

  const load = useCallback(() => {
    api<Data>(`/seller/sourcing?days=${period}`)
      .then((r) => {
        setError("");
        setData(r);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [period]);

  useEffect(load, [load]);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    let list = (data?.items || []).filter(
      (r) =>
        (!brand || r.brand === brand) &&
        (!needle || `${r.productName} ${r.variantName}`.toLowerCase().includes(needle)),
    );
    if (view === "fast") list = list.filter((r) => r.units > 0).sort((a, b) => b.units - a.units);
    if (view === "gaps")
      list = list
        .filter((r) => r.supply !== "ok")
        .sort((a, b) => b.units - a.units || b.prevUnits - a.prevUnits || a.sellers - b.sellers);
    if (view === "mine") list = list.filter((r) => r.you);
    return list;
  }, [data, view, q, brand]);

  const counts = useMemo(() => {
    const items = data?.items || [];
    return {
      all: items.length,
      fast: items.filter((r) => r.units > 0).length,
      gaps: items.filter((r) => r.supply !== "ok").length,
      mine: items.filter((r) => r.you).length,
    } as Record<View, number>;
  }, [data]);

  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const shown = rows.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE);
  const top = Math.max(1, ...rows.map((r) => r.units));
  const s = data?.summary;
  const periodLabel = PERIODS.find(([p]) => p === period)?.[1] || "";

  return (
    <Page>
      <PageHeader
        title="Sourcing insights"
        sub="What sells on Refurb Market, where few sellers have stock, and how your prices compare. Other sellers are never named."
      />

      <div className="flex flex-wrap items-center gap-3">
        <Segmented
          value={period}
          options={PERIODS}
          onChange={(p) => {
            if (p !== period) setLoading(true);
            setPeriod(p);
            setPage(0);
          }}
        />
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            aria-label="Search products"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(0);
            }}
            placeholder="Product or variant"
            className={`${inputCls} pr-8 pl-9`}
          />
          {q ? (
            <button
              type="button"
              onClick={() => setQ("")}
              aria-label="Clear search"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
        <select
          aria-label="Brand"
          value={brand}
          onChange={(e) => {
            setBrand(e.target.value);
            setPage(0);
          }}
          className={`${inputCls} w-auto`}
        >
          <option value="">All brands</option>
          {(data?.brands || []).map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
      </div>

      {error ? (
        <ErrorNote
          message={error}
          onRetry={() => {
            setLoading(true);
            load();
          }}
        />
      ) : null}

      {s ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          <Stat label={`Units sold · ${periodLabel}`} value={num(s.units)} hint="All sellers and Refurb Market" />
          <Stat label="Variants sold" value={num(s.variantsSold)} />
          <Stat label="Selling, no seller stock" value={num(s.gaps)} tone={s.gaps ? "brass" : undefined} hint="Demand with no live seller offer" />
          <Stat label={`Selling, ${data?.fewSellers === 2 ? "1–2" : "few"} sellers`} value={num(s.fewSellers)} tone={s.fewSellers ? "brass" : undefined} />
          <Stat
            label="Your listings"
            value={`${num(s.yourCheapest)} cheapest`}
            hint={`${num(s.yourAbove)} above the lowest price · ${num(s.yourListings)} in total`}
            tone="mint"
          />
        </div>
      ) : null}

      <div className="flex flex-wrap gap-1 self-start rounded-lg border border-border p-0.5" role="tablist">
        {VIEWS.map(([v, label]) => (
          <button
            key={v}
            type="button"
            role="tab"
            aria-selected={view === v}
            onClick={() => {
              setView(v);
              setPage(0);
            }}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              view === v ? "bg-mint-soft text-mint" : "text-muted hover:text-foreground"
            }`}
          >
            {label} <span className="opacity-70">{counts[v]}</span>
          </button>
        ))}
      </div>

      <Card className="overflow-hidden">
        {loading && !data ? (
          <Loading label="Loading insights" />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1000px] text-sm">
                <thead>
                  <tr className="border-b border-border bg-ink text-left text-xs text-muted">
                    <th className="px-5 py-3 font-medium">Product</th>
                    <th className="w-[22%] px-3 py-3 font-medium">Units sold</th>
                    <th className="px-3 py-3 text-right font-medium">Orders</th>
                    <th className="px-3 py-3 font-medium">Sellers</th>
                    <th className="px-3 py-3 text-right font-medium">Live prices</th>
                    <th className="px-3 py-3 font-medium">You</th>
                    <th className="px-5 py-3 text-right font-medium" />
                  </tr>
                </thead>
                <tbody className={`divide-y divide-border ${loading ? "opacity-60" : ""}`}>
                  {shown.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-14 text-center">
                        <SearchX className="mx-auto h-6 w-6 text-muted" />
                        <p className="mt-2 text-sm font-medium text-foreground">Nothing matches</p>
                        <p className="text-sm text-muted">Try a longer period, another view or a different search.</p>
                      </td>
                    </tr>
                  ) : (
                    shown.map((r) => (
                      <tr key={r.variantId} className="transition-colors hover:bg-ink-hover/40">
                        <td className="px-5 py-3">
                          <p className="max-w-[360px] truncate font-medium text-foreground" title={r.productName}>
                            {r.productName}
                          </p>
                          <p className="max-w-[360px] truncate text-xs text-muted" title={r.variantName}>
                            {r.variantName || "—"}
                            {r.brand ? ` · ${r.brand}` : ""}
                          </p>
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-3">
                            <span className="w-10 text-right font-semibold text-foreground tabular-nums">{num(r.units)}</span>
                            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-hover">
                              <span
                                className={`block h-full rounded-full ${r.supply === "ok" ? "bg-mint" : "bg-brass"}`}
                                style={{ width: `${r.units ? Math.max(3, (r.units / top) * 100) : 0}%` }}
                              />
                            </span>
                            <Trend change={r.trend} units={r.units} />
                          </div>
                        </td>
                        <td className="px-3 py-3 text-right text-foreground tabular-nums">{num(r.orders)}</td>
                        <td className="px-3 py-3">
                          <SupplyPill r={r} />
                        </td>
                        <td className="px-3 py-3 text-right tabular-nums">
                          {r.priceRange ? (
                            <>
                              <p className="text-foreground">
                                {r.priceRange.min === r.priceRange.max
                                  ? gbp(r.priceRange.min)
                                  : `${gbp(r.priceRange.min)} – ${gbp(r.priceRange.max)}`}
                              </p>
                              {r.priceRange.median !== null && r.priceRange.min !== r.priceRange.max ? (
                                <p className="text-xs text-muted">median {gbp(r.priceRange.median)}</p>
                              ) : null}
                            </>
                          ) : (
                            <span className="text-muted">—</span>
                          )}
                        </td>
                        <td className="px-3 py-3">
                          <YouCell r={r} />
                        </td>
                        <td className="px-5 py-3 text-right">
                          <Action r={r} />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <Pagination
              page={current}
              pages={pages}
              from={rows.length ? current * PAGE_SIZE + 1 : 0}
              to={Math.min(rows.length, (current + 1) * PAGE_SIZE)}
              total={rows.length}
              onPage={setPage}
            />
          </>
        )}
      </Card>

      <p className="text-xs text-muted">
        Units count paid orders. Sellers and prices count live offers (on, in stock) from approved sellers. Trend compares with
        the {periodLabel} before.
      </p>
    </Page>
  );
}

/* ---------------------------------------------------------------- */

function Segmented<T extends string | number>({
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

function Trend({ change, units }: { change: number | null; units: number }) {
  if (change === null) {
    return (
      <span className="inline-flex w-16 items-center gap-1 text-[11px] font-semibold text-mint">
        <Sparkles className="h-3 w-3" /> New
      </span>
    );
  }
  if (!units && !change) return <span className="w-16" />;
  if (Math.abs(change) < 3) return <span className="w-16 text-xs text-muted">Steady</span>;
  const up = change > 0;
  const Icon = up ? TrendingUp : TrendingDown;
  return (
    <span className={`inline-flex w-16 items-center gap-1 text-xs font-medium tabular-nums ${up ? "text-mint" : "text-muted"}`}>
      <Icon className="h-3.5 w-3.5" />
      {up ? "+" : "−"}
      {Math.abs(change)}%
    </span>
  );
}

function SupplyPill({ r }: { r: Row }) {
  if (r.supply === "none") return <Pill tone="brass">No sellers</Pill>;
  if (r.supply === "few") return <Pill tone="brass">{r.sellers === 1 ? "1 seller" : `${r.sellers} sellers`}</Pill>;
  return <Pill>{r.sellers} sellers</Pill>;
}

function YouCell({ r }: { r: Row }) {
  const y = r.you;
  if (!y) return <span className="text-xs text-muted">Not listed</span>;
  const p = POSITION[y.position];
  return (
    <div>
      <div className="flex items-center gap-2">
        <span className="font-medium text-foreground tabular-nums">{gbp(y.price)}</span>
        <Pill tone={p.tone}>{p.label}</Pill>
      </div>
      <p className="mt-0.5 text-xs text-muted tabular-nums">
        {y.rank ? `${ordinal(y.rank)} of ${y.of}` : "Off or out of stock"}
        {y.gap !== null && y.gap > 0 ? ` · ${gbp(y.gap)} above lowest` : ""}
        {y.gap !== null && y.gap < 0 ? ` · ${gbp(-y.gap)} below next` : ""}
      </p>
    </div>
  );
}

function Action({ r }: { r: Row }) {
  const cls =
    "inline-flex items-center justify-center rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-ink-hover";
  if (!r.you && r.inCatalogue) {
    return (
      <Link href={`/products?q=${encodeURIComponent(r.productName)}`} className={cls}>
        List it
      </Link>
    );
  }
  if (r.you && (r.you.position === "above" || r.you.position === "tied")) {
    return (
      <Link href="/listings" className={cls}>
        Reprice
      </Link>
    );
  }
  return null;
}

function Pagination({
  page,
  pages,
  from,
  to,
  total,
  onPage,
}: {
  page: number;
  pages: number;
  from: number;
  to: number;
  total: number;
  onPage: (p: number) => void;
}) {
  const nums: Array<number | "…"> = [];
  for (let i = 0; i < pages; i++) {
    if (i === 0 || i === pages - 1 || Math.abs(i - page) <= 1) nums.push(i);
    else if (nums[nums.length - 1] !== "…") nums.push("…");
  }
  return (
    <div className="flex flex-col gap-3 border-t border-border px-5 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
      <span className="text-muted tabular-nums">
        Showing{" "}
        <b className="font-medium text-foreground">
          {from}–{to}
        </b>{" "}
        of {num(total)}
      </span>
      {pages > 1 ? (
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onPage(page - 1)}
            disabled={page === 0}
            aria-label="Previous page"
            className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-muted hover:bg-ink-hover hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" /> Previous
          </button>
          {nums.map((n, i) =>
            n === "…" ? (
              <span key={`gap-${i}`} className="px-1.5 text-muted">
                …
              </span>
            ) : (
              <button
                key={n}
                type="button"
                onClick={() => onPage(n)}
                aria-current={n === page ? "page" : undefined}
                className={`h-8 min-w-8 rounded-lg px-2 tabular-nums transition-colors ${
                  n === page ? "bg-mint font-semibold text-on-accent" : "text-muted hover:bg-ink-hover hover:text-foreground"
                }`}
              >
                {n + 1}
              </button>
            ),
          )}
          <button
            type="button"
            onClick={() => onPage(page + 1)}
            disabled={page >= pages - 1}
            aria-label="Next page"
            className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-muted hover:bg-ink-hover hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
          >
            Next <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
