"use client";

import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowDownUp,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  EyeOff,
  Pause,
  Play,
  RefreshCw,
  Rocket,
  Search,
  Upload,
  Wand2,
  X,
} from "lucide-react";
import {
  gbp,
  listings as seed,
  marginPct,
  statusOf,
  type Listing,
  type ListingStatus,
} from "@/lib/listings-data";
import { ListingDrawer } from "@/components/listing-drawer";
import { ProductThumb, STATUS_META, Switch, marginTone } from "@/components/listings-shared";

type Filter = "all" | ListingStatus | "boostOff" | "fixable";
type Sort = "attention" | "price-desc" | "price-asc" | "stock" | "visitors";

const ORDER: ListingStatus[] = ["featured", "held", "outbid", "oos"];
const ATTENTION: Record<ListingStatus, number> = { outbid: 0, held: 1, oos: 2, featured: 3 };

const PAGE_SIZES = [10, 25, 50, 100] as const;

function Pagination({
  page,
  pages,
  from,
  to,
  total,
  all,
  onPage,
}: {
  page: number;
  pages: number;
  from: number;
  to: number;
  total: number;
  all: number;
  onPage: (p: number) => void;
}) {
  const nums: Array<number | "…"> = [];
  for (let i = 0; i < pages; i++) {
    if (i === 0 || i === pages - 1 || Math.abs(i - page) <= 1) nums.push(i);
    else if (nums[nums.length - 1] !== "…") nums.push("…");
  }
  const nav = "inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-muted hover:bg-ink-hover hover:text-foreground disabled:pointer-events-none disabled:opacity-40";
  return (
    <div className="flex flex-col gap-3 border-t border-border px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
      <span className="text-muted tabular-nums">
        Showing <b className="font-medium text-foreground">{from}–{to}</b> of {total}
        {total !== all && <span> (filtered from {all})</span>}
      </span>
      {pages > 1 && (
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => onPage(page - 1)} disabled={page === 0} className={nav}>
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
          <button type="button" onClick={() => onPage(page + 1)} disabled={page >= pages - 1} className={nav}>
            Next <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}

const SORTS: Array<{ key: Sort; label: string }> = [
  { key: "attention", label: "Needs attention" },
  { key: "visitors", label: "Most visited" },
  { key: "price-desc", label: "Price: high to low" },
  { key: "price-asc", label: "Price: low to high" },
  { key: "stock", label: "Stock: low first" },
];

export function ListingsPageView() {
  const [items, setItems] = useState<Listing[]>(seed);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("attention");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [openId, setOpenId] = useState<string | null>(null);

  const withStatus = useMemo(
    () => items.map((l) => ({ ...l, status: statusOf(l) })),
    [items],
  );

  const counts = useMemo(() => {
    const c: Record<ListingStatus, number> = { featured: 0, held: 0, outbid: 0, oos: 0 };
    withStatus.forEach((l) => c[l.status]++);
    return c;
  }, [withStatus]);

  const total = withStatus.length;
  const hidden = total - counts.featured;
  const fixable = counts.held + counts.outbid;
  const boostOff = withStatus.filter(
    (l) => l.status === "featured" && (l.adBoostDefault || l.adBoost === 0),
  ).length;

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = withStatus.filter((l) => {
      if (filter === "boostOff" && !(l.status === "featured" && (l.adBoostDefault || l.adBoost === 0))) return false;
      if (filter === "fixable" && !(l.status === "held" || l.status === "outbid")) return false;
      if (ORDER.includes(filter as ListingStatus) && l.status !== filter) return false;
      if (!q) return true;
      return [l.title, l.sku, l.ean, l.brand].some((v) => v.toLowerCase().includes(q));
    });
    return list.sort((a, b) => {
      switch (sort) {
        case "price-desc":
          return b.price - a.price;
        case "price-asc":
          return a.price - b.price;
        case "stock":
          return a.stock - b.stock;
        case "visitors":
          return b.visitors - a.visitors;
        default:
          return ATTENTION[a.status] - ATTENTION[b.status] || b.visitors - a.visitors;
      }
    });
  }, [withStatus, filter, query, sort]);

  // Page resets to 1 whenever the filter, search, sort or page size changes.
  const [pageSize, setPageSize] = useState<(typeof PAGE_SIZES)[number]>(10);
  const sig = `${filter}|${query}|${sort}|${pageSize}`;
  const [pageState, setPageState] = useState({ sig, page: 0 });
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const page = Math.min(pageState.sig === sig ? pageState.page : 0, pages - 1);
  const setPage = (p: number) => setPageState({ sig, page: p });
  const pageRows = rows.slice(page * pageSize, page * pageSize + pageSize);

  const maxVisitors = Math.max(1, ...items.map((l) => l.visitors));
  const open = items.find((l) => l.id === openId) ?? null;

  const patch = (id: string, p: Partial<Listing>) =>
    setItems((prev) => prev.map((l) => (l.id === id ? { ...l, ...p } : l)));

  const patchSelected = (p: Partial<Listing>) => {
    setItems((prev) => prev.map((l) => (selected.has(l.id) ? { ...l, ...p } : l)));
    setSelected(new Set());
  };

  const toggleSel = (id: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const allVisibleSelected = pageRows.length > 0 && pageRows.every((r) => selected.has(r.id));

  return (
    <div className="animate-fade-up w-full space-y-6 px-6 py-8 lg:px-10">
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">Listings</h1>
          <p className="mt-1 text-sm text-muted">
            Manage your product offers and win the buy box.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <GhostButton icon={Upload}>Import</GhostButton>
          <GhostButton icon={Download}>Export</GhostButton>
          <button
            type="button"
            aria-label="Refresh"
            title="Refresh"
            className="rounded-lg border border-border p-2 text-muted transition-colors hover:bg-ink-hover hover:text-foreground"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Visibility spectrum */}
      <section className="overflow-hidden rounded-xl border border-border bg-ink-raised">
        <div className="flex flex-wrap items-baseline justify-between gap-2 px-5 pt-4">
          <h2 className="text-sm font-semibold text-foreground">
            Offer visibility
            <span className="ml-2 font-normal text-muted">{total} offers</span>
          </h2>
          <p className="inline-flex items-center gap-1.5 text-sm text-muted">
            <EyeOff className="h-3.5 w-3.5" />
            <span className="font-semibold text-foreground">{hidden}</span> hidden from customers
          </p>
        </div>

        {/* stacked bar */}
        <div className="flex h-2.5 gap-1 px-5 pt-3" role="presentation">
          {ORDER.map((s) =>
            counts[s] === 0 ? null : (
              <button
                key={s}
                type="button"
                tabIndex={-1}
                onClick={() => setFilter(filter === s ? "all" : s)}
                className={`h-full rounded-full transition-all duration-300 ${STATUS_META[s].dot} ${
                  filter !== "all" && filter !== s ? "opacity-25" : "hover:opacity-80"
                }`}
                style={{ flexGrow: counts[s] }}
                aria-label={STATUS_META[s].label}
              />
            ),
          )}
        </div>

        {/* legend / filters */}
        <div className="grid grid-cols-2 gap-px bg-border pt-px mt-4 lg:grid-cols-4">
          {ORDER.map((s) => {
            const m = STATUS_META[s];
            const active = filter === s;
            return (
              <button
                key={s}
                type="button"
                onClick={() => setFilter(active ? "all" : s)}
                aria-pressed={active}
                className={`group relative flex items-center gap-3 px-5 py-3.5 text-left transition-all duration-200 ${
                  active
                    ? m.soft
                    : `bg-ink-raised hover:bg-ink-hover ${filter !== "all" ? "opacity-45 hover:opacity-100" : ""}`
                }`}
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-all duration-200 ${
                    active ? `${m.dot} scale-105 text-on-accent shadow-[0_6px_16px_-6px_currentColor]` : `${m.soft} ${m.text}`
                  }`}
                >
                  <m.icon className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span
                    className={`block text-xl font-semibold leading-tight tabular-nums ${active ? m.text : "text-foreground"}`}
                  >
                    {counts[s]}
                  </span>
                  <span className={`block truncate text-xs ${active ? "font-medium text-foreground" : "text-muted"}`}>
                    {m.label}
                  </span>
                </span>
                {active ? (
                  <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-ink/60 px-2 py-0.5 text-[11px] font-medium text-foreground">
                    <Check className="h-3 w-3" />
                    Showing
                  </span>
                ) : (
                  <span className="ml-auto text-xs tabular-nums text-muted">
                    {total ? Math.round((counts[s] / total) * 100) : 0}%
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* nudges */}
        {(fixable > 0 || boostOff > 0) && (
          <div className="flex flex-col gap-2 border-t border-border px-5 py-3 sm:flex-row sm:flex-wrap sm:items-center">
            {fixable > 0 && (
              <Nudge
                icon={Wand2}
                tone="text-brass"
                active={filter === "fixable"}
                onClick={() => setFilter(filter === "fixable" ? "all" : "fixable")}
              >
                <b className="text-foreground">{fixable}</b> can go live with a price change
              </Nudge>
            )}
            {boostOff > 0 && (
              <Nudge
                icon={Rocket}
                tone="text-mint"
                active={filter === "boostOff"}
                onClick={() => setFilter(filter === "boostOff" ? "all" : "boostOff")}
              >
                <b className="text-foreground">{boostOff}</b> featured offers have AdBoost off
              </Nudge>
            )}
          </div>
        )}
      </section>

      {/* Table */}
      <section className="overflow-hidden rounded-xl border border-border bg-ink-raised">
        {/* toolbar */}
        <div className="flex flex-col gap-3 border-b border-border px-4 py-3 md:flex-row md:items-center">
          <label className="flex w-full items-center gap-2 rounded-lg border border-border bg-ink px-3 py-2 text-sm text-muted focus-within:border-mint/50 md:w-[340px]">
            <Search className="h-4 w-4 shrink-0" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by product, SKU or EAN"
              className="w-full bg-transparent text-foreground outline-none placeholder:text-muted"
            />
            {query && (
              <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="hover:text-foreground">
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </label>

          {filter !== "all" && (
            <button
              type="button"
              onClick={() => setFilter("all")}
              className="inline-flex items-center gap-1.5 self-start rounded-full border border-border bg-ink px-3 py-1 text-xs text-foreground transition-colors hover:bg-ink-hover md:self-auto"
            >
              {filterLabel(filter)}
              <X className="h-3 w-3 text-muted" />
            </button>
          )}

          <div className="flex flex-wrap items-center gap-3 md:ml-auto">
            <div className="flex items-center gap-2 text-sm text-muted">
              Show
              <div className="inline-flex rounded-lg border border-border bg-ink p-0.5" role="group" aria-label="Listings per page">
                {PAGE_SIZES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={pageSize === s}
                    onClick={() => setPageSize(s)}
                    className={`rounded-md px-2.5 py-1 text-xs tabular-nums transition-colors ${
                      pageSize === s ? "bg-ink-hover font-semibold text-foreground" : "text-muted hover:text-foreground"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
            <label className="relative inline-flex items-center gap-2 rounded-lg border border-border bg-ink py-2 pl-3 pr-3 text-sm text-muted">
              <ArrowDownUp className="h-3.5 w-3.5" />
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as Sort)}
                className="appearance-none bg-transparent pr-1 font-medium text-foreground outline-none"
                aria-label="Sort listings"
              >
                {SORTS.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1080px] text-left text-sm">
            <thead className="text-xs text-muted">
              <tr className="border-b border-border">
                <th className="w-12 py-3 pl-4">
                  <Checkbox
                    checked={allVisibleSelected}
                    onChange={() =>
                      setSelected((s) => {
                        const n = new Set(s);
                        pageRows.forEach((r) => (allVisibleSelected ? n.delete(r.id) : n.add(r.id)));
                        return n;
                      })
                    }
                    label="Select all on this page"
                  />
                </th>
                <th className="px-3 py-3 font-medium">Product</th>
                <th className="px-3 py-3 font-medium">Price · margin</th>
                <th className="px-3 py-3 font-medium">Stock</th>
                <th className="px-3 py-3 font-medium">Visitors (7d)</th>
                <th className="px-3 py-3 font-medium">AdBoost</th>
                <th className="px-3 py-3 font-medium">Visibility</th>
                <th className="px-3 py-3 text-center font-medium">Active</th>
                <th className="w-10" />
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-16 text-center text-sm text-muted">
                    No listings match. <button type="button" onClick={() => { setFilter("all"); setQuery(""); }} className="font-medium text-mint hover:underline">Clear filters</button>
                  </td>
                </tr>
              ) : (
                pageRows.map((l) => {
                  const m = STATUS_META[l.status];
                  const margin = marginPct(l.price, l.cost);
                  const mt = marginTone(margin);
                  const isSel = selected.has(l.id);
                  const boostOpportunity = l.status === "featured" && (l.adBoostDefault || l.adBoost === 0);
                  const boost = l.adBoostDefault ? 0 : l.adBoost;
                  return (
                    <tr
                      key={l.id}
                      onClick={() => setOpenId(l.id)}
                      className={`group cursor-pointer border-b border-border transition-colors last:border-0 hover:bg-ink-hover/60 ${
                        isSel ? "bg-mint-soft/40" : ""
                      } ${l.active ? "" : "opacity-55"}`}
                    >
                      <td className="relative py-3.5 pl-4" onClick={(e) => e.stopPropagation()}>
                        <span className={`absolute inset-y-2 left-0 w-0.5 rounded-r-full ${m.dot}`} aria-hidden />
                        <Checkbox checked={isSel} onChange={() => toggleSel(l.id)} label={`Select ${l.title}`} />
                      </td>

                      <td className="px-3 py-3.5">
                        <div className="flex items-center gap-3">
                          <ProductThumb listing={l} />
                          <div className="min-w-0">
                            <p className="max-w-[340px] truncate font-medium text-foreground transition-colors group-hover:text-mint">
                              {l.title}
                            </p>
                            <p className="mt-0.5 text-xs text-muted">
                              {l.grade} · {l.brand} · <span className="font-mono">{l.sku}</span>
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-3 py-3.5">
                        <p className="font-semibold tabular-nums text-foreground">{gbp(l.price)}</p>
                        <div className="mt-1 flex items-center gap-1.5">
                          <span className="h-1 w-12 overflow-hidden rounded-full bg-ink-hover">
                            <span className={`block h-full rounded-full ${mt.bar}`} style={{ width: `${Math.min(100, Math.max(4, margin * 4))}%` }} />
                          </span>
                          <span className={`text-[11px] font-medium tabular-nums ${mt.text}`}>{margin.toFixed(0)}%</span>
                        </div>
                      </td>

                      <td className="px-3 py-3.5">
                        {l.stock === 0 ? (
                          <span className="inline-flex rounded-md bg-danger-soft px-1.5 py-0.5 text-xs font-semibold text-danger">0 · empty</span>
                        ) : (
                          <span className={`font-semibold tabular-nums ${l.stock <= 2 ? "text-brass" : "text-foreground"}`}>
                            {l.stock}
                            {l.stock <= 2 && <span className="ml-1 text-[11px] font-normal">low</span>}
                          </span>
                        )}
                      </td>

                      <td className="px-3 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="w-6 text-right tabular-nums text-foreground">{l.visitors}</span>
                          <span className="h-1 w-14 overflow-hidden rounded-full bg-ink-hover">
                            <span className="block h-full rounded-full bg-foreground/40" style={{ width: `${(l.visitors / maxVisitors) * 100}%` }} />
                          </span>
                        </div>
                      </td>

                      <td className="px-3 py-3.5">
                        <span
                          className={`relative inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                            boost > 0 ? "bg-brass-soft text-brass" : "bg-ink-hover text-muted"
                          }`}
                        >
                          <Rocket className="h-3 w-3" />
                          {boost > 0 ? `${boost}%` : "Off"}
                          {boostOpportunity && (
                            <span className="absolute -right-0.5 -top-0.5 flex h-2 w-2" title="Featured: a boost could win more sales">
                              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brass opacity-60" />
                              <span className="relative inline-flex h-2 w-2 rounded-full bg-brass" />
                            </span>
                          )}
                        </span>
                      </td>

                      <td className="px-3 py-3.5">
                        <div className="flex items-start gap-2">
                          <m.icon className={`mt-0.5 h-4 w-4 shrink-0 ${m.text}`} />
                          <div className="min-w-0">
                            <p className={`font-medium ${m.text}`}>{m.label}</p>
                            <p className="text-xs text-muted">{m.hint(l, l.price)}</p>
                          </div>
                          {m.action && (
                            <span className="ml-auto inline-flex shrink-0 items-center gap-1 self-center rounded-md border border-border px-2 py-1 text-xs font-medium text-foreground opacity-0 transition-opacity group-hover:opacity-100">
                              {m.action}
                              <ArrowRight className="h-3 w-3" />
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-3 py-3.5 text-center" onClick={(e) => e.stopPropagation()}>
                        <Switch
                          checked={l.active}
                          onChange={(v) => patch(l.id, { active: v })}
                          srOnlyLabel={`${l.active ? "Pause" : "Activate"} ${l.title}`}
                        />
                      </td>

                      <td className="pr-3">
                        <ChevronRight className="h-4 w-4 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          page={page}
          pages={pages}
          from={rows.length ? page * pageSize + 1 : 0}
          to={Math.min(rows.length, (page + 1) * pageSize)}
          total={rows.length}
          all={total}
          onPage={setPage}
        />
      </section>

      {/* Bulk action dock */}
      {selected.size > 0 &&
        createPortal(
        <div className="animate-fade-up fixed bottom-6 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 rounded-full border border-border bg-ink-raised p-1.5 pl-4 shadow-[0_18px_50px_-12px_rgba(0,0,0,0.6)]">
          <span className="mr-2 text-sm text-foreground">
            <b className="tabular-nums">{selected.size}</b> selected
          </span>
          <DockButton icon={Play} onClick={() => patchSelected({ active: true })}>Activate</DockButton>
          <DockButton icon={Pause} onClick={() => patchSelected({ active: false })}>Pause</DockButton>
          <DockButton icon={Rocket} onClick={() => patchSelected({ adBoost: 5, adBoostDefault: false })}>Boost 5%</DockButton>
          <DockButton icon={Download}>Export</DockButton>
          <button
            type="button"
            onClick={() => setSelected(new Set())}
            aria-label="Clear selection"
            className="ml-1 rounded-full p-2 text-muted transition-colors hover:bg-ink-hover hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>,
          document.body,
        )}

      {open && (
        <ListingDrawer
          key={open.id}
          listing={open}
          onClose={() => setOpenId(null)}
          onSave={(p) => patch(open.id, p)}
        />
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- */

function filterLabel(f: Filter) {
  if (f === "boostOff") return "AdBoost off";
  if (f === "fixable") return "Fixable by price";
  if (f === "all") return "All";
  return STATUS_META[f].label;
}

function GhostButton({ icon: Icon, children }: { icon: typeof Upload; children: React.ReactNode }) {
  return (
    <button
      type="button"
      className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-ink-hover"
    >
      <Icon className="h-4 w-4 text-muted" />
      {children}
    </button>
  );
}

function Nudge({
  icon: Icon,
  tone,
  active,
  onClick,
  children,
}: {
  icon: typeof Upload;
  tone: string;
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`group inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm text-muted transition-colors ${
        active ? "border-foreground/30 bg-ink-hover" : "border-border hover:bg-ink-hover"
      }`}
    >
      <Icon className={`h-3.5 w-3.5 ${tone}`} />
      <span>{children}</span>
      <span className={`inline-flex items-center gap-0.5 font-medium ${tone}`}>
        {active ? "Showing" : "Show"}
        <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
      </span>
    </button>
  );
}

function DockButton({ icon: Icon, onClick, children }: { icon: typeof Upload; onClick?: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-foreground transition-colors hover:bg-ink-hover"
    >
      <Icon className="h-3.5 w-3.5 text-muted" />
      {children}
    </button>
  );
}

function Checkbox({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return (
    <input
      type="checkbox"
      checked={checked}
      onChange={onChange}
      aria-label={label}
      className="h-4 w-4 cursor-pointer rounded border-border accent-[var(--mint)]"
    />
  );
}
