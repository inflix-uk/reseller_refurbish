"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  FileText,
  Hourglass,
  Landmark,
  MessageSquarePlus,
  PlayCircle,
  Receipt,
  Settings2,
  ShieldAlert,
  X,
} from "lucide-react";
import { AskA1Modal } from "@/components/ask-a1-modal";
import { DateRangePicker, fmtRange, type DateRange } from "@/components/date-range-picker";
import { addThread } from "@/lib/inbox-data";
import { balanceSummary as B, LEDGER_END, LEDGER_START, ledger, pendingReleases, vatInvoices, type EntryType, type LedgerEntry } from "@/lib/payouts-data";

const SETTINGS = "/settings/general#payouts";
const PAGE_SIZES = [10, 25, 50, 100] as const;

/** 0-based page list with gaps: 1 … 4 5 6 … 15 */
function pageNumbers(current: number, pages: number) {
  const out: Array<number | "…"> = [];
  for (let i = 0; i < pages; i++) {
    if (i === 0 || i === pages - 1 || Math.abs(i - current) <= 1) out.push(i);
    else if (out[out.length - 1] !== "…") out.push("…");
  }
  return out;
}

const money = (n: number) => `£${Math.abs(n).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const signed = (n: number) => (n === 0 ? "£0.00" : `${n < 0 ? "−" : "+"}${money(n)}`);
const dayLong = (d: Date) => d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
const dayShort = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

type Filter = "all" | "sales" | "fees" | "refunds" | "payouts" | "AdBoost fee" | "Adjustment";
const FILTERS: Array<[Filter, string, (t: EntryType) => boolean]> = [
  ["all", "All", () => true],
  ["sales", "Sales", (t) => t === "Sale"],
  ["fees", "Fees", (t) => t === "Referral fee" || t === "AdBoost fee"],
  ["refunds", "Refunds", (t) => t === "Refund"],
  ["payouts", "Payouts", (t) => t === "Payout"],
];
const MORE: Array<[Filter, string, (t: EntryType) => boolean]> = [
  ["AdBoost fee", "AdBoost fees", (t) => t === "AdBoost fee"],
  ["Adjustment", "Adjustments", (t) => t === "Adjustment"],
];

const TYPE_STYLE: Record<EntryType, string> = {
  Sale: "bg-mint-soft text-mint",
  "Referral fee": "bg-ink-hover text-muted",
  "AdBoost fee": "bg-brass-soft text-brass",
  Refund: "bg-danger-soft text-danger",
  Payout: "bg-foreground/10 text-foreground",
  Adjustment: "bg-brass-soft text-brass",
};

export function PayoutsPageView() {
  const router = useRouter();
  const [tab, setTab] = useState<"ledger" | "documents">("ledger");
  const [asking, setAsking] = useState(false);
  const [explainer, setExplainer] = useState(false);
  const [schedule, setSchedule] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  return (
    <div className="animate-fade-up w-full space-y-6 px-6 py-8 lg:px-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">Payouts</h1>
          <p className="mt-1 text-sm text-muted">Your balance, every transaction behind it, and the documents for your accounts.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start">
          <button
            type="button"
            onClick={() => setExplainer(true)}
            aria-haspopup="dialog"
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-ink-raised px-3 py-2 text-sm text-foreground transition-colors hover:bg-ink-hover"
          >
            <PlayCircle className="h-4 w-4 text-mint" />
            How your balance works
            <span className="text-xs text-muted tabular-nums">1:25</span>
          </button>
          <button
            type="button"
            onClick={() => setAsking(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-mint px-3.5 py-2 text-sm font-semibold text-on-accent shadow-[0_8px_20px_-8px_var(--mint)] transition-opacity hover:opacity-90"
          >
            <MessageSquarePlus className="h-4 w-4" />
            Ask A1 about a payout
          </button>
        </div>
      </header>

      {explainer && <Explainer onClose={() => setExplainer(false)} />}

      <BalanceCard
        schedule={schedule}
        onSchedule={() => {
          const next = !schedule;
          setSchedule(next);
          if (next) requestAnimationFrame(() => document.getElementById("pending-schedule")?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
        }}
      />

      {schedule && <PendingSchedule onToast={setToast} onClose={() => setSchedule(false)} />}

      <div className="flex items-center gap-6 border-b border-border" role="tablist">
        {(
          [
            ["ledger", "Ledger", FileSpreadsheet],
            ["documents", "Documents", FileText],
          ] as const
        ).map(([k, label, Icon]) => {
          const on = tab === k;
          return (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setTab(k)}
              className={`-mb-px inline-flex items-center gap-2 border-b-2 px-1 pb-3 text-sm transition-colors ${
                on ? "border-mint font-semibold text-foreground" : "border-transparent text-muted hover:text-foreground"
              }`}
            >
              <Icon className={`h-4 w-4 ${on ? "text-mint" : ""}`} />
              {label}
            </button>
          );
        })}
      </div>

      {tab === "ledger" ? <LedgerTab onToast={setToast} /> : <DocumentsTab onToast={setToast} />}

      {asking && (
        <AskA1Modal
          defaultTopic="Payouts"
          onClose={() => setAsking(false)}
          onSend={(p) => {
            const id = addThread({
              topic: p.topic,
              origin: "you",
              ref: p.ref,
              state: "with_a1",
              messages: [{ from: "You", text: p.question, at: new Date(), files: p.files }],
            });
            setAsking(false);
            router.push(`/inbox/${id}?sent=1`);
          }}
        />
      )}

      {toast &&
        createPortal(
          <div className="fixed bottom-6 left-1/2 z-[70] -translate-x-1/2">
            <div className="menu-pop inline-flex items-center gap-2 rounded-xl border border-border bg-ink-raised px-4 py-2.5 text-sm text-foreground shadow-[0_16px_40px_rgba(0,0,0,0.35)]">
              <Check className="h-4 w-4 text-mint" />
              {toast}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

/* ---------------------------------------------------------------- */

/** Drop the real video URL here when it's ready; the placeholder hides itself. */
const VIDEO_SRC: string | null = null;
const VIDEO_LENGTH = "1:25";

function Explainer({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const steps = [
    { icon: Hourglass, tone: "text-brass bg-brass-soft", title: "Pending clearance", body: "Each sale waits 3 days after delivery, so returns and disputes can surface first." },
    { icon: Banknote, tone: "text-mint bg-mint-soft", title: "Available", body: "Cleared money minus fees, refunds and adjustments. This is what you can be paid." },
    { icon: Landmark, tone: "text-foreground bg-foreground/10", title: "Paid out", body: `Sent to your bank account ${B.bank} on your ${B.schedule.toLowerCase()} schedule. Arrives in 1–2 working days.` },
  ];
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="How your balance works">
      <div className="drawer-scrim absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
    <section className="menu-pop relative max-h-[calc(100dvh-2rem)] w-full max-w-3xl overflow-y-auto rounded-2xl border border-border bg-ink-raised p-5 shadow-[0_24px_60px_rgba(0,0,0,0.5)]">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <p className="text-base font-semibold text-foreground">How your balance works</p>
          <p className="text-xs text-muted">{VIDEO_LENGTH} · From sale to your bank account</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="rounded-md p-1 text-muted hover:bg-ink-hover hover:text-foreground">
          <X className="h-4 w-4" />
        </button>
      </div>
      {VIDEO_SRC ? (
        <video src={VIDEO_SRC} controls autoPlay preload="metadata" className="aspect-video w-full rounded-xl border border-border bg-black" />
      ) : (
        <div className="relative flex aspect-video w-full flex-col items-center justify-center overflow-hidden rounded-xl border border-border bg-ink">
          <div className="pointer-events-none absolute -top-16 -left-10 h-48 w-48 rounded-full bg-mint/15 blur-3xl" />
          <div className="pointer-events-none absolute -right-10 -bottom-16 h-48 w-48 rounded-full bg-brass/15 blur-3xl" />
          <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-mint text-on-accent shadow-[0_12px_30px_-8px_var(--mint)]">
            <PlayCircle className="h-8 w-8" />
          </span>
          <p className="relative mt-3 text-sm font-medium text-foreground">Video coming soon</p>
          <p className="relative text-xs text-muted">Meanwhile, here’s the short version below.</p>
          <span className="absolute right-3 bottom-3 rounded-md bg-black/60 px-1.5 py-0.5 text-[11px] text-white tabular-nums">{VIDEO_LENGTH}</span>
        </div>
      )}
      <ol className="mt-4 grid gap-3 md:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s.title} className="relative flex gap-3 rounded-lg bg-ink p-4">
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${s.tone}`}>
              <s.icon className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-medium text-foreground">
                <span className="mr-1.5 text-muted tabular-nums">{i + 1}.</span>
                {s.title}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted">{s.body}</p>
            </div>
            {i < steps.length - 1 && <ChevronRight className="absolute top-1/2 -right-3 z-10 hidden h-5 w-5 -translate-y-1/2 text-muted md:block" />}
          </li>
        ))}
      </ol>
      <p className="mt-3 text-xs text-muted">
        Held money is under review (for example an open claim) and is released once resolved.{" "}
        <Link href={SETTINGS} className="font-medium text-mint hover:underline">
          Change your payout schedule
        </Link>
      </p>
    </section>
    </div>,
    document.body,
  );
}

