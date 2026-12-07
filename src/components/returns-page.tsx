"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Clock,
  Download,
  PackageOpen,
  Percent,
  PoundSterling,
  Search,
  Truck,
  X,
  type LucideIcon,
} from "lucide-react";
import { DateRangePicker, type DateRange } from "@/components/date-range-picker";
import {
  RETURNS_END,
  RETURNS_START,
  returns,
  returnsInsights,
  type ReturnItem,
  type ReturnStatus,
  type TrackingState,
} from "@/lib/returns-data";

type TabKey = "action" | "all" | "Pending review" | "Approved" | "Shipped back" | "Received" | "Refunded" | "Completed" | "Rejected";
type TypeKey = "all" | "Return" | "Warranty";

const TABS: Array<{ key: TabKey; label: string; match: (r: ReturnItem) => boolean }> = [
  { key: "action", label: "Needs your action", match: (r) => r.status === "Received" },
  { key: "all", label: "All", match: () => true },
  { key: "Pending review", label: "Pending review", match: (r) => r.status === "Pending review" },
  { key: "Approved", label: "Approved", match: (r) => r.status === "Approved" },
  { key: "Shipped back", label: "Shipped back", match: (r) => r.status === "Shipped back" },
  { key: "Received", label: "Received", match: (r) => r.status === "Received" },
  { key: "Refunded", label: "Refunded", match: (r) => r.refunded },
  { key: "Completed", label: "Completed", match: (r) => r.status === "Completed" },
  { key: "Rejected", label: "Rejected", match: (r) => r.status === "Rejected" },
];

export const RETURN_STATUS_STYLE: Record<ReturnStatus, string> = {
  "Pending review": "bg-ink-hover text-muted",
  Approved: "bg-mint-soft text-mint",
  "Shipped back": "bg-ink-hover text-foreground",
  Received: "bg-brass-soft text-brass",
  Completed: "bg-ink-hover text-foreground",
  Rejected: "bg-danger-soft text-danger",
};

const TRACK_STYLE: Record<TrackingState, string> = {
  Pending: "bg-ink-hover text-muted",
  "In Transit": "bg-brass-soft text-brass",
  Delivered: "bg-mint-soft text-mint",
};

const PAGE_SIZES = [10, 20, 40] as const;
/** 1-based page list with gaps: 1 … 4 5 6 … 10 */
function pageNumbers(current: number, pages: number) {
  const out: Array<number | "…"> = [];
  for (let n = 1; n <= pages; n++) {
    if (n === 1 || n === pages || Math.abs(n - current) <= 1) out.push(n);
    else if (out[out.length - 1] !== "…") out.push("…");
  }
  return out;
}

