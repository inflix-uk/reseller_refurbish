"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import { Clock, Send } from "lucide-react";
import { Button } from "@/components/ui";

/** Shared types and pieces for returns, disputes, issues and the inbox. */

export type ChatMessage = {
  id: string;
  from: "customer" | "seller" | "admin" | "system";
  name: string;
  body: string;
  attachments?: { filename: string; path: string }[];
  at: string;
};

export type CaseItem = {
  variantId: string;
  productId: string;
  productName: string;
  variantName: string;
  qty: number;
  unitPrice: number;
  total: number;
};

export type CaseStatus = "open" | "accepted" | "refused" | "escalated" | "resolved" | "closed";

export type Resolution = {
  outcome?: "refund" | "partial_refund" | "replacement" | "repair" | "rejected" | "none";
  refundAmount: number;
  decidedBy: "seller" | "admin" | null;
  note: string;
  at: string | null;
};

export type CaseLink = { id: string; reference: string; status: CaseStatus; resolution?: Resolution | null };

export type SellerCase = {
  id: string;
  kind: "return" | "dispute" | "issue";
  reference: string;
  status: CaseStatus;
  orderId: string | null;
  orderNumber: string;
  parentCaseId: string | null;
  customer: { name: string };
  items: CaseItem[];
  total: number;
  subject: string;
  category: string;
  reason: string;
  details: string;
  respondBy: string | null;
  overdue: boolean;
  awaitingSeller: boolean;
  returnTracking: { carrier?: string; number?: string; at?: string } | null;
  resolution: Resolution | null;
  unread: boolean;
  lastMessageAt: string;
  createdAt: string;
  updatedAt: string;
  messages?: ChatMessage[];
  // Detail extras
  dispute?: CaseLink | null;
  parent?: CaseLink | null;
  maxRefund?: number;
};

export type SellerThread = {
  id: string;
  sellerId: string;
  orderId: string | null;
  orderNumber: string;
  subject: string;
  status: "open" | "closed";
  customer: { name: string };
  unread: boolean;
  lastMessage: { from: ChatMessage["from"]; body: string; at: string } | null;
  lastMessageAt: string;
  createdAt: string;
  messages?: ChatMessage[];
};

export const STATUS_LABEL: Record<CaseStatus, string> = {
  open: "Open",
  accepted: "Accepted",
  refused: "Refused",
  escalated: "Escalated",
  resolved: "Resolved",
  closed: "Closed",
};

export const STATUS_TONE: Record<CaseStatus, "mint" | "brass" | "danger" | "muted"> = {
  open: "brass",
  accepted: "mint",
  refused: "danger",
  escalated: "danger",
  resolved: "muted",
  closed: "muted",
};

export const OUTCOME_LABEL: Record<NonNullable<Resolution["outcome"]>, string> = {
  refund: "Full refund",
  partial_refund: "Partial refund",
  replacement: "Replacement",
  repair: "Repair",
  rejected: "Refused",
  none: "No action",
};

/* ---------- time ---------- */

let nowCache = 0;
const subscribeNow = (cb: () => void) => {
  const t = setInterval(() => {
    nowCache = Date.now();
    cb();
  }, 60_000);
  return () => clearInterval(t);
};
const readNow = () => {
  if (!nowCache) nowCache = Date.now();
  return nowCache;
};

/** Current time in the browser, refreshed every minute. 0 during prerender. */
export function useNow() {
  return useSyncExternalStore(subscribeNow, readNow, () => 0);
}

const HOUR = 3_600_000;

function span(ms: number) {
  const h = Math.floor(ms / HOUR);
  const d = Math.floor(h / 24);
  if (d > 0) return `${d}d ${h % 24}h`;
  if (h > 0) return `${h}h`;
  return `${Math.max(1, Math.floor(ms / 60_000))}m`;
}

/** "2d 4h left" or "Overdue by 5h". */
export function timeLeft(respondBy: string | null | undefined, now: number) {
  if (!respondBy || !now) return "";
  const ms = new Date(respondBy).getTime() - now;
  return ms >= 0 ? `${span(ms)} left` : `Overdue by ${span(-ms)}`;
}

