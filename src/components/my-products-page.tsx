"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Check,
  CircleCheck,
  Clock,
  PackagePlus,
  PackageSearch,
  Plus,
  Search,
  Trash2,
  X,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { removeSubmission, useSubmissions, type Submission, type SubmissionStatus } from "@/lib/my-products-store";

type Tab = "all" | "review" | "approved" | "declined";

const TABS: Array<{ key: Tab; label: string; match: (s: SubmissionStatus) => boolean }> = [
  { key: "all", label: "All", match: () => true },
  { key: "review", label: "Waiting for review", match: (s) => s === "Waiting for review" || s === "Waiting for stock" },
  { key: "approved", label: "Approved", match: (s) => s === "Approved" || s === "Already on A1" },
  { key: "declined", label: "Declined", match: (s) => s === "Declined" },
];

export const STATUS_STYLE: Record<SubmissionStatus, { cls: string; icon: LucideIcon; step: number }> = {
  "Waiting for stock": { cls: "bg-ink-hover text-muted", icon: Clock, step: 1 },
  "Waiting for review": { cls: "bg-brass-soft text-brass", icon: Clock, step: 1 },
  Approved: { cls: "bg-mint-soft text-mint", icon: CircleCheck, step: 2 },
  "Already on A1": { cls: "bg-mint-soft text-mint", icon: CircleCheck, step: 2 },
  Declined: { cls: "bg-danger-soft text-danger", icon: XCircle, step: 2 },
};

