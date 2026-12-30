"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Ban,
  Check,
  ChevronDown,
  CircleAlert,
  Clock,
  CreditCard,
  Gauge as GaugeIcon,
  Info,
  Lightbulb,
  RotateCcw,
  Truck,
  type LucideIcon,
} from "lucide-react";
import { api } from "@/lib/api";
import { dateTime, gbp } from "@/lib/format";
import { SellerReviews } from "@/components/seller-reviews";
import { Card, Empty, ErrorNote, Loading, Page, PageHeader } from "@/components/ui";

type Summary = {
  days: number;
  orders: number;
  units: number;
  sales: number;
  dispatchedOnTimeRate: number | null;
  lateDispatchRate: number | null;
  avgDispatchHours: number | null;
  cancellationRate: number | null;
  returnRate: number | null;
  disputeRate: number | null;
  openCases: number;
  /** Approved orders not sent yet and still inside the delivery promise. */
  awaitingDispatch?: number;
  score: number | null;
};

type Week = {
  weekStart: string;
  orders: number;
  measured: number;
  late: number;
  lateDispatchRate: number | null;
  cancellationRate: number | null;
  returnRate: number | null;
  disputeRate: number | null;
};

type LateOrder = {
  orderId: string;
  orderNumber: string;
  product: string;
  placedAt: string;
  shipBy: string;
  dispatchedAt: string | null;
  status: "late" | "missed";
};

type DueOrder = { orderId: string; orderNumber: string; product: string; placedAt: string; shipBy: string };

type Target = { max: number; label: string };

type Detail = Summary & {
  since: string;
  asOf: string;
  measured: number;
  late: LateOrder[];
  due?: DueOrder[];
  weekly: Week[];
  targets: Record<"lateDispatchRate" | "cancellationRate" | "returnRate" | "disputeRate" | "avgDispatchHours", Target>;
  dispatchHours: number;
};

type RateKey = "lateDispatchRate" | "cancellationRate" | "returnRate" | "disputeRate";

const RANGES = [30, 90, 180] as const;

const pct = (n: number | null | undefined) => {
  if (n === null || n === undefined) return "—";
  const v = n * 100;
  return `${Number.isInteger(v) ? v : v.toFixed(1)}%`;
};
const hours = (n: number | null) => (n === null ? "—" : n < 1 ? "Under 1 h" : `${n.toFixed(n < 10 ? 1 : 0)} h`);

type Status = "good" | "watch" | "risk" | "none";
const statusOf = (value: number | null, max: number): Status =>
  value === null ? "none" : value <= max * 0.8 ? "good" : value <= max ? "watch" : "risk";

const METRICS: { key: RateKey; title: string; icon: LucideIcon; means: string; improve: string }[] = [
  {
    key: "cancellationRate",
    title: "Cancellation rate",
    icon: Ban,
    means: "Share of orders cancelled before they were dispatched.",
    improve: "Keep stock counts right in Listings, and pause a listing as soon as you run out.",
  },
  {
    key: "returnRate",
    title: "Return rate",
    icon: RotateCcw,
    means: "Return requests opened by customers, as a share of your paid orders.",
    improve: "Grade devices carefully, describe the condition honestly and test the battery before you post.",
  },
  {
    key: "disputeRate",
    title: "Dispute rate",
    icon: CreditCard,
    means: "Cases customers escalated to Refurb Market, as a share of your paid orders.",
    improve: "Answer return requests within 3 days and offer a fair outcome before the customer escalates.",
  },
];

