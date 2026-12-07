"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  CircleAlert,
  CreditCard,
  Lightbulb,
  Info,
  Minus,
  PackageCheck,
  ReceiptText,
  RotateCcw,
  Star,
  Truck,
  type LucideIcon,
} from "lucide-react";
import {
  AS_OF,
  dispatch,
  lateOrders,
  metrics,
  ORDERS_30,
  ORDERS_90,
  statusOf,
  trendOf,
  type LateOrder,
  type Metric,
} from "@/lib/performance-data";

const ICONS: Record<string, LucideIcon> = {
  dispatch: Truck,
  returns: RotateCcw,
  refunds: ReceiptText,
  disputes: CreditCard,
  reviews: Star,
};

const pct = (n: number) => `${Number.isInteger(n) ? n : n.toFixed(1)}%`;
const stamp = (d: Date) =>
  `${d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}, ${d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;
const short = (d: Date) =>
  `${d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}, ${d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;

export function PerformancePageView() {
  const all = [dispatch, ...metrics];
  const onTarget = all.filter((m) => statusOf(m) !== "risk").length;

  return (
    <div className="animate-fade-up w-full space-y-6 px-6 py-8 lg:px-10">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">Performance</h1>
          <p className="mt-1 text-sm text-muted">How your account is doing over the last 90 days, measured against the marketplace targets.</p>
        </div>
        <p className="inline-flex items-center gap-2 self-start rounded-full border border-border bg-ink-raised px-3 py-1.5 text-xs text-muted">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-mint opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-mint" />
          </span>
          As of {stamp(AS_OF)}
        </p>
      </header>

      {/* Health strip */}
      <section className="flex flex-col gap-4 rounded-2xl border border-border bg-ink-raised p-4 lg:flex-row lg:items-center">
        <div className="flex items-center gap-3 lg:pr-5">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-mint-soft text-mint">
            <PackageCheck className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-semibold text-foreground">
              {onTarget === all.length ? "Every metric is on target" : `${onTarget} of ${all.length} metrics on target`}
            </p>
            <p className="text-xs text-muted">
              {ORDERS_90} orders in the last 90 days · {ORDERS_30} in the last 30
            </p>
          </div>
        </div>
        <div className="no-scrollbar flex flex-1 gap-2 overflow-x-auto lg:border-l lg:border-border lg:pl-5">
          {all.map((m) => {
            const Icon = ICONS[m.id];
            const s = statusOf(m);
            return (
              <a
                key={m.id}
                href={`#${m.id}`}
                className="group flex shrink-0 items-center gap-2 rounded-lg bg-ink px-3 py-2 transition-colors hover:bg-ink-hover"
              >
                <Icon className="h-3.5 w-3.5 text-muted group-hover:text-foreground" />
                <span className="text-xs text-muted group-hover:text-foreground">{m.title.replace(" caused by order issues", "")}</span>
                <span className="text-xs font-semibold text-foreground tabular-nums">{pct(m.value)}</span>
                {s === "good" ? (
                  <Check className="h-3.5 w-3.5 text-mint" />
                ) : (
                  <CircleAlert className={`h-3.5 w-3.5 ${s === "watch" ? "text-brass" : "text-danger"}`} />
                )}
              </a>
            );
          })}
        </div>
      </section>

      <MetricCard m={dispatch} hero>
        <LateOrders orders={lateOrders} />
      </MetricCard>

      <div className="grid gap-5 lg:grid-cols-2">
        {metrics.map((m) => (
          <MetricCard key={m.id} m={m} />
        ))}
      </div>

      <p className="flex items-center gap-1.5 text-xs text-muted">
        <Info className="h-3.5 w-3.5" />
        Based on {ORDERS_90} orders in the last 90 days ({ORDERS_30} in the last 30). Figures refresh hourly.
      </p>
    </div>
  );
}

/* ---------------------------------------------------------------- */

function MetricCard({ m, hero, children }: { m: Metric; hero?: boolean; children?: React.ReactNode }) {
  const Icon = ICONS[m.id];
  const status = statusOf(m);
  const trend = trendOf(m);
  const breached = m.better === "higher" ? m.recent < m.target : m.recent > m.target;

  return (
    <section id={m.id} className="scroll-mt-6 overflow-hidden rounded-2xl border border-border bg-ink-raised">
      <div className={`grid gap-6 p-6 ${hero ? "xl:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]" : ""}`}>
        <div>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink-hover text-muted">
                <Icon className="h-4 w-4" />
              </span>
              <h2 className="text-base font-semibold text-foreground">{m.title}</h2>
            </div>
            <StatusChip status={status} className={hero ? "xl:hidden" : ""} />
          </div>

          <div className="mt-4 flex flex-wrap items-end gap-3">
            <p className={`font-semibold tracking-tight text-foreground tabular-nums ${hero ? "text-5xl" : "text-4xl"}`}>{pct(m.value)}</p>
            <TrendChip m={m} trend={trend} />
          </div>

          <Gauge m={m} />

          {breached && (
            <p className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-brass-soft px-2.5 py-1.5 text-xs text-brass">
              <CircleAlert className="h-3.5 w-3.5" />
              The last 30 days ({pct(m.recent)}) are past the {pct(m.target)} target. Worth a look before it shows in the 90-day figure.
            </p>
          )}
        </div>

        <div className={hero ? "space-y-4" : "space-y-3"}>
          {hero && (
            <div className="flex items-start justify-between gap-4">
              <Sparkline m={m} />
              <StatusChip status={status} className="hidden xl:inline-flex" />
            </div>
          )}
          <Explain icon={Info} label="What this means" text={m.means} />
          <Explain icon={Lightbulb} label="How to improve" text={m.improve} />
        </div>
      </div>
      {children}
    </section>
  );
}

function StatusChip({ status, className = "" }: { status: ReturnType<typeof statusOf>; className?: string }) {
  const s = {
    good: ["Good", "bg-mint-soft text-mint", "bg-mint"],
    watch: ["Good · watch", "bg-brass-soft text-brass", "bg-brass"],
    risk: ["At risk", "bg-danger-soft text-danger", "bg-danger"],
  }[status];
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${s[1]} ${className}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${s[2]}`} />
      {s[0]}
    </span>
  );
}

function TrendChip({ m, trend }: { m: Metric; trend: -1 | 0 | 1 }) {
  if (trend === 0) {
    return (
      <span className="mb-1.5 inline-flex items-center gap-1 rounded-full bg-ink-hover px-2 py-0.5 text-[11px] font-medium text-muted">
        <Minus className="h-3 w-3" /> Steady over 90 days
      </span>
    );
  }
  const Arrow = m.recent > m.value ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={`mb-1.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
        trend < 0 ? "bg-danger-soft text-danger" : "bg-mint-soft text-mint"
      }`}
    >
      <Arrow className="h-3 w-3" />
      {pct(m.recent)} in the last 30 days
    </span>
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

/* ---------------------------------------------------------------- */

/** Where a value sits on the gauge, 0–100 (clamped). */
const pos = (m: Metric, v: number) => {
  const [lo, hi] = m.scale;
  return Math.min(100, Math.max(0, ((v - lo) / (hi - lo)) * 100));
};

function Gauge({ m }: { m: Metric }) {
  const t = pos(m, m.target);
  const zone = m.better === "higher" ? { left: `${t}%`, right: 0 } : { left: 0, right: `${100 - t}%` };
  const you = pos(m, m.value);
  return (
    <div className="mt-5">
      <div className="relative h-2.5 rounded-full bg-danger-soft">
        <span className="absolute inset-y-0 rounded-full bg-mint-soft" style={zone} />
        {/* platform average */}
        <span className="absolute -top-1 -bottom-1 w-0.5 rounded-full bg-muted/70" style={{ left: `calc(${pos(m, m.platform)}% - 1px)` }} />
        {/* target */}
        <span className="absolute -top-1.5 -bottom-1.5 w-0 border-l-2 border-dashed border-foreground/60" style={{ left: `${t}%` }} />
        {/* you */}
        <span
          className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-ink-raised bg-mint shadow-[0_0_0_1px_var(--mint)]"
          style={{ left: `${you}%` }}
        />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-mint" /> You <b className="font-semibold text-foreground tabular-nums">{pct(m.value)}</b>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-0 border-l-2 border-dashed border-foreground/60" /> Target {pct(m.target)} {m.better === "higher" ? "or more" : "or less"}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-0.5 rounded-full bg-muted/70" /> Platform average {pct(m.platform)}
        </span>
      </div>
    </div>
  );
}

function Sparkline({ m }: { m: Metric }) {
  const W = 360;
  const H = 72;
  const vals = [...m.weekly, m.target];
  let lo = Math.min(...vals);
  let hi = Math.max(...vals);
  const pad = (hi - lo || 1) * 0.25;
  lo -= pad;
  hi += pad;
  const x = (i: number) => (i / (m.weekly.length - 1)) * W;
  const y = (v: number) => H - ((v - lo) / (hi - lo)) * H;
  const line = m.weekly.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  return (
    <div className="min-w-0 flex-1">
      <p className="mb-2 text-xs text-muted">Weekly, last 13 weeks</p>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-[72px] w-full overflow-visible" preserveAspectRatio="none" aria-hidden>
        <defs>
          <linearGradient id={`fill-${m.id}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--mint)" stopOpacity="0.25" />
            <stop offset="100%" stopColor="var(--mint)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <line x1="0" x2={W} y1={y(m.target)} y2={y(m.target)} stroke="currentColor" className="text-muted" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
        <path d={`${line} L${W},${H} L0,${H} Z`} fill={`url(#fill-${m.id})`} />
        <path d={line} fill="none" stroke="var(--mint)" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      </svg>
      <div className="mt-1 flex justify-between text-[10px] text-muted">
        <span>13 weeks ago</span>
        <span>Target {pct(m.target)}</span>
        <span>This week</span>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- */

function LateOrders({ orders }: { orders: LateOrder[] }) {
  const [open, setOpen] = useState(false);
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
      {open && (
        <div className="menu-pop overflow-x-auto px-6 pb-5">
          <table className="w-full min-w-[760px] overflow-hidden rounded-xl text-sm">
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
                <tr key={o.order}>
                  <td className="px-4 py-3">
                    <Link href="/orders" className="font-mono text-xs text-mint hover:underline">
                      #{o.order}
                    </Link>
                    <p className="mt-0.5 truncate text-xs text-muted">{o.product}</p>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-muted">{short(o.placed)}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-muted">{short(o.shipBy)}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-foreground">{o.tracked ? short(o.tracked) : <span className="text-muted">Never added</span>}</td>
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
            {orders.length} of {ORDERS_90} orders · each one moves on-time dispatch by about {(100 / ORDERS_90).toFixed(1)} percentage points.
          </p>
        </div>
      )}
    </div>
  );
}