const gbp = (n: number) => `£${n.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const fmtDate = (d: Date) => d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

export function ReturnsPageView() {
  const [tab, setTab] = useState<TabKey>("all");
  const [type, setType] = useState<TypeKey>("all");
  const [query, setQuery] = useState("");
  const [range, setRange] = useState<DateRange>({ from: RETURNS_START, to: RETURNS_END });
  const [desc, setDesc] = useState(true);
  const [page, setPage] = useState(1);
  const [PAGE, setPageSize] = useState<(typeof PAGE_SIZES)[number]>(10);
  const [insightsOpen, setInsightsOpen] = useState(false);
  const router = useRouter();
  const hrefOf = (r: ReturnItem) => `/returns/${r.id.replace("RTN-", "")}`;

  const base = useMemo(() => {
    const q = query.trim().toLowerCase();
    const from = new Date(range.from.getFullYear(), range.from.getMonth(), range.from.getDate());
    const to = new Date(range.to.getFullYear(), range.to.getMonth(), range.to.getDate(), 23, 59);
    return returns.filter(
      (r) =>
        (type === "all" || r.type === type) &&
        r.date >= from &&
        r.date <= to &&
        (!q || [r.id, r.order, r.customer, r.product].some((v) => v.toLowerCase().includes(q))),
    );
  }, [type, query, range]);

  const counts = useMemo(
    () => Object.fromEntries(TABS.map((t) => [t.key, base.filter(t.match).length])) as Record<TabKey, number>,
    [base],
  );

  const rows = useMemo(() => {
    const t = TABS.find((x) => x.key === tab)!;
    return base.filter(t.match).sort((a, b) => (desc ? +b.date - +a.date : +a.date - +b.date));
  }, [base, tab, desc]);

  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const current = Math.min(page, pages);
  const visible = rows.slice((current - 1) * PAGE, current * PAGE);
  const go = (fn: () => void) => {
    fn();
    setPage(1);
  };

  return (
    <div className="animate-fade-up w-full space-y-5 px-6 py-8 lg:px-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">Returns</h1>
          <p className="mt-1 text-sm text-muted">Returns and warranty claims, from request to refund.</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/returns/guide" className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-mint transition-colors hover:bg-mint-soft">
            <BookOpen className="h-4 w-4" />
            How returns work
          </Link>
          <button type="button" className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-ink-hover">
            <Download className="h-4 w-4 text-muted" />
            Export CSV
          </button>
        </div>
      </header>

      {/* Insights */}
      <section className="overflow-hidden rounded-xl border border-border bg-ink-raised">
        <button
          type="button"
          onClick={() => setInsightsOpen((v) => !v)}
          aria-expanded={insightsOpen}
          className="flex w-full items-center gap-3 px-5 py-3.5 text-left transition-colors hover:bg-ink-hover/40"
        >
          <span className="text-sm font-semibold text-foreground">Returns insights</span>
          {!insightsOpen && (
            <span className="hidden truncate text-xs text-muted sm:inline">
              {returnsInsights.returnRate}% return rate · {returnsInsights.avgAckHours}h avg. to acknowledge · {gbp(returnsInsights.refundedValue)} refunded
            </span>
          )}
          <ChevronDown className={`ml-auto h-4 w-4 text-muted transition-transform ${insightsOpen ? "rotate-180" : ""}`} />
        </button>
        {insightsOpen && <Insights base={base} />}
      </section>

      {/* Status tabs */}
      <div className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto border-b border-border px-1" role="tablist">
        {TABS.map((t) => {
          const on = tab === t.key;
          const n = counts[t.key];
          return (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => go(() => setTab(t.key))}
              className={`relative inline-flex shrink-0 items-center gap-2 px-3 pb-3 pt-1.5 text-sm transition-colors ${
                on ? "font-medium text-foreground" : "text-muted hover:text-foreground"
              }`}
            >
              {t.key === "action" && n > 0 && <span className="h-1.5 w-1.5 rounded-full bg-brass" />}
              {t.label}
              {n > 0 && t.key !== "action" && (
                <span className={`rounded-full px-1.5 py-px text-[11px] tabular-nums ${on ? "bg-mint text-on-accent" : "bg-ink-hover text-muted"}`}>{n}</span>
              )}
              {t.key === "action" && n > 0 && (
                <span className="rounded-full bg-brass px-1.5 py-px text-[11px] font-semibold tabular-nums text-on-accent">{n}</span>
              )}
              {on && <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-mint" />}
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
        <label className="flex w-full items-center gap-2 rounded-lg border border-border bg-ink px-3 py-2 text-sm text-muted focus-within:border-mint/50 xl:w-[380px]">
          <Search className="h-4 w-4 shrink-0" />
          <input
            value={query}
            onChange={(e) => go(() => setQuery(e.target.value))}
            placeholder="Search RTN, order, or customer…"
            className="w-full bg-transparent text-foreground outline-none placeholder:text-muted"
          />
          {query && (
            <button type="button" onClick={() => go(() => setQuery(""))} aria-label="Clear search" className="hover:text-foreground">
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </label>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-border bg-ink p-0.5">
            {(
              [
                ["all", "All types"],
                ["Return", "Returns"],
                ["Warranty", "Warranty claims"],
              ] as const
            ).map(([k, l]) => (
              <button
                key={k}
                type="button"
                onClick={() => go(() => setType(k))}
                aria-pressed={type === k}
                className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
                  type === k ? "bg-ink-hover font-medium text-foreground shadow-sm" : "text-muted hover:text-foreground"
                }`}
              >
                {l}
              </button>
            ))}
          </div>
          <DateRangePicker value={range} onChange={(r) => go(() => setRange(r))} min={RETURNS_START} max={RETURNS_END} />
        </div>

        <div className="flex items-center gap-4 xl:ml-auto">
          <div className="flex items-center gap-2 text-sm text-muted">
            Show
            <div className="inline-flex rounded-lg border border-border bg-ink p-0.5" role="group" aria-label="Returns per page">
              {PAGE_SIZES.map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={PAGE === s}
                  onClick={() => go(() => setPageSize(s))}
                  className={`rounded-md px-2.5 py-1 text-xs tabular-nums transition-colors ${
                    PAGE === s ? "bg-ink-hover font-semibold text-foreground shadow-sm" : "text-muted hover:text-foreground"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
            per page
          </div>
          <p className="text-sm text-muted">
            <b className="font-semibold tabular-nums text-foreground">{rows.length}</b> total
          </p>
        </div>
      </div>

      {/* Table */}
      <section className="overflow-hidden rounded-xl border border-border bg-ink-raised">
        {rows.length === 0 ? (
          <Empty tab={tab} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1180px] text-left text-sm">
              <thead className="border-b border-border bg-ink/40 text-xs text-muted">
                <tr>
                  <th className="px-5 py-3 font-medium">Return</th>
                  <th className="px-3 py-3 font-medium">Product</th>
                  <th className="px-3 py-3 font-medium">Customer</th>
                  <th className="px-3 py-3 font-medium">Reason</th>
                  <th className="px-3 py-3 font-medium">Type</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-3 py-3 font-medium">Tracking</th>
                  <th className="px-3 py-3 font-medium">
                    <button type="button" onClick={() => setDesc((v) => !v)} className="inline-flex items-center gap-1 hover:text-foreground">
                      Date {desc ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />}
                    </button>
                  </th>
                  <th className="px-5 py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((r) => (
                  <tr
                    key={r.id}
                    onClick={() => router.push(hrefOf(r))}
                    className="group cursor-pointer border-b border-border transition-colors last:border-0 hover:bg-ink-hover/50"
                  >
                    <td className="px-5 py-3">
                      <Link href={hrefOf(r)} onClick={(e) => e.stopPropagation()} className="font-semibold text-mint group-hover:underline">
                        {r.id}
                      </Link>
                      <p className="font-mono text-[11px] text-muted">{r.order}</p>
                    </td>
                    <td className="max-w-[240px] px-3 py-3">
                      <p className="truncate font-medium text-foreground" title={r.product}>{r.product}</p>
                      <p className="text-xs text-muted">{gbp(r.refundAmount)}</p>
                    </td>
                    <td className="max-w-[200px] px-3 py-3">
                      <p className="truncate text-foreground" title={r.customer}>{r.customer}</p>
                    </td>
                    <td className="px-3 py-3 text-foreground">{r.reason}</td>
                    <td className="px-3 py-3">
                      {r.type === "Warranty" ? (
                        <span className="rounded-full bg-brass-soft px-2 py-0.5 text-xs font-medium text-brass">Warranty</span>
                      ) : (
                        <span className="text-muted">Return</span>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${RETURN_STATUS_STYLE[r.status]}`}>{r.status}</span>
                      {r.refunded && (
                        <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-mint">
                          <CircleCheck className="h-3 w-3" /> Refunded
                        </p>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${TRACK_STYLE[r.tracking]}`}>
                        {r.tracking === "In Transit" && <Truck className="h-3 w-3" />}
                        {r.tracking}
                      </span>
                      <p className="mt-1 font-mono text-[11px] text-muted">{r.trackingNo}</p>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap tabular-nums text-muted">{fmtDate(r.date)}</td>
                    <td className="px-5 py-3 text-right">
                      {r.status === "Received" ? (
                        <button type="button" className="rounded-lg bg-mint px-3 py-1.5 text-xs font-semibold text-on-accent hover:opacity-90">Refund or raise</button>
                      ) : (
                        <ChevronRight className="ml-auto h-4 w-4 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {rows.length > 0 && (
          <div className="flex flex-col gap-3 border-t border-border px-5 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
            <p className="text-muted tabular-nums">
              Showing <b className="text-foreground">{(current - 1) * PAGE + 1}–{Math.min(current * PAGE, rows.length)}</b> of{" "}
              <b className="text-foreground">{rows.length}</b>
            </p>
            {pages > 1 && (
              <div className="flex items-center gap-1">
                <PageBtn disabled={current <= 1} onClick={() => setPage(current - 1)} label="Previous page">
                  <ChevronLeft className="h-4 w-4" />
                </PageBtn>
                {pageNumbers(current, pages).map((n, i) =>
                  n === "…" ? (
                    <span key={`gap-${i}`} className="px-1.5 text-muted">
                      …
                    </span>
                  ) : (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setPage(n)}
                      aria-current={n === current ? "page" : undefined}
                      className={`min-w-8 rounded-lg px-2 py-1 text-sm tabular-nums transition-colors ${
                        n === current ? "bg-mint font-semibold text-on-accent" : "text-muted hover:bg-ink-hover hover:text-foreground"
                      }`}
                    >
                      {n}
                    </button>
                  ),
                )}
                <PageBtn disabled={current >= pages} onClick={() => setPage(current + 1)} label="Next page">
                  <ChevronRight className="h-4 w-4" />
                </PageBtn>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

/* ---------------------------------------------------------------- */

function PageBtn({ disabled, onClick, label, children }: { disabled: boolean; onClick: () => void; label: string; children: React.ReactNode }) {
  return (
    <button type="button" disabled={disabled} onClick={onClick} aria-label={label} className="rounded-lg border border-border p-1.5 text-muted transition-colors hover:bg-ink-hover hover:text-foreground disabled:opacity-30">
      {children}
    </button>
  );
}

function Empty({ tab }: { tab: TabKey }) {
  if (tab === "action") {
    return (
      <div className="px-6 py-16 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-mint-soft text-mint">
          <CircleCheck className="h-6 w-6" />
        </span>
        <p className="mt-4 font-semibold text-foreground">You’re all caught up</p>
        <p className="mt-1 text-sm text-muted">When a return arrives, it shows here. You have 2 business days to refund it or raise it.</p>
      </div>
    );
  }
  return (
    <div className="px-6 py-16 text-center">
      <PackageOpen className="mx-auto h-6 w-6 text-muted" />
      <p className="mt-3 font-medium text-foreground">No returns here</p>
      <p className="mt-1 text-sm text-muted">Try another tab, type or date range.</p>
    </div>
  );
}

function Insights({ base }: { base: ReturnItem[] }) {
  const reasons = useMemo(() => {
    const m = new Map<string, number>();
    base.forEach((r) => m.set(r.reason, (m.get(r.reason) ?? 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [base]);
  const max = Math.max(1, ...reasons.map(([, n]) => n));
  const warranty = base.filter((r) => r.type === "Warranty").length;

  return (
    <div className="grid gap-px border-t border-border bg-border lg:grid-cols-[repeat(3,minmax(0,1fr))_1.4fr]">
      <Stat icon={Percent} label="Return rate (90 days)" value={`${returnsInsights.returnRate}%`} sub={`Marketplace average ${returnsInsights.benchmark}%`} good />
      <Stat icon={Clock} label="Avg. time to acknowledge" value={`${returnsInsights.avgAckHours}h`} sub="Within the 2-business-day window" good />
      <Stat icon={PoundSterling} label="Refunded" value={gbp(base.filter((r) => r.refunded).reduce((a, r) => a + r.refundAmount, 0))} sub={`${warranty} warranty claim${warranty === 1 ? "" : "s"} in range`} />
      <div className="bg-ink-raised p-5">
        <p className="text-xs text-muted">Top reasons</p>
        <ul className="mt-3 space-y-2">
          {reasons.map(([reason, n]) => (
            <li key={reason} className="flex items-center gap-3 text-xs">
              <span className="w-32 shrink-0 truncate text-foreground">{reason}</span>
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-hover">
                <span className="block h-full rounded-full bg-mint/70" style={{ width: `${(n / max) * 100}%` }} />
              </span>
              <span className="w-6 text-right tabular-nums text-muted">{n}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label, value, sub, good }: { icon: LucideIcon; label: string; value: string; sub: string; good?: boolean }) {
  return (
    <div className="bg-ink-raised p-5">
      <p className="inline-flex items-center gap-1.5 text-xs text-muted">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </p>
      <p className="mt-2 text-2xl font-semibold tabular-nums text-foreground">{value}</p>
      <p className={`mt-0.5 text-xs ${good ? "text-mint" : "text-muted"}`}>{sub}</p>
    </div>
  );
}