export function SellerPerformance() {
  const [days, setDays] = useState<(typeof RANGES)[number]>(90);
  const [data, setData] = useState<{ performance: Detail; recent: Summary; warnings?: SellerWarning[] } | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    api<{ performance: Detail; recent: Summary; warnings?: SellerWarning[] }>(`/seller/performance?days=${days}`)
      .then((r) => {
        setError("");
        setData(r);
      })
      .catch((e) => setError(e.message));
  }, [days]);

  useEffect(load, [load]);

  const p = data?.performance;
  const recent = data?.recent;

  return (
    <Page>
      <PageHeader
        title="Performance"
        sub={`How your account is doing over the last ${days} days, measured against the marketplace targets.`}
        actions={
          <>
            <div className="flex gap-1 rounded-lg border border-border p-0.5" role="tablist" aria-label="Period">
              {RANGES.map((d) => (
                <button
                  key={d}
                  type="button"
                  role="tab"
                  aria-selected={days === d}
                  onClick={() => setDays(d)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    days === d ? "bg-mint-soft text-mint" : "text-muted hover:text-foreground"
                  }`}
                >
                  {d} days
                </button>
              ))}
            </div>
            {p ? (
              <p className="inline-flex items-center gap-2 rounded-full border border-border bg-ink-raised px-3 py-1.5 text-xs text-muted">
                <span className="h-2 w-2 rounded-full bg-mint" /> As of {dateTime(p.asOf)}
              </p>
            ) : null}
          </>
        }
      />

      {error ? <ErrorNote message={error} onRetry={load} /> : null}
      {data?.warnings?.length ? <Warnings warnings={data.warnings} /> : null}
      {!data && !error ? (
        <Card>
          <Loading />
        </Card>
      ) : null}

      {p && recent && p.orders === 0 && p.measured === 0 ? (
        <Card>
          <Empty title="No orders in this period yet">
            Your figures appear here once customers buy from your listings. Send each order within the dispatch time shown on your listings to stay on target.
          </Empty>
        </Card>
      ) : null}

      {p && recent && (p.orders > 0 || p.measured > 0) ? <Report p={p} recent={recent} /> : null}

      {data ? <SellerReviews /> : null}
    </Page>
  );
}

type SellerWarning = { reason: string; note: string; at: string };

function Warnings({ warnings }: { warnings: SellerWarning[] }) {
  return (
    <section className="rounded-2xl border border-brass/40 bg-brass-soft p-4" aria-label="Warnings from Refurb Market">
      <p className="flex items-center gap-2 text-sm font-semibold text-brass">
        <CircleAlert className="h-4 w-4" /> Warnings from Refurb Market ({warnings.length})
      </p>
      <ul className="mt-2 flex flex-col gap-2 text-sm">
        {warnings.map((w, i) => (
          <li key={`${w.at}-${i}`}>
            <span className="font-medium text-foreground">{w.reason}</span>
            <span className="text-muted"> · {dateTime(w.at)}</span>
            {w.note ? <span className="block text-muted">{w.note}</span> : null}
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-muted">Repeated problems can lead to your account being suspended. Reply from Inbox if you need help.</p>
    </section>
  );
}

function Report({ p, recent }: { p: Detail; recent: Summary }) {
  const checks: { label: string; status: Status; value: string; href: string }[] = [
    {
      label: "Late dispatch",
      status: statusOf(p.lateDispatchRate, p.targets.lateDispatchRate.max),
      // Nothing measured yet but orders waiting: say so rather than "No data".
      value: p.lateDispatchRate === null && p.awaitingDispatch ? `${p.awaitingDispatch} due` : pct(p.lateDispatchRate),
      href: "#dispatch",
    },
    ...METRICS.map((m) => ({
      label: m.title.replace(" rate", "s"),
      status: statusOf(p[m.key], p.targets[m.key].max),
      value: pct(p[m.key]),
      href: `#${m.key}`,
    })),
  ];
  const measuredChecks = checks.filter((c) => c.status !== "none");
  const onTarget = measuredChecks.filter((c) => c.status !== "risk").length;

  return (
    <>
      {/* Health strip */}
      <section className="flex flex-col gap-4 rounded-2xl border border-border bg-ink-raised p-4 lg:flex-row lg:items-center">
        <div className="flex items-center gap-3 lg:pr-5">
          <ScoreBadge score={p.score} />
          <div>
            <p className="text-sm font-semibold text-foreground">
              {measuredChecks.length === 0
                ? "Not enough data yet"
                : onTarget === measuredChecks.length
                  ? "Every measure is on target"
                  : `${onTarget} of ${measuredChecks.length} measures on target`}
            </p>
            <p className="text-xs text-muted">
              {p.orders} paid order{p.orders === 1 ? "" : "s"} · {p.units} item{p.units === 1 ? "" : "s"} · {gbp(p.sales)} in sales
              {p.openCases ? ` · ${p.openCases} open case${p.openCases === 1 ? "" : "s"}` : ""}
            </p>
          </div>
        </div>
        <div className="no-scrollbar flex flex-1 gap-2 overflow-x-auto lg:border-l lg:border-border lg:pl-5">
          {checks.map((c) => (
            <a key={c.label} href={c.href} className="group flex shrink-0 items-center gap-2 rounded-lg bg-ink px-3 py-2 transition-colors hover:bg-ink-hover">
              <span className="text-xs text-muted group-hover:text-foreground">{c.label}</span>
              <span className="text-xs font-semibold text-foreground tabular-nums">{c.value}</span>
              <StatusIcon status={c.status} />
            </a>
          ))}
        </div>
      </section>

      {/* Dispatch hero */}
      <section id="dispatch" className="scroll-mt-6 overflow-hidden rounded-2xl border border-border bg-ink-raised">
        <div className="grid gap-6 p-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
          <div>
            <div className="flex items-start justify-between gap-3">
              <Title icon={Truck} title="Dispatched on time" />
              <StatusChip status={statusOf(p.lateDispatchRate, p.targets.lateDispatchRate.max)} />
            </div>
            <div className="mt-4 flex flex-wrap items-end gap-3">
              <p className="text-5xl font-semibold tracking-tight text-foreground tabular-nums">{pct(p.dispatchedOnTimeRate)}</p>
              <RecentChip value={recent.lateDispatchRate === null ? null : 1 - recent.lateDispatchRate} label="on time" />
            </div>
            <p className="mt-2 text-sm text-muted">
              Late dispatch <span className="font-semibold text-foreground">{pct(p.lateDispatchRate)}</span> · target {p.targets.lateDispatchRate.label.toLowerCase()}
            </p>
            <Gauge value={p.lateDispatchRate} max={p.targets.lateDispatchRate.max} label="Late dispatch" />
            <div className="mt-5 grid grid-cols-2 gap-3">
              <MiniStat icon={Clock} label="Average dispatch time" value={hours(p.avgDispatchHours)} hint={p.targets.avgDispatchHours.label} warn={p.avgDispatchHours !== null && p.avgDispatchHours > p.targets.avgDispatchHours.max} />
              <MiniStat icon={GaugeIcon} label="Orders measured" value={String(p.measured)} hint="Orders dispatched or past their dispatch deadline" />
            </div>
          </div>
          <div className="space-y-4">
            <Sparkline weeks={p.weekly} target={p.targets.lateDispatchRate.max} />
            <Explain
              icon={Info}
              label="What this means"
              text="Each order must be sent within the dispatch time shown on your listing (working days, Monday to Friday; orders after 2pm start the next working day). It is late when tracking is added after that deadline, or still missing once it has passed. Orders in Refurb Market's final check don't count."
            />
            <Explain icon={Lightbulb} label="How to improve" text="Dispatch every day you trade, add tracking as soon as the parcel is booked, and pause listings when you are away." />
          </div>
        </div>
        {p.due && p.due.length > 0 ? <DueOrders orders={p.due} /> : null}
        <LateOrders orders={p.late} total={p.measured} />
      </section>

      <div className="grid gap-5 lg:grid-cols-3">
        {METRICS.map((m) => (
          <MetricCard key={m.key} metric={m} value={p[m.key]} recent={recent[m.key]} target={p.targets[m.key]} />
        ))}
      </div>

      <p className="flex items-center gap-1.5 text-xs text-muted">
        <Info className="h-3.5 w-3.5" />
        Based on {p.orders} paid order{p.orders === 1 ? "" : "s"} in the last {p.days} days ({recent.orders} in the last {recent.days}).
      </p>
    </>
  );
}