/** Time left for the seller to answer. */
export function RespondBy({ respondBy, className = "" }: { respondBy: string | null | undefined; className?: string }) {
  const now = useNow();
  if (!respondBy) return null;
  if (!now) {
    return <span className={`inline-flex items-center gap-1 rounded-full bg-ink-hover px-2 py-0.5 text-xs font-medium text-muted ${className}`}>Answer soon</span>;
  }
  const ms = new Date(respondBy).getTime() - now;
  const tone = ms < 0 ? "bg-danger-soft text-danger" : ms < 24 * HOUR ? "bg-brass-soft text-brass" : "bg-ink-hover text-muted";
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ${tone} ${className}`}>
      <Clock className="h-3 w-3" />
      {timeLeft(respondBy, now)}
    </span>
  );
}

export function UnreadDot({ on, label = "Unread" }: { on: boolean; label?: string }) {
  if (!on) return null;
  return <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-mint" title={label} aria-label={label} />;
}

/* ---------- conversation ---------- */

const time = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });

const WHO: Record<ChatMessage["from"], string> = {
  customer: "Customer",
  seller: "You",
  admin: "Refurb Market",
  system: "Refurb Market",
};

function initials(m: ChatMessage) {
  if (m.from === "admin") return "RM";
  const src = m.name || WHO[m.from];
  return (
    src
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join("") || "?"
  );
}

export function Conversation({ messages, emptyText = "No messages yet." }: { messages: ChatMessage[]; emptyText?: string }) {
  if (messages.length === 0) return <p className="px-5 py-8 text-center text-sm text-muted">{emptyText}</p>;
  return (
    <ol className="space-y-4 px-5 py-5">
      {messages.map((m, i) => {
        const prev = i > 0 ? messages[i - 1] : null;
        const newDay = !prev || new Date(prev.at).toDateString() !== new Date(m.at).toDateString();
        const mine = m.from === "seller";
        return (
          <li key={m.id || i}>
            {newDay ? (
              <p className="mb-4 flex items-center gap-3 text-xs text-muted">
                <span className="h-px flex-1 bg-border" />
                {day(m.at)}
                <span className="h-px flex-1 bg-border" />
              </p>
            ) : null}
            {m.from === "system" ? (
              <p className="mx-auto max-w-lg text-center text-xs text-muted">
                {m.body} <span className="whitespace-nowrap">· {time(m.at)}</span>
              </p>
            ) : (
              <div className={`flex gap-3 ${mine ? "flex-row-reverse" : ""}`}>
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                    m.from === "admin" ? "bg-mint text-on-accent" : "bg-ink-hover text-foreground"
                  }`}
                >
                  {initials(m)}
                </span>
                <div className={`flex max-w-[75%] flex-col ${mine ? "items-end" : "items-start"}`}>
                  <div
                    className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap text-foreground ${
                      mine ? "rounded-tr-sm bg-mint-soft" : "rounded-tl-sm bg-ink ring-1 ring-border"
                    }`}
                  >
                    {m.body}
                  </div>
                  <span className="mt-1 text-[11px] text-muted">
                    {mine ? "You" : m.from === "admin" ? "Refurb Market" : m.name || WHO[m.from]} · {time(m.at)}
                  </span>
                </div>
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** Message box. `onSend` throws to show an error; resolves to clear the box. */
export function Composer({
  onSend,
  placeholder = "Write a message",
  note,
  disabled,
}: {
  onSend: (body: string) => Promise<void>;
  placeholder?: string;
  note?: React.ReactNode;
  disabled?: boolean;
}) {
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function send(e?: FormEvent) {
    e?.preventDefault();
    const body = draft.trim();
    if (!body || busy) return;
    setBusy(true);
    setError("");
    try {
      await onSend(body);
      setDraft("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={send} className="border-t border-border p-4">
      {note ? <p className="mb-2 text-xs text-muted">{note}</p> : null}
      <textarea
        aria-label="Message"
        value={draft}
        disabled={disabled}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            void send();
          }
        }}
        rows={3}
        maxLength={4000}
        placeholder={placeholder}
        className="w-full resize-y rounded-lg border border-border bg-ink px-3 py-2.5 text-sm text-foreground outline-none placeholder:text-muted focus:border-mint/60 disabled:opacity-60"
      />
      {error ? <p className="mt-2 text-sm text-danger">{error}</p> : null}
      <div className="mt-2 flex items-center gap-2">
        <span className="text-[11px] text-muted">Ctrl + Enter to send</span>
        <Button type="submit" busy={busy} disabled={disabled || !draft.trim()} className="ml-auto">
          {busy ? null : <Send className="h-4 w-4" />}
          Send
        </Button>
      </div>
    </form>
  );
}

/** Underline tabs with counts, as on the demo returns screen. */
export function UnderlineTabs<K extends string>({
  tabs,
  value,
  onChange,
  counts,
  alert,
}: {
  tabs: ReadonlyArray<{ key: K; label: string }>;
  value: K;
  onChange: (k: K) => void;
  counts?: Partial<Record<K, number>>;
  /** Tabs whose count is shown as a warning (brass/danger). */
  alert?: Partial<Record<K, "brass" | "danger">>;
}) {
  return (
    <div className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto border-b border-border px-1" role="tablist">
      {tabs.map((t) => {
        const on = value === t.key;
        const n = counts?.[t.key] ?? 0;
        const warn = alert?.[t.key];
        return (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(t.key)}
            className={`relative inline-flex shrink-0 items-center gap-2 px-3 pt-1.5 pb-3 text-sm transition-colors ${
              on ? "font-medium text-foreground" : "text-muted hover:text-foreground"
            }`}
          >
            {t.label}
            {n > 0 ? (
              <span
                className={`rounded-full px-1.5 py-px text-[11px] tabular-nums ${
                  warn === "danger"
                    ? "bg-danger font-semibold text-on-accent"
                    : warn === "brass"
                      ? "bg-brass font-semibold text-on-accent"
                      : on
                        ? "bg-mint text-on-accent"
                        : "bg-ink-hover text-muted"
                }`}
              >
                {n}
              </span>
            ) : null}
            {on ? <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-mint" /> : null}
          </button>
        );
      })}
    </div>
  );
}

/** Product names of a case, e.g. "iPhone 13 128GB +1 more". */
export function itemsSummary(items: CaseItem[]) {
  if (items.length === 0) return "—";
  const first = [items[0].productName, items[0].variantName].filter(Boolean).join(" · ");
  return items.length > 1 ? `${first} +${items.length - 1} more` : first;
}
