"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Gavel,
  Inbox,
  Lock,
  Scale,
  Search,
  ShieldCheck,
  Smartphone,
  Tablet,
  X,
  type LucideIcon,
} from "lucide-react";
import { DateRangePicker, type DateRange } from "@/components/date-range-picker";
import { disputes, monthsAfter, REASONS, type Dispute, type DisputeStatus, type Reason } from "@/lib/disputes-data";

type Tab = DisputeStatus;
const TODAY = new Date(2026, 11, 4);
const EARLIEST = disputes.reduce((a, x) => (x.openedAt < a ? x.openedAt : a), TODAY);

export const gbp = (n: number) => `£${n.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const dayFmt = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export const STATUS_META: Record<string, { label: string; chip: string }> = {
  needs_response: { label: "Needs your response", chip: "bg-brass-soft text-brass" },
  under_review: { label: "Under A1 review", chip: "bg-mint-soft text-mint" },
  won: { label: "Won", chip: "bg-mint-soft text-mint" },
  lost: { label: "Lost", chip: "bg-danger-soft text-danger" },
};
export const statusKey = (x: Dispute) => (x.status === "closed" ? x.outcome! : x.status);
export const statusNote = (x: Dispute) =>
  x.status === "under_review"
    ? "Your evidence is with A1. You’ll be told the outcome."
    : x.status === "needs_response"
      ? "Add evidence before the deadline."
      : x.outcome === "lost"
        ? `Up to ${gbp(x.amount)} deducted from your balance, only what you still held on this order.`
        : "Resolved in your favour. Held funds released.";

export function ItemIcon({ title, className = "h-10 w-10" }: { title: string; className?: string }) {
  const Icon = /ipad|tab/i.test(title) ? Tablet : Smartphone;
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-lg border border-border bg-ink text-muted ${className}`}>
      <Icon className="h-1/2 w-1/2" strokeWidth={1.5} />
    </span>
  );
}