/* ---------------------------------------------------------------- */

function Title({ icon: Icon, title }: { icon: LucideIcon; title: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink-hover text-muted">
        <Icon className="h-4 w-4" />
      </span>
      <h2 className="text-base font-semibold text-foreground">{title}</h2>
    </div>
  );
}

function ScoreBadge({ score }: { score: number | null }) {
  const tone = score === null ? "bg-ink-hover text-muted" : score >= 90 ? "bg-mint-soft text-mint" : score >= 70 ? "bg-brass-soft text-brass" : "bg-danger-soft text-danger";
  return (
    <span className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl ${tone}`} title="Performance score out of 100">
      <span className="text-lg leading-none font-semibold tabular-nums">{score === null ? "—" : score}</span>
      <span className="text-[9px] leading-none opacity-80">score</span>
    </span>
  );
}

function StatusIcon({ status }: { status: Status }) {
  if (status === "none") return <span className="text-[10px] text-muted">No data</span>;
  if (status === "good") return <Check className="h-3.5 w-3.5 text-mint" />;
  return <CircleAlert className={`h-3.5 w-3.5 ${status === "watch" ? "text-brass" : "text-danger"}`} />;
}

function StatusChip({ status }: { status: Status }) {
  const s = {
    good: ["On target", "bg-mint-soft text-mint", "bg-mint"],
    watch: ["Near the limit", "bg-brass-soft text-brass", "bg-brass"],
    risk: ["Over target", "bg-danger-soft text-danger", "bg-danger"],
    none: ["No data yet", "bg-ink-hover text-muted", "bg-muted"],
  }[status];
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${s[1]}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${s[2]}`} />
      {s[0]}
    </span>
  );
}