export function MyProductsPageView() {
  const items = useSubmissions();
  const [tab, setTab] = useState<Tab>("all");
  const [query, setQuery] = useState("");
  const params = useSearchParams();
  const [banner, setBanner] = useState(params.get("added"));

  const counts = useMemo(
    () => Object.fromEntries(TABS.map((t) => [t.key, items.filter((i) => t.match(i.status)).length])) as Record<Tab, number>,
    [items],
  );

  const rows = useMemo(() => {
    const t = TABS.find((x) => x.key === tab)!;
    const q = query.trim().toLowerCase();
    return items.filter(
      (i) => t.match(i.status) && (!q || [i.title, i.brand, i.ean].some((v) => v.toLowerCase().includes(q))),
    );
  }, [items, tab, query]);

  return (
    <div className="animate-fade-up w-full space-y-6 px-6 py-8 lg:px-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">My products</h1>
          <p className="mt-1 text-sm text-muted">Products you’ve added to the catalogue</p>
        </div>
        <Link
          href="/my-products/add"
          className="inline-flex items-center gap-2 self-start rounded-lg bg-mint px-3.5 py-2 text-sm font-semibold text-on-accent shadow-[0_8px_20px_-8px_var(--mint)] transition-opacity hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          Add product
        </Link>
      </header>

      {banner && (
        <div className="animate-fade-up flex items-center gap-3 rounded-xl border border-mint/30 bg-mint-soft px-4 py-3 text-sm">
          <CircleCheck className="h-4 w-4 shrink-0 text-mint" />
          <p className="text-foreground">
            {banner === "listing"
              ? "Product found on A1. Your listing is ready to price in Listings."
              : "Product sent for review. Our catalogue team usually replies within 2 working days."}
          </p>
          <button type="button" onClick={() => setBanner(null)} aria-label="Dismiss" className="ml-auto rounded p-1 text-muted hover:text-foreground">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="inline-flex flex-wrap gap-0.5 rounded-lg border border-border bg-ink-raised p-0.5" role="tablist">
          {TABS.map((t) => {
            const on = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setTab(t.key)}
                className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm transition-colors ${
                  on ? "bg-ink-hover font-medium text-foreground shadow-sm" : "text-muted hover:text-foreground"
                }`}
              >
                {t.label}
                {counts[t.key] > 0 && (
                  <span className={`rounded-full px-1.5 text-[11px] tabular-nums ${on ? "bg-mint text-on-accent" : "bg-ink-hover text-muted"}`}>
                    {counts[t.key]}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {items.length > 0 && (
          <label className="flex w-full items-center gap-2 rounded-lg border border-border bg-ink px-3 py-2 text-sm text-muted focus-within:border-mint/50 md:w-80">
            <Search className="h-4 w-4 shrink-0" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, brand or EAN"
              className="w-full bg-transparent text-foreground outline-none placeholder:text-muted"
            />
          </label>
        )}
      </div>

      <section className="overflow-hidden rounded-xl border border-border bg-ink-raised">
        {items.length === 0 ? (
          <EmptyAll />
        ) : rows.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <PackageSearch className="mx-auto h-6 w-6 text-muted" />
            <p className="mt-3 font-medium text-foreground">Nothing here</p>
            <p className="mt-1 text-sm text-muted">
              {query ? "No products match your search." : `No products are ${TABS.find((t) => t.key === tab)!.label.toLowerCase()}.`}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead className="border-b border-border bg-ink/40 text-xs text-muted">
                <tr>
                  <th className="px-5 py-3 font-medium">Product</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Added</th>
                  <th className="px-4 py-3 font-medium">Progress</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="w-12" />
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => (
                  <Row key={p.id} p={p} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function Row({ p }: { p: Submission }) {
  const st = STATUS_STYLE[p.status];
  return (
    <tr className="group border-b border-border transition-colors last:border-0 hover:bg-ink-hover/50">
      <td className="px-5 py-3.5">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-ink text-[11px] font-bold text-muted">
            {p.brand.slice(0, 2).toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="max-w-[420px] truncate font-medium text-foreground">{p.title}</p>
            <p className="text-xs text-muted">
              {p.brand} · <span className="font-mono">EAN {p.ean}</span>
            </p>
          </div>
        </div>
      </td>
      <td className="px-4 py-3.5 text-muted">{p.category}</td>
      <td className="px-4 py-3.5 whitespace-nowrap text-muted">
        {new Date(p.addedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
      </td>
      <td className="px-4 py-3.5">
        <Progress status={p.status} />
      </td>
      <td className="px-4 py-3.5">
        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${st.cls}`}>
          <st.icon className="h-3 w-3" />
          {p.status}
        </span>
        {p.note && <p className="mt-1 max-w-[220px] text-xs text-muted">{p.note}</p>}
      </td>
      <td className="pr-4 text-right">
        <button
          type="button"
          onClick={() => removeSubmission(p.id)}
          aria-label={`Remove ${p.title}`}
          className="rounded-lg p-1.5 text-muted opacity-0 transition-all hover:bg-danger-soft hover:text-danger group-hover:opacity-100"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </td>
    </tr>
  );
}

/** Submitted → In review → Live/Declined. */
function Progress({ status }: { status: SubmissionStatus }) {
  const declined = status === "Declined";
  const step = STATUS_STYLE[status].step;
  const labels = ["Submitted", "Review", declined ? "Declined" : "Live"];
  return (
    <div className="flex items-center gap-1" title={labels.slice(0, step + 1).join(" → ")}>
      {labels.map((l, i) => {
        const done = i < step || (i === step && step === 2);
        const current = i === step && step < 2;
        const color = declined && i === 2 ? "bg-danger" : done ? "bg-mint" : current ? "bg-brass" : "bg-ink-hover";
        return (
          <span key={l} className="flex items-center gap-1">
            <span className={`flex h-4 w-4 items-center justify-center rounded-full ${color} ${current ? "animate-pulse" : ""}`}>
              {done && !declined && <Check className="h-2.5 w-2.5 text-on-accent" />}
              {declined && i === 2 && <X className="h-2.5 w-2.5 text-white" />}
            </span>
            {i < 2 && <span className={`h-0.5 w-5 rounded-full ${i < step ? "bg-mint" : "bg-ink-hover"}`} />}
          </span>
        );
      })}
    </div>
  );
}

function EmptyAll() {
  return (
    <div className="px-6 py-16 text-center">
      <div className="relative mx-auto h-16 w-16">
        <span className="absolute inset-0 rotate-6 rounded-2xl border border-border bg-ink" />
        <span className="absolute inset-0 -rotate-6 rounded-2xl border border-border bg-ink-hover" />
        <span className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-mint-soft text-mint">
          <PackagePlus className="h-7 w-7" />
        </span>
      </div>
      <p className="mt-5 text-lg font-semibold text-foreground">No products yet</p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
        You haven’t added any new products to the catalogue yet. Start with a barcode, and we’ll check if it’s already on A1.
      </p>
      <Link
        href="/my-products/add"
        className="mt-5 inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-ink-hover"
      >
        <Plus className="h-4 w-4 text-mint" />
        Add your first product
      </Link>
    </div>
  );
}
