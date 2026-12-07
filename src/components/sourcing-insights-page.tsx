"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  PackagePlus,
  Search,
  SearchX,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  TrendingUp,
  X,
} from "lucide-react";
import { Switch } from "@/components/listings-shared";
import { confirmedGaps, searchTerms, type SearchTerm, type Supply } from "@/lib/sourcing-data";

type Period = 30 | 90;
type SortKey = "searches" | "trend" | "term";
const PAGE_SIZES = [10, 25, 50, 100] as const;

const num = (n: number) => n.toLocaleString("en-GB");
const searchesOf = (t: SearchTerm, p: Period) => (p === 30 ? t.s30 : t.s90);
/** % change vs the period before; null when the term is new. */
const changeOf = (t: SearchTerm, p: Period) => {
  const prev = p === 30 ? t.prev30 : t.prev90;
  return prev ? ((searchesOf(t, p) - prev) / prev) * 100 : null;
};
const cantSupply = (s: Supply) => s.kind !== "stock";

export function SourcingInsightsView() {
  const [period, setPeriod] = useState<Period>(30);
  const [gapsOnly, setGapsOnly] = useState(false);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "searches", dir: -1 });
  const [size, setSize] = useState<(typeof PAGE_SIZES)[number]>(25);
  const [page, setPage] = useState(0);

  // Rank is by searches in the chosen period, whatever the table is sorted by.
  const ranked = useMemo(() => {
    const byVolume = [...searchTerms].sort((a, b) => searchesOf(b, period) - searchesOf(a, period));
    return byVolume.map((t, i) => ({ t, rank: i + 1 }));
  }, [period]);
  const top = ranked.length ? searchesOf(ranked[0].t, period) : 1;

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = ranked.filter(({ t }) => (!gapsOnly || cantSupply(t.supply)) && (!q || t.term.includes(q)));
    const val = ({ t }: (typeof list)[number]) =>
      sort.key === "searches" ? searchesOf(t, period) : sort.key === "trend" ? (changeOf(t, period) ?? Infinity) : t.term;
    return list.sort((a, b) => {
      const x = val(a);
      const y = val(b);
      return (x < y ? -1 : x > y ? 1 : 0) * sort.dir;
    });
  }, [ranked, gapsOnly, query, sort, period]);

  const pages = Math.max(1, Math.ceil(rows.length / size));
  const current = Math.min(page, pages - 1);
  const shown = rows.slice(current * size, current * size + size);

  const reset = () => setPage(0);
  const toggleSort = (key: SortKey) => {
    setSort((s) => (s.key === key ? { key, dir: s.dir === 1 ? -1 : 1 } : { key, dir: key === "term" ? 1 : -1 }));
    reset();
  };

  return (
    <div className="animate-fade-up w-full space-y-6 px-6 py-8 lg:px-10">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">Sourcing insights</h1>
          <p className="mt-1 text-sm text-muted">
            What customers search for on A1 Tech Deals, and where our catalogue falls short. Same data for every seller.
          </p>
        </div>
        <p className="text-sm text-muted tabular-nums">{num(searchTerms.length)} search terms</p>
      </header>

      {/* Confirmed gaps */}
      <section className="relative overflow-hidden rounded-2xl border border-border bg-ink-raised p-5">
        <div className="pointer-events-none absolute -top-20 -right-10 h-52 w-52 rounded-full bg-brass/10 blur-3xl" />
        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brass-soft text-brass">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-foreground">Confirmed catalogue gaps</h2>
              <p className="text-sm text-muted">
                Real products customers search for that we can’t currently offer. These are verified, not raw search noise.
              </p>
            </div>
          </div>
          <Link
            href="/my-products/add"
            className="inline-flex items-center gap-2 self-start rounded-lg bg-mint px-3.5 py-2 text-sm font-semibold text-on-accent transition-opacity hover:opacity-90 lg:self-auto"
          >
            <PackagePlus className="h-4 w-4" /> Add a product
          </Link>
        </div>
        <div className="relative mt-4 flex flex-wrap gap-2">
          {confirmedGaps.map((g) => {
            const on = query === g.term;
            return (
              <button
                key={g.term}
                type="button"
                onClick={() => {
                  setQuery(on ? "" : g.term);
                  reset();
                }}
                className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm transition-colors ${
                  on ? "bg-brass text-on-accent" : "bg-brass-soft text-brass hover:bg-brass/20"
                }`}
              >
                <span className="font-semibold">{g.term}</span>
                <span className={`text-xs tabular-nums ${on ? "opacity-80" : "opacity-70"}`}>{num(searchesOf(g, period))} searches</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Filters */}
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <Segmented
            value={period}
            options={[
              [30, "30 days"],
              [90, "90 days"],
            ]}
            onChange={(p) => {
              setPeriod(p);
              reset();
            }}
          />
          <label className="flex w-full items-center gap-2 rounded-lg border border-border bg-ink-raised px-3 py-2 text-sm text-muted focus-within:border-mint/50 sm:w-72">
            <Search className="h-4 w-4 shrink-0" />
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                reset();
              }}
              placeholder="Search terms, e.g. iphone 17"
              className="w-full bg-transparent text-foreground outline-none placeholder:text-muted"
            />
            {query && (
              <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="hover:text-foreground">
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </label>
          <div className="flex items-center gap-2 rounded-lg border border-border bg-ink-raised px-3 py-2 text-sm text-foreground">
            <Switch
              checked={gapsOnly}
              onChange={(v) => {
                setGapsOnly(v);
                reset();
              }}
              srOnlyLabel="Catalogue gaps only"
            />
            Catalogue gaps only
          </div>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted">
          Show
          <Segmented
            value={size}
            options={PAGE_SIZES.map((s) => [s, String(s)] as const)}
            onChange={(s) => {
              setSize(s);
              reset();
            }}
          />
          per page
        </div>
      </div>

      {/* Table */}
      <section className="overflow-hidden rounded-2xl border border-border bg-ink-raised">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b border-border bg-ink text-left text-xs text-muted">
                <th className="w-14 px-5 py-3 font-medium">#</th>
                <SortTh label="Customers searched for" k="term" sort={sort} onSort={toggleSort} />
                <SortTh label="Searches" k="searches" sort={sort} onSort={toggleSort} className="w-[30%]" />
                <SortTh label="Trend" k="trend" sort={sort} onSort={toggleSort} className="w-36" />
                <th className="w-40 px-5 py-3 text-right font-medium">Our supply</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {shown.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-14 text-center">
                    <SearchX className="mx-auto h-6 w-6 text-muted" />
                    <p className="mt-2 text-sm font-medium text-foreground">No search terms match</p>
                    <p className="text-sm text-muted">Try another term or turn off “Catalogue gaps only”.</p>
                  </td>
                </tr>
              ) : (
                shown.map(({ t, rank }) => {
                  const s = searchesOf(t, period);
                  return (
                    <tr key={t.term} className="transition-colors hover:bg-ink-hover/40">
                      <td className="px-5 py-3 text-xs text-muted tabular-nums">{rank}</td>
                      <td className="px-3 py-3">
                        <span className="font-medium text-foreground">{t.term}</span>
                        {t.supply.kind === "gap" && (
                          <span className="ml-2 rounded-full bg-brass px-1.5 py-0.5 text-[10px] font-semibold text-on-accent">Gap</span>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-3">
                          <span className="w-14 text-right font-semibold text-foreground tabular-nums">{num(s)}</span>
                          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-hover">
                            <span
                              className={`block h-full rounded-full ${cantSupply(t.supply) ? "bg-brass" : "bg-mint"}`}
                              style={{ width: `${Math.max(2, (s / top) * 100)}%` }}
                            />
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <Trend change={changeOf(t, period)} />
                      </td>
                      <td className="px-5 py-3 text-right">
                        <SupplyChip s={t.supply} />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          page={current}
          pages={pages}
          from={rows.length ? current * size + 1 : 0}
          to={Math.min(rows.length, (current + 1) * size)}
          total={rows.length}
          onPage={setPage}
        />
      </section>
    </div>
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

function SortTh({
  label,
  k,
  sort,
  onSort,
  className = "",
}: {
  label: string;
  k: SortKey;
  sort: { key: SortKey; dir: 1 | -1 };
  onSort: (k: SortKey) => void;
  className?: string;
}) {
  const on = sort.key === k;
  const Icon = !on ? ArrowUpDown : sort.dir === 1 ? ArrowUp : ArrowDown;
  return (
    <th className={`px-3 py-3 font-medium ${className}`} aria-sort={on ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
      <button type="button" onClick={() => onSort(k)} className={`inline-flex items-center gap-1 hover:text-foreground ${on ? "text-foreground" : ""}`}>
        {label}
        <Icon className={`h-3 w-3 ${on ? "text-mint" : "opacity-50"}`} />
      </button>
    </th>
  );
}

function Trend({ change }: { change: number | null }) {
  if (change === null) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-mint-soft px-2 py-0.5 text-[11px] font-semibold text-mint">
        <Sparkles className="h-3 w-3" /> New
      </span>
    );
  }
  const r = Math.round(change);
  if (Math.abs(r) < 3) return <span className="text-xs text-muted">Steady</span>;
  const up = r > 0;
  const Icon = up ? TrendingUp : TrendingDown;
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-medium tabular-nums ${up ? "text-mint" : "text-muted"}`}>
      <Icon className="h-3.5 w-3.5" />
      {up ? "+" : "−"}
      {Math.abs(r)}%
    </span>
  );
}

function SupplyChip({ s }: { s: Supply }) {
  if (s.kind === "gap") {
    return <span className="inline-flex rounded-full bg-brass-soft px-2 py-0.5 text-[11px] font-semibold text-brass">Not in catalogue</span>;
  }
  if (s.kind === "out") {
    return <span className="inline-flex rounded-full bg-danger-soft px-2 py-0.5 text-[11px] font-semibold text-danger">Out of stock</span>;
  }
  const low = s.units <= 3;
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${low ? "bg-brass-soft text-brass" : "bg-mint-soft text-mint"}`}>
      {num(s.units)} in stock
    </span>
  );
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
  // 1 … 4 5 6 … 10
  const nums: Array<number | "…"> = [];
  for (let i = 0; i < pages; i++) {
    if (i === 0 || i === pages - 1 || Math.abs(i - page) <= 1) nums.push(i);
    else if (nums[nums.length - 1] !== "…") nums.push("…");
  }
  return (
    <div className="flex flex-col gap-3 border-t border-border px-5 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
      <span className="text-muted tabular-nums">
        Showing <b className="font-medium text-foreground">{from}–{to}</b> of {num(total)}
      </span>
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
    </div>
  );
}