function RecentChip({ value, label }: { value: number | null; label: string }) {
  if (value === null) return null;
  return (
    <span className="mb-1.5 inline-flex items-center gap-1 rounded-full bg-ink-hover px-2 py-0.5 text-[11px] font-medium text-muted">
      {pct(value)}{label ? ` ${label}` : ""} in the last 30 days
    </span>
  );
}

function MiniStat({ icon: Icon, label, value, hint, warn }: { icon: LucideIcon; label: string; value: string; hint: string; warn?: boolean }) {
  return (
    <div className="rounded-xl bg-ink p-3.5">
      <p className="flex items-center gap-1.5 text-xs text-muted">
        <Icon className="h-3.5 w-3.5" /> {label}
      </p>
      <p className={`mt-1 text-xl font-semibold tabular-nums ${warn ? "text-brass" : "text-foreground"}`}>{value}</p>
      <p className="mt-0.5 text-[11px] text-muted">{hint}</p>
    </div>
  );
}

function Explain({ icon: Icon, label, text }: { icon: LucideIcon; label: string; text: string }) {
  return (
    <div className="flex gap-3 rounded-xl bg-ink p-3.5">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-mint" />
      <p className="text-sm leading-relaxed text-muted">
        <span className="font-semibold text-foreground">{label}: </span>
        {text}
      </p>
    </div>
  );
}

/** Lower is better: green up to the target, red beyond. Scale runs to 3× the target. */
function Gauge({ value, max, label }: { value: number | null; max: number; label: string }) {
  const top = max * 3;
  const at = (v: number) => Math.min(100, Math.max(0, (v / top) * 100));
  const t = at(max);
  return (
    <div className="mt-5">
      <div className="relative h-2.5 rounded-full bg-danger-soft">
        <span className="absolute inset-y-0 left-0 rounded-full bg-mint-soft" style={{ right: `${100 - t}%` }} />
        <span className="absolute -top-1.5 -bottom-1.5 w-0 border-l-2 border-dashed border-foreground/60" style={{ left: `${t}%` }} />
        {value !== null ? (
          <span
            className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-ink-raised bg-mint shadow-[0_0_0_1px_var(--mint)]"
            style={{ left: `${at(value)}%` }}
          />
        ) : null}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-mint" /> {label} <b className="font-semibold text-foreground tabular-nums">{pct(value)}</b>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-0 border-l-2 border-dashed border-foreground/60" /> Target {pct(max)} or less
        </span>
      </div>
    </div>
  );
}