export function DisputesPageView() {
  const [tab, setTab] = useState<Tab>("needs_response");
  const [query, setQuery] = useState("");
  const [reason, setReason] = useState<Reason | "all">("all");
  const [extra, setExtra] = useState<string>("any"); // deadline (open tabs) or outcome (closed)
  const [range, setRange] = useState<DateRange>({ from: EARLIEST, to: TODAY });

  const byTab = (t: Tab) => disputes.filter((x) => x.status === t);
  const needs = byTab("needs_response");
  const review = byTab("under_review");
  const open = [...needs, ...review];
  const held = open.reduce((a, x) => a + x.held, 0);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const from = new Date(range.from).setHours(0, 0, 0, 0);
    const to = new Date(range.to).setHours(23, 59, 59, 999);
    const list = disputes.filter((x) => {
      if (x.status !== tab) return false;
      if (reason !== "all" && x.reason !== reason) return false;
      const when = +(tab === "closed" ? x.closedAt! : x.openedAt);
      if (when < from || when > to) return false;
      if (tab === "closed" && extra !== "any" && x.outcome !== extra) return false;
      if (tab !== "closed" && extra !== "any") {
        if (!x.deadline) return false;
        const hours = (+x.deadline - +TODAY) / 3600000;
        if (hours > (extra === "48h" ? 48 : 168)) return false;
      }
      if (!q) return true;
      return [x.id, x.reason, x.buyer?.name ?? "", x.buyer?.email ?? "", ...x.items.map((i) => i.title)].some((v) => v.toLowerCase().includes(q));
    });
    return tab === "needs_response"
      ? list.sort((a, b) => +(a.deadline ?? 0) - +(b.deadline ?? 0))
      : list.sort((a, b) => +(b.closedAt ?? b.openedAt) - +(a.closedAt ?? a.openedAt));
  }, [tab, query, reason, extra, range]);

  const switchTab = (t: Tab) => {
    setTab(t);
    setExtra("any");
  };

  return (
    <div className="animate-fade-up w-full space-y-6 px-6 py-8 lg:px-10">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">Disputes</h1>
        <p className="mt-1 text-sm text-muted">
          When a customer disputes an order, A1 opens a case here. Respond before the deadline and A1 handles the rest.
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-3">
        <Kpi
          icon={needs.length ? Clock : ShieldCheck}
          tone={needs.length ? "brass" : "mint"}
          label="Need your response"
          value={String(needs.length)}
          sub={needs.length ? `Earliest deadline ${dayFmt(needs[0].deadline!)}` : "Nothing waiting on you"}
          onClick={() => switchTab("needs_response")}
        />
        <Kpi
          icon={Scale}
          tone="mint"
          label="Under review"
          value={gbp(review.reduce((a, x) => a + x.amount, 0))}
          sub={`Across ${review.length} open case${review.length === 1 ? "" : "s"}`}
          onClick={() => switchTab("under_review")}
        />
        <Kpi
          icon={Lock}
          tone="brass"
          label="Held from your balance"
          value={gbp(held)}
          sub="Released or deducted when the cases close"
          href="/payouts"
        />
      </div>

      <div className="flex items-center gap-6 border-b border-border" role="tablist">
        {(
          [
            ["needs_response", "Needs response", needs.length],
            ["under_review", "Under review", review.length],
            ["closed", "Closed", byTab("closed").length],
          ] as const
        ).map(([k, label, n]) => {
          const on = tab === k;
          return (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => switchTab(k)}
              className={`-mb-px inline-flex items-center gap-2 border-b-2 px-1 pb-3 text-sm transition-colors ${
                on ? "border-mint font-semibold text-foreground" : "border-transparent text-muted hover:text-foreground"
              }`}
            >
              {label}
              {n > 0 && (
                <span className={`rounded-full px-1.5 text-[11px] tabular-nums ${on ? "bg-mint text-on-accent" : "bg-ink-hover text-muted"}`}>{n}</span>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-ink-raised p-3 lg:flex-row lg:items-center">
        <label className="flex flex-1 items-center gap-2 rounded-lg border border-border bg-ink px-3 py-2 text-sm text-muted focus-within:border-mint/50 lg:max-w-md">
          <Search className="h-4 w-4 shrink-0" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search order, buyer or item"
            className="w-full bg-transparent text-foreground outline-none placeholder:text-muted"
          />
          {query && (
            <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="hover:text-foreground">
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </label>
        <div className="flex flex-wrap items-center gap-2">
          {tab === "closed" ? (
            <Select
              label="Outcome"
              value={extra}
              options={[
                ["any", "All"],
                ["won", "Won"],
                ["lost", "Lost"],
              ]}
              onChange={setExtra}
            />
          ) : (
            <Select
              label="Deadline"
              value={extra}
              options={[
                ["any", "Any"],
                ["48h", "Within 48 hours"],
                ["week", "Within 7 days"],
              ]}
              onChange={setExtra}
            />
          )}
          <Select
            label="Reason"
            value={reason}
            options={[["all", "All"], ...REASONS.map((r) => [r, r] as [Reason, string])]}
            onChange={(v) => setReason(v as Reason | "all")}
          />
          <DateRangePicker value={range} onChange={setRange} min={EARLIEST} max={TODAY} />
        </div>
        <p className="text-sm text-muted lg:ml-auto">
          {rows.length} total · {tab === "needs_response" ? "Sorted by deadline" : "Newest first"}
        </p>
      </div>

      {rows.length === 0 ? (
        <Empty tab={tab} filtered={!!query || reason !== "all" || extra !== "any"} />
      ) : (
        <DisputeTable rows={rows} closed={tab === "closed"} />
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- */

function Kpi({
  icon: Icon,
  tone,
  label,
  value,
  sub,
  onClick,
  href,
}: {
  icon: LucideIcon;
  tone: "mint" | "brass";
  label: string;
  value: string;
  sub: string;
  onClick?: () => void;
  href?: string;
}) {
  const body = (
    <>
      <div className="flex items-start justify-between">
        <p className="text-xs font-medium text-muted">{label}</p>
        <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${tone === "mint" ? "bg-mint-soft text-mint" : "bg-brass-soft text-brass"}`}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="-mt-1 text-2xl font-semibold text-foreground tabular-nums">{value}</p>
      <p className="mt-1 flex items-center gap-1 text-sm text-muted">
        {sub}
        <ChevronRight className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
      </p>
    </>
  );
  const cls = "group block rounded-2xl border border-border bg-ink-raised p-5 text-left transition-colors hover:bg-ink-hover/40";
  return href ? (
    <Link href={href} className={cls}>
      {body}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {body}
    </button>
  );
}

function Select<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Array<[T, string]>;
  onChange: (v: T) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);
  const current = options.find((o) => o[0] === value)?.[1];
  const active = value !== options[0][0];
  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={`inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm transition-colors ${
          active ? "bg-mint-soft text-mint" : "bg-ink text-foreground hover:bg-ink-hover"
        }`}
      >
        <span className={active ? "" : "text-muted"}>{label}:</span>
        <span className="font-medium">{current}</span>
        <ChevronDown className="h-3.5 w-3.5 opacity-70" />
      </button>
      {open && (
        <div className="menu-pop absolute top-full left-0 z-30 mt-1 min-w-48 rounded-xl border border-border bg-ink-raised p-1 shadow-[0_16px_40px_rgba(0,0,0,0.35)]">
          {options.map(([v, l]) => (
            <button
              key={v}
              type="button"
              onClick={() => {
                onChange(v);
                setOpen(false);
              }}
              className="flex w-full items-center justify-between gap-4 rounded-lg px-2.5 py-2 text-left text-sm text-foreground hover:bg-ink-hover"
            >
              {l}
              {v === value && <Check className="h-3.5 w-3.5 text-mint" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Empty({ tab, filtered }: { tab: Tab; filtered: boolean }) {
  const [Icon, title, body] = filtered
    ? [Search, "No cases match", "Try clearing the search or widening the filters."]
    : tab === "needs_response"
      ? [ShieldCheck, "Nothing needs your response", "New cases appear here as soon as a customer disputes an order."]
      : tab === "under_review"
        ? [Gavel, "No cases under review", "Cases move here after you send your evidence."]
        : [Inbox, "No closed cases", "Resolved cases are kept here for your records."];
  return (
    <section className="flex flex-col items-center rounded-2xl border border-border bg-ink-raised px-6 py-16 text-center">
      <span className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-mint-soft text-mint">
        <Icon className="h-6 w-6" />
        <span className="absolute -inset-2 -z-0 rounded-3xl border border-dashed border-mint/30" />
      </span>
      <p className="mt-5 text-base font-semibold text-foreground">{title}</p>
      <p className="mt-1 max-w-xs text-sm text-muted">{body}</p>
    </section>
  );
}

function DisputeTable({ rows, closed }: { rows: Dispute[]; closed: boolean }) {
  const router = useRouter();
  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-ink-raised">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1000px] text-sm">
          <thead>
            <tr className="border-b border-border bg-ink text-left text-xs text-muted">
              <th className="px-5 py-3 font-medium">Order</th>
              <th className="px-3 py-3 font-medium">Buyer</th>
              <th className="px-3 py-3 font-medium">Item(s)</th>
              <th className="px-3 py-3 text-right font-medium">Amount</th>
              <th className="px-3 py-3 font-medium">{closed ? "Outcome" : "Status"}</th>
              <th className="px-5 py-3 font-medium">{closed ? "Closed" : "Deadline"}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((x) => {
              const meta = STATUS_META[statusKey(x)];
              const href = `/disputes/${x.id}`;
              return (
                <tr key={x.id} onClick={() => router.push(href)} className="group cursor-pointer transition-colors hover:bg-ink-hover/40">
                  <td className="px-5 py-4 align-top">
                    <Link href={href} onClick={(e) => e.stopPropagation()} className="font-mono text-[13px] font-semibold text-mint hover:underline">
                      {x.id}
                    </Link>
                    <p className="mt-1 text-xs text-muted">Opened {dayFmt(x.openedAt)}</p>
                    <p className="text-xs text-muted">{monthsAfter(x)}</p>
                  </td>
                  <td className="px-3 py-4 align-top">
                    {x.buyer ? (
                      <>
                        <p className="font-medium text-foreground">{x.buyer.name}</p>
                        <p className="text-xs text-muted">{x.buyer.email}</p>
                        <p className="text-xs text-muted">
                          {x.buyer.city}, {x.buyer.postcode}
                        </p>
                      </>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs text-muted" title="Buyer details are hidden while the bank reviews the case">
                        <Lock className="h-3 w-3" /> Hidden during review
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-4 align-top">
                    {x.items.map((i) => (
                      <div key={i.title} className="flex max-w-md items-center gap-3">
                        <ItemIcon title={i.title} />
                        <div className="min-w-0">
                          <p className="truncate text-foreground">
                            <span className="text-mint">{i.qty}×</span> {i.title}
                          </p>
                          <p className="text-xs text-muted">{x.reason}</p>
                        </div>
                      </div>
                    ))}
                  </td>
                  <td className="px-3 py-4 text-right align-top font-semibold text-foreground tabular-nums">{gbp(x.amount)}</td>
                  <td className="max-w-[260px] px-3 py-4 align-top">
                    <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${meta.chip}`}>{meta.label}</span>
                    <p className="mt-1 text-xs leading-relaxed text-muted">{statusNote(x)}</p>
                  </td>
                  <td className="px-5 py-4 align-top whitespace-nowrap">
                    <div className="flex items-center justify-between gap-3">
                      <span className={closed ? "text-foreground" : x.deadline ? "font-medium text-brass" : "text-muted"}>
                        {closed ? dayFmt(x.closedAt!) : x.deadline ? dayFmt(x.deadline) : "—"}
                      </span>
                      <ChevronRight className="h-4 w-4 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