/* ---------------------------------------------------------------- */

function BalanceCard({ schedule, onSchedule }: { schedule: boolean; onSchedule: () => void }) {
  const parts = [
    { key: "available", value: B.available, bar: "bg-mint" },
    { key: "pending", value: B.pending, bar: "bg-mint/40" },
    { key: "held", value: B.held, bar: "bg-brass" },
  ];
  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-ink-raised">
      <div className="relative flex flex-col gap-4 border-b border-border p-6 md:flex-row md:items-end md:justify-between">
        <div className="pointer-events-none absolute -top-24 -left-16 h-56 w-56 rounded-full bg-mint/10 blur-3xl" />
        <div className="relative">
          <p className="text-xs font-medium tracking-wide text-muted uppercase">Total balance</p>
          <p className="mt-1 text-4xl font-semibold tracking-tight text-foreground tabular-nums">{money(B.total)}</p>
          <div className="mt-3 flex h-1.5 w-full overflow-hidden rounded-full bg-ink-hover md:w-[420px]">
            {parts.map((p) => (
              <span key={p.key} className={p.bar} style={{ width: `${(p.value / B.total) * 100}%` }} />
            ))}
          </div>
        </div>
        <Link
          href={SETTINGS}
          className="relative inline-flex items-center gap-2 self-start rounded-full bg-mint-soft px-3 py-1.5 text-xs font-medium text-mint transition-opacity hover:opacity-80 md:self-auto"
        >
          <CalendarClock className="h-3.5 w-3.5" />
          {B.schedule} payouts · next {dayLong(B.nextPayout)}
          <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="grid divide-y divide-border md:grid-cols-3 md:divide-x md:divide-y-0">
        <div className="p-5">
          <Label dot="bg-mint" text="Available" />
          <p className="mt-1 text-2xl font-semibold text-foreground tabular-nums">{money(B.available)}</p>
          <p className="mt-1 text-xs text-muted">Paid automatically as soon as it’s available</p>
          <div className="mt-3 flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 text-muted">
              <Landmark className="h-3.5 w-3.5" /> To {B.bank}
            </span>
            <Link href={SETTINGS} className="inline-flex items-center gap-0.5 font-medium text-mint hover:underline">
              Payout settings <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="p-5">
          <Label dot="bg-mint/40" text="Pending clearance" />
          <p className="mt-1 text-2xl font-semibold text-foreground tabular-nums">{money(B.pending)}</p>
          <p className="mt-1 text-xs text-muted">Clears 3 days after delivery</p>
          <button
            type="button"
            onClick={onSchedule}
            aria-expanded={schedule}
            aria-controls="pending-schedule"
            className="mt-3 inline-flex items-center gap-0.5 text-xs font-medium text-mint hover:underline"
          >
            {schedule ? "Hide schedule" : "Schedule"} <ChevronDown className={`h-3.5 w-3.5 transition-transform ${schedule ? "rotate-180" : ""}`} />
          </button>
        </div>

        <div className="p-5">
          <Label dot="bg-brass" text="Held" />
          <p className="mt-1 text-2xl font-semibold text-brass tabular-nums">{money(B.held)}</p>
          <p className="mt-1 text-xs text-muted">Under review · released once resolved</p>
          <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-brass-soft px-2 py-0.5 text-[11px] font-medium text-brass">
            <ShieldAlert className="h-3 w-3" /> 1 order under review
          </span>
        </div>
      </div>
    </section>
  );
}