function Sparkline({ weeks, target }: { weeks: Week[]; target: number }) {
  const W = 360;
  const H = 72;
  const points = weeks.map((w, i) => ({ i, v: w.lateDispatchRate }));
  const vals = points.flatMap((p) => (p.v === null ? [] : [p.v]));
  if (weeks.length < 2 || vals.length === 0) {
    return (
      <div className="rounded-xl bg-ink p-3.5 text-xs text-muted">
        Weekly late dispatch appears here once orders reach their dispatch deadline.
      </div>
    );
  }
  let lo = Math.min(...vals, target);
  let hi = Math.max(...vals, target);
  const pad = (hi - lo || 0.05) * 0.25;
  lo = Math.max(0, lo - pad);
  hi += pad;
  const x = (i: number) => (i / (weeks.length - 1)) * W;
  const y = (v: number) => H - ((v - lo) / (hi - lo)) * H;
  // Weeks with no measured orders are skipped, so the line joins the weeks around them.
  const drawn = points.filter((p): p is { i: number; v: number } => p.v !== null);
  const line = drawn.map((p, k) => `${k ? "L" : "M"}${x(p.i).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ");
  const first = drawn[0];
  const last = drawn[drawn.length - 1];
  return (
    <div className="min-w-0">
      <p className="mb-2 text-xs text-muted">Late dispatch by week, last {weeks.length} weeks</p>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-[72px] w-full overflow-visible" preserveAspectRatio="none" aria-hidden>
        <defs>
          <linearGradient id="perf-late-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--mint)" stopOpacity="0.25" />
            <stop offset="100%" stopColor="var(--mint)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <line x1="0" x2={W} y1={y(target)} y2={y(target)} stroke="currentColor" className="text-muted" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
        {drawn.length > 1 ? <path d={`${line} L${x(last.i)},${H} L${x(first.i)},${H} Z`} fill="url(#perf-late-fill)" /> : null}
        <path d={line} fill="none" stroke="var(--mint)" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        {drawn.length === 1 ? <circle cx={x(first.i)} cy={y(first.v)} r="3" fill="var(--mint)" /> : null}
      </svg>
      <div className="mt-1 flex justify-between text-[10px] text-muted">
        <span>{weeks.length} weeks ago</span>
        <span>Target {pct(target)}</span>
        <span>This week</span>
      </div>
    </div>
  );
}

function MetricCard({
  metric,
  value,
  recent,
  target,
}: {
  metric: (typeof METRICS)[number];
  value: number | null;
  recent: number | null;
  target: Target;
}) {
  const status = statusOf(value, target.max);
  return (
    <section id={metric.key} className="scroll-mt-6 rounded-2xl border border-border bg-ink-raised p-6">
      <div className="flex items-start justify-between gap-3">
        <Title icon={metric.icon} title={metric.title} />
        <StatusChip status={status} />
      </div>
      <div className="mt-4 flex flex-wrap items-end gap-3">
        <p className="text-4xl font-semibold tracking-tight text-foreground tabular-nums">{value === null ? "No data yet" : pct(value)}</p>
        <RecentChip value={recent} label="" />
      </div>
      <p className="mt-2 text-xs text-muted">Target: {target.label.toLowerCase()}</p>
      <Gauge value={value} max={target.max} label="You" />
      <div className="mt-4 space-y-3">
        <Explain icon={Info} label="What this means" text={metric.means} />
        <Explain icon={Lightbulb} label="How to improve" text={metric.improve} />
      </div>
    </section>
  );
}

function DueOrders({ orders }: { orders: DueOrder[] }) {
  return (
    <div className="border-t border-border px-6 py-4">
      <p className="flex items-center gap-2 text-sm font-medium text-foreground">
        <Clock className="h-4 w-4 text-brass" /> {orders.length} order{orders.length === 1 ? "" : "s"} to send before the deadline
      </p>
      <ul className="mt-2 space-y-1.5 text-sm">
        {orders.slice(0, 10).map((o) => (
          <li key={o.orderId} className="flex flex-wrap items-baseline gap-x-2">
            <Link href={`/orders/${o.orderId}`} className="font-mono text-xs text-mint hover:underline">
              #{o.orderNumber || o.orderId.slice(-6)}
            </Link>
            <span className="max-w-[320px] truncate text-xs text-muted">{o.product}</span>
            <span className="ml-auto text-xs text-foreground">Send by {dateTime(o.shipBy)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function LateOrders({ orders, total }: { orders: LateOrder[]; total: number }) {
  const [open, setOpen] = useState(false);
  if (orders.length === 0) {
    return (
      <p className="flex items-center gap-2 border-t border-border px-6 py-4 text-sm text-muted">
        <Check className="h-4 w-4 text-mint" /> No late orders in this period.
      </p>
    );
  }
  return (
    <div className="border-t border-border">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center gap-2 px-6 py-4 text-left text-sm font-medium text-mint transition-colors hover:bg-ink-hover/40"
      >
        Show orders that shipped late or missed the deadline
        <span className="rounded-full bg-mint-soft px-1.5 text-[11px] tabular-nums">{orders.length}</span>
        <ChevronDown className={`ml-auto h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open ? (
        <div className="overflow-x-auto px-6 pb-5">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="bg-ink text-left text-xs text-muted">
                <th className="rounded-l-lg px-4 py-2.5 font-medium">Order</th>
                <th className="px-4 py-2.5 font-medium">Placed</th>
                <th className="px-4 py-2.5 font-medium">Ship by</th>
                <th className="px-4 py-2.5 font-medium">Tracking added</th>
                <th className="rounded-r-lg px-4 py-2.5 text-right font-medium">Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {orders.map((o) => (
                <tr key={o.orderId}>
                  <td className="px-4 py-3">
                    <Link href={`/orders/${o.orderId}`} className="font-mono text-xs text-mint hover:underline">
                      #{o.orderNumber || o.orderId.slice(-6)}
                    </Link>
                    <p className="mt-0.5 max-w-[260px] truncate text-xs text-muted">{o.product}</p>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-muted">{dateTime(o.placedAt)}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-muted">{dateTime(o.shipBy)}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-foreground">
                    {o.dispatchedAt ? dateTime(o.dispatchedAt) : <span className="text-muted">Not yet</span>}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        o.status === "late" ? "bg-brass-soft text-brass" : "bg-danger-soft text-danger"
                      }`}
                    >
                      {o.status === "late" ? "Shipped late" : "Missed deadline"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-xs text-muted">
            {orders.length} of {total} measured orders were not dispatched by their deadline.
          </p>
        </div>
      ) : null}
    </div>
  );
}