function downloadCsv(name: string, head: string[], rows: string[][]) {
  const esc = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const blob = new Blob([[head, ...rows].map((r) => r.map(esc).join(",")).join("\n")], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

function PendingSchedule({ onToast, onClose }: { onToast: (s: string) => void; onClose: () => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const count = pendingReleases.reduce((a, r) => a + r.orders.length, 0);

  function exportAll() {
    downloadCsv(
      "pending-clearance.csv",
      ["Release date", "Order", "Product", "Shipped", "Amount"],
      pendingReleases.flatMap((r) =>
        r.orders.map((o) => [r.date.toLocaleDateString("en-GB"), o.order, o.product, o.shipped.toLocaleDateString("en-GB"), o.amount.toFixed(2)]),
      ),
    );
    onToast(`Exported ${count} pending orders`);
  }

  return (
    <section id="pending-schedule" className="menu-pop scroll-mt-6 rounded-2xl border border-border bg-ink-raised p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-foreground">Pending clearance schedule</h2>
          <p className="mt-0.5 text-xs text-muted">
            Funds release once the order has shipped and 3 working days have passed. Click a row to see its orders.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportAll}
            className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-ink-hover"
          >
            <Download className="h-4 w-4" /> Export all pending
          </button>
          <button type="button" onClick={onClose} aria-label="Close schedule" className="rounded-lg p-2 text-muted hover:bg-ink-hover hover:text-foreground">
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-border">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="bg-ink text-left text-xs text-muted">
              <th className="px-4 py-2.5 font-medium">Releases</th>
              <th className="px-4 py-2.5 font-medium">Orders</th>
              <th className="px-4 py-2.5 text-right font-medium">Amount</th>
              <th className="px-4 py-2.5 text-right font-medium">Projected available</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {pendingReleases.map((r, i) => {
              const key = r.date.toISOString();
              const isOpen = open === key;
              return (
                <Fragment key={key}>
                  <tr
                    onClick={() => setOpen(isOpen ? null : key)}
                    onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setOpen(isOpen ? null : key))}
                    tabIndex={0}
                    aria-expanded={isOpen}
                    className={`cursor-pointer transition-colors outline-none hover:bg-ink-hover/50 focus-visible:bg-ink-hover/50 ${isOpen ? "bg-ink-hover/40" : ""}`}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <ChevronRight className={`h-4 w-4 text-muted transition-transform ${isOpen ? "rotate-90 text-mint" : ""}`} />
                        <span className="flex h-9 w-9 flex-col items-center justify-center rounded-lg bg-mint-soft leading-none text-mint">
                          <span className="text-[9px] font-semibold uppercase">{r.date.toLocaleDateString("en-GB", { month: "short" })}</span>
                          <span className="text-sm font-bold tabular-nums">{r.date.getDate()}</span>
                        </span>
                        <div>
                          <p className="font-medium text-foreground">{dayLong(r.date)}</p>
                          <p className="text-xs text-muted">{i === 0 ? "Next release" : `Release ${i + 1}`}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted tabular-nums">
                      {r.orders.length} order{r.orders.length === 1 ? "" : "s"}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-foreground tabular-nums">+{money(r.amount)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-3">
                        <span className="hidden h-1.5 w-28 overflow-hidden rounded-full bg-ink-hover md:block">
                          <span className="block h-full rounded-full bg-mint" style={{ width: `${(r.projected / B.pending) * 100}%` }} />
                        </span>
                        <span className="w-24 text-right font-medium text-mint tabular-nums">{money(r.projected)}</span>
                      </div>
                    </td>
                  </tr>
                  {isOpen && (
                    <tr className="bg-ink/60">
                      <td colSpan={4} className="px-4 py-3">
                        <ul className="menu-pop divide-y divide-border overflow-hidden rounded-lg border border-border bg-ink-raised">
                          {r.orders.map((o) => (
                            <li key={o.order} className="flex items-center gap-4 px-4 py-2.5 text-sm">
                              <Link href="/orders" className="w-40 shrink-0 font-mono text-xs text-mint hover:underline">
                                #{o.order}
                              </Link>
                              <span className="min-w-0 flex-1 truncate text-foreground">{o.product}</span>
                              <span className="hidden text-xs text-muted sm:block">Shipped {dayLong(o.shipped)}</span>
                              <span className="w-24 text-right font-medium text-foreground tabular-nums">{money(o.amount)}</span>
                            </li>
                          ))}
                        </ul>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="border-t border-border bg-ink text-sm">
              <td className="px-4 py-2.5 font-medium text-foreground">Total pending</td>
              <td className="px-4 py-2.5 text-muted tabular-nums">{count} orders</td>
              <td className="px-4 py-2.5 text-right font-semibold text-foreground tabular-nums">{money(B.pending)}</td>
              <td className="px-4 py-2.5 text-right text-xs text-muted">Paid daily to {B.bank}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}

function Label({ dot, text }: { dot: string; text: string }) {
  return (
    <p className="flex items-center gap-2 text-sm text-muted">
      <span className={`h-2 w-2 rounded-full ${dot}`} />
      {text}
    </p>
  );
}

/* ---------------------------------------------------------------- */

function LedgerTab({ onToast }: { onToast: (s: string) => void }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [range, setRange] = useState<DateRange>({ from: LEDGER_START, to: LEDGER_END });
  const [page, setPage] = useState(0);
  const [PAGE, setPageSize] = useState<(typeof PAGE_SIZES)[number]>(25);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!moreOpen) return;
    const close = (e: MouseEvent) => !moreRef.current?.contains(e.target as Node) && setMoreOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [moreOpen]);

  const rows = useMemo(() => {
    const test = [...FILTERS, ...MORE].find((f) => f[0] === filter)![2];
    const from = new Date(range.from).setHours(0, 0, 0, 0);
    const to = new Date(range.to).setHours(23, 59, 59, 999);
    return ledger.filter((e) => test(e.type) && +e.date >= from && +e.date <= to);
  }, [filter, range]);

  const totals = useMemo(() => {
    let inn = 0;
    let out = 0;
    for (const r of rows) {
      if (r.type === "Payout") continue;
      if (r.gross > 0) inn += r.gross;
      else out += r.gross;
    }
    return { inn, out, paid: rows.filter((r) => r.type === "Payout").reduce((a, r) => a - r.gross, 0) };
  }, [rows]);

  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const current = Math.min(page, pages - 1);
  const shown = rows.slice(current * PAGE, current * PAGE + PAGE);
  const moreLabel = MORE.find((m) => m[0] === filter)?.[1];

  const pick = (f: Filter) => {
    setFilter(f);
    setPage(0);
  };

  function exportCsv() {
    downloadCsv(
      `ledger-${range.from.toISOString().slice(0, 10)}-${range.to.toISOString().slice(0, 10)}.csv`,
      ["Date", "Type", "Description", "Net", "VAT", "Gross", "Balance"],
      rows.map((r) => [r.date.toLocaleDateString("en-GB"), r.type, r.description, r.net.toFixed(2), r.vat.toFixed(2), r.gross.toFixed(2), r.balance.toFixed(2)]),
    );
    onToast(`Exported ${rows.length} entries`);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="no-scrollbar flex overflow-x-auto rounded-lg border border-border bg-ink-raised p-0.5">
            {FILTERS.map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => pick(k)}
                className={`rounded-md px-3 py-1.5 text-sm whitespace-nowrap transition-colors ${
                  filter === k ? "bg-ink-hover font-medium text-foreground" : "text-muted hover:text-foreground"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="relative" ref={moreRef}>
            <button
              type="button"
              onClick={() => setMoreOpen((v) => !v)}
              aria-expanded={moreOpen}
              className={`inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm transition-colors ${
                moreLabel ? "bg-mint-soft text-mint" : "bg-ink-raised text-muted hover:text-foreground"
              }`}
            >
              {moreLabel ?? "More types"}
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
            {moreOpen && (
              <div className="menu-pop absolute top-full left-0 z-30 mt-1 w-48 rounded-xl border border-border bg-ink-raised p-1 shadow-[0_16px_40px_rgba(0,0,0,0.35)]">
                {MORE.map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => {
                      pick(k);
                      setMoreOpen(false);
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-sm text-foreground hover:bg-ink-hover"
                  >
                    {label}
                    {filter === k && <Check className="h-3.5 w-3.5 text-mint" />}
                  </button>
                ))}
              </div>
            )}
          </div>
          <DateRangePicker
            value={range}
            onChange={(r) => {
              setRange(r);
              setPage(0);
            }}
            min={LEDGER_START}
            max={LEDGER_END}
          />
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onToast(`Statement for ${fmtRange(range)} is being prepared`)}
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-ink-raised px-3 py-2 text-sm text-foreground hover:bg-ink-hover"
          >
            <FileText className="h-4 w-4 text-muted" /> Statement PDF
          </button>
          <button
            type="button"
            onClick={exportCsv}
            disabled={!rows.length}
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-ink-raised px-3 py-2 text-sm text-foreground hover:bg-ink-hover disabled:opacity-50"
          >
            <Download className="h-4 w-4 text-muted" /> Export CSV
          </button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat icon={ArrowDownLeft} tone="text-mint bg-mint-soft" label="Money in" value={`+${money(totals.inn)}`} />
        <Stat icon={ArrowUpRight} tone="text-danger bg-danger-soft" label="Fees, refunds & costs" value={`−${money(totals.out)}`} />
        <Stat icon={Landmark} tone="text-foreground bg-foreground/10" label="Paid to your bank" value={money(totals.paid)} />
      </div>

      <section className="overflow-hidden rounded-xl border border-border bg-ink-raised">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3">
          <p className="text-sm font-semibold text-foreground">
            Ledger entries <span className="ml-1 font-normal text-muted tabular-nums">{rows.length}</span>
          </p>
          <div className="flex items-center gap-2 text-sm text-muted">
            Show
            <div className="inline-flex rounded-lg border border-border bg-ink p-0.5" role="group" aria-label="Entries per page">
              {PAGE_SIZES.map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={PAGE === s}
                  onClick={() => {
                    setPageSize(s);
                    setPage(0);
                  }}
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
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs text-muted">
                <th className="px-5 py-3 font-medium">Date</th>
                <th className="px-3 py-3 font-medium">Type</th>
                <th className="px-3 py-3 font-medium">Description</th>
                <th className="px-3 py-3 text-right font-medium">Net</th>
                <th className="px-3 py-3 text-right font-medium">VAT</th>
                <th className="px-3 py-3 text-right font-medium">Gross</th>
                <th className="px-5 py-3 text-right font-medium">Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {shown.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-14 text-center">
                    <Receipt className="mx-auto h-6 w-6 text-muted" />
                    <p className="mt-2 text-sm font-medium text-foreground">No entries match</p>
                    <p className="text-sm text-muted">Try another type or a wider date range.</p>
                  </td>
                </tr>
              ) : (
                shown.map((e) => <LedgerRow key={e.id} e={e} />)
              )}
            </tbody>
          </table>
        </div>
        {rows.length > 0 && (
          <div className="flex flex-col gap-3 border-t border-border px-5 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
            <span className="text-muted tabular-nums">
              Showing <b className="font-medium text-foreground">{current * PAGE + 1}–{Math.min(rows.length, (current + 1) * PAGE)}</b> of {rows.length}{" "}
              {rows.length === 1 ? "entry" : "entries"}
            </span>
            {pages > 1 && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setPage(current - 1)}
                  disabled={current === 0}
                  className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-muted hover:bg-ink-hover hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" /> Previous
                </button>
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
                      className={`h-8 min-w-8 rounded-lg px-2 tabular-nums transition-colors ${
                        n === current ? "bg-mint font-semibold text-on-accent" : "text-muted hover:bg-ink-hover hover:text-foreground"
                      }`}
                    >
                      {n + 1}
                    </button>
                  ),
                )}
                <button
                  type="button"
                  onClick={() => setPage(current + 1)}
                  disabled={current >= pages - 1}
                  className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-muted hover:bg-ink-hover hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
                >
                  Next <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

function Stat({ icon: Icon, tone, label, value }: { icon: typeof Landmark; tone: string; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-ink-raised px-4 py-3">
      <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${tone}`}>
        <Icon className="h-4 w-4" />
      </span>
      <div>
        <p className="text-xs text-muted">{label}</p>
        <p className="text-base font-semibold text-foreground tabular-nums">{value}</p>
      </div>
    </div>
  );
}

function LedgerRow({ e }: { e: LedgerEntry }) {
  const [open, setOpen] = useState(false);
  const isPayout = e.type === "Payout";
  return (
    <>
      <tr className={`transition-colors hover:bg-ink-hover/40 ${isPayout ? "bg-ink/50" : ""}`}>
        <td className="px-5 py-3 whitespace-nowrap text-muted">{dayShort(e.date)}</td>
        <td className="px-3 py-3">
          <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${TYPE_STYLE[e.type]}`}>{e.type}</span>
        </td>
        <td className="px-3 py-3">
          {isPayout ? (
            <div className="flex items-center gap-2">
              <Landmark className="h-3.5 w-3.5 text-muted" />
              <span className="text-foreground">Payout to your bank account</span>
              <span className="text-muted">{B.bank}</span>
              {e.orders?.length ? (
                <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="inline-flex items-center gap-0.5 text-xs font-medium text-mint hover:underline">
                  {open ? "Hide" : "View"} {e.orders.length} orders
                  <ChevronDown className={`h-3 w-3 transition-transform ${open ? "rotate-180" : ""}`} />
                </button>
              ) : null}
            </div>
          ) : e.order ? (
            <span className="text-foreground">
              {e.description.split("#")[0]}
              <Link href="/orders" className="font-mono text-xs text-mint hover:underline">
                #{e.order}
              </Link>
            </span>
          ) : (
            <span className="text-foreground">{e.description}</span>
          )}
        </td>
        <td className="px-3 py-3 text-right text-muted tabular-nums">{signed(e.net)}</td>
        <td className="px-3 py-3 text-right text-muted tabular-nums">{e.vat === 0 ? "—" : signed(e.vat)}</td>
        <td className={`px-3 py-3 text-right font-semibold tabular-nums ${e.gross > 0 ? "text-mint" : "text-foreground"}`}>{signed(e.gross)}</td>
        <td className="px-5 py-3 text-right text-foreground tabular-nums">{money(e.balance)}</td>
      </tr>
      {open && e.orders && (
        <tr className="bg-ink/50">
          <td />
          <td colSpan={6} className="px-3 pb-3">
            <div className="menu-pop flex flex-wrap gap-1.5">
              {e.orders.map((o) => (
                <Link key={o} href="/orders" className="rounded-md border border-border bg-ink-raised px-2 py-1 font-mono text-[11px] text-muted hover:text-mint">
                  #{o}
                </Link>
              ))}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

/* ---------------------------------------------------------------- */

function DocumentsTab({ onToast }: { onToast: (s: string) => void }) {
  const [range, setRange] = useState<DateRange>({ from: LEDGER_START, to: LEDGER_END });
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <section className="rounded-xl border border-border bg-ink-raised p-5">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-mint-soft text-mint">
          <FileText className="h-5 w-5" />
        </span>
        <h2 className="mt-4 text-base font-semibold text-foreground">Statement of account</h2>
        <p className="mt-1 text-sm text-muted">Every sale, fee, refund and payout for a period, with opening and closing balances. Ready for your accountant.</p>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <DateRangePicker value={range} onChange={setRange} min={LEDGER_START} max={LEDGER_END} />
          <button
            type="button"
            onClick={() => onToast(`Statement for ${fmtRange(range)} is being prepared`)}
            className="inline-flex items-center gap-2 rounded-lg bg-mint px-3.5 py-2 text-sm font-semibold text-on-accent transition-opacity hover:opacity-90"
          >
            <Download className="h-4 w-4" /> Statement PDF
          </button>
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-border bg-ink-raised">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-foreground">VAT invoices</h2>
            <p className="text-xs text-muted">A1 invoices you monthly for referral and AdBoost fees, with VAT shown separately.</p>
          </div>
          <Link href={SETTINGS} className="hidden items-center gap-1 text-xs font-medium text-mint hover:underline sm:inline-flex">
            <Settings2 className="h-3.5 w-3.5" /> Billing details
          </Link>
        </div>
        <ul className="divide-y divide-border">
          {vatInvoices.map((inv) => (
            <li key={inv.id} className="flex items-center gap-4 px-5 py-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ink-hover text-muted">
                <Receipt className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-foreground">{inv.period}</p>
                <p className="text-xs text-muted">
                  <span className="font-mono">{inv.id}</span> · Fees {money(inv.fees)} · VAT {money(inv.vat)}
                </p>
              </div>
              <span className="hidden text-sm font-semibold text-foreground tabular-nums sm:block">{money(inv.fees + inv.vat)}</span>
              <button
                type="button"
                onClick={() => onToast(`${inv.id}.pdf downloaded`)}
                aria-label={`Download ${inv.id}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-xs text-foreground hover:bg-ink-hover"
              >
                <Download className="h-3.5 w-3.5" /> PDF
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
