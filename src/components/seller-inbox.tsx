"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { MessageSquarePlus, Search, X } from "lucide-react";
import { api } from "@/lib/api";
import { shortDate } from "@/lib/format";
import { Button, Card, Empty, ErrorNote, Field, Loading, Page, PageHeader, Pill, inputCls } from "@/components/ui";
import { UnreadDot, useNow, type SellerThread } from "@/components/seller-inbox-chat";

type OrderOption = { id: string; orderNumber: string; createdAt: string; customer: { name: string } };

/** The seller's orders, for "which order is this about?" pickers. */
export function useOrderOptions() {
  const [orders, setOrders] = useState<OrderOption[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api<{ items: OrderOption[] }>("/seller/orders")
      .then((r) => setOrders(r.items))
      .catch((e) => setError(e.message));
  }, []);
  return { orders, error };
}

export function OrderSelect({
  id,
  value,
  onChange,
  orders,
  optional,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  orders: OrderOption[] | null;
  optional?: boolean;
}) {
  return (
    <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={inputCls} disabled={!orders}>
      <option value="">{!orders ? "Loading orders…" : optional ? "No order" : "Choose an order"}</option>
      {(orders || []).map((o) => (
        <option key={o.id} value={o.id}>
          {o.orderNumber} · {o.customer.name || "Customer"} · {shortDate(o.createdAt)}
        </option>
      ))}
    </select>
  );
}

function when(iso: string, now: number) {
  const d = new Date(iso);
  if (now && d.toDateString() === new Date(now).toDateString()) {
    return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  }
  return shortDate(iso);
}

function NewMessage({ onClose, initialOrder }: { onClose: () => void; initialOrder: string }) {
  const router = useRouter();
  const { orders, error: ordersError } = useOrderOptions();
  const [orderId, setOrderId] = useState(initialOrder);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!orderId) return setError("Choose the order this is about.");
    if (!body.trim()) return setError("Write your message.");
    setBusy(true);
    try {
      const r = await api<{ thread: SellerThread }>("/seller/inbox", {
        method: "POST",
        body: { orderId, subject: subject.trim(), body: body.trim() },
      });
      router.push(`/inbox/${r.thread.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send.");
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-labelledby="new-msg-title">
      <Card className="w-full max-w-lg p-6">
        <div className="flex items-center justify-between">
          <h2 id="new-msg-title" className="text-lg font-semibold text-foreground">
            Message a customer
          </h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-muted hover:bg-ink-hover hover:text-foreground">
            <X className="h-4 w-4" />
          </button>
        </div>
        <form onSubmit={submit} className="mt-4 space-y-3" noValidate>
          <Field label="Order" htmlFor="order">
            <OrderSelect id="order" value={orderId} onChange={setOrderId} orders={orders} />
          </Field>
          {ordersError ? <p className="text-sm text-danger">{ordersError}</p> : null}
          <Field label="Subject (optional)" htmlFor="subject">
            <input id="subject" value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={160} className={inputCls} placeholder="e.g. Your delivery" />
          </Field>
          <Field label="Message" htmlFor="body">
            <textarea id="body" rows={5} value={body} onChange={(e) => setBody(e.target.value)} maxLength={4000} className={inputCls} />
          </Field>
          {error ? <p className="text-sm text-danger">{error}</p> : null}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" busy={busy}>
              Send
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

type Counts = { all: number; open: number; closed: number; unread: number };

export function SellerInbox() {
  const now = useNow();
  const [tab, setTab] = useState<"open" | "closed">("open");
  const [q, setQ] = useState("");
  const [items, setItems] = useState<SellerThread[] | null>(null);
  const [counts, setCounts] = useState<Counts | null>(null);
  const [error, setError] = useState("");
  // /inbox?order=<id> opens "Message a customer" for that order.
  const initialOrder = useSearchParams().get("order") || "";
  const [composing, setComposing] = useState(Boolean(initialOrder));

  const load = useCallback(() => {
    const qs = new URLSearchParams({ status: tab });
    if (q.trim()) qs.set("q", q.trim());
    api<{ items: SellerThread[]; counts: Counts }>(`/seller/inbox?${qs}`)
      .then((r) => {
        setError("");
        setItems(r.items);
        setCounts(r.counts);
      })
      .catch((e) => setError(e.message));
  }, [tab, q]);

  useEffect(() => {
    const t = setTimeout(load, q ? 250 : 0);
    return () => clearTimeout(t);
  }, [load, q]);

  return (
    <Page>
      <PageHeader
        title="Inbox"
        sub="Messages between you and your customers about their orders."
        actions={
          <>
            {counts && counts.unread > 0 ? <Pill tone="mint">{counts.unread} unread</Pill> : null}
            <Button onClick={() => setComposing(true)}>
              <MessageSquarePlus className="h-4 w-4" />
              Message a customer
            </Button>
          </>
        }
      />

      <label className="flex w-full items-center gap-2 rounded-lg border border-border bg-ink px-3 py-2 text-sm text-muted focus-within:border-mint/50 md:w-[440px]">
        <Search className="h-4 w-4 shrink-0" />
        <input
          aria-label="Search messages"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Customer, order number or message"
          className="w-full bg-transparent text-foreground outline-none placeholder:text-muted"
        />
        {q ? (
          <button type="button" onClick={() => setQ("")} aria-label="Clear search" className="hover:text-foreground">
            <X className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </label>

      <div className="grid grid-cols-2 rounded-xl border border-border bg-ink-raised p-1" role="tablist">
        {(
          [
            ["open", "Open", counts?.open ?? 0],
            ["closed", "Closed", counts?.closed ?? 0],
          ] as const
        ).map(([k, label, n]) => {
          const on = tab === k;
          return (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setTab(k)}
              className={`inline-flex items-center justify-center gap-2 rounded-lg py-2 text-sm transition-colors ${
                on ? "bg-ink-hover font-medium text-foreground shadow-sm" : "text-muted hover:text-foreground"
              }`}
            >
              {label}
              <span className={`rounded-full px-1.5 text-[11px] tabular-nums ${on ? "bg-mint text-on-accent" : "bg-ink-hover text-muted"}`}>{n}</span>
            </button>
          );
        })}
      </div>

      {error ? <ErrorNote message={error} onRetry={load} /> : null}

      <Card className="overflow-hidden">
        {!items && !error ? <Loading /> : null}
        {items && items.length === 0 ? (
          <Empty title={q ? "No messages match" : tab === "open" ? "No open conversations" : "Nothing closed yet"}>
            {q ? "Try another search." : tab === "open" ? "When a customer messages you about an order, it shows here." : "Closed conversations are kept here."}
          </Empty>
        ) : null}
        {items && items.length > 0 ? (
          <ul className="divide-y divide-border">
            {items.map((t) => (
              <li key={t.id}>
                <Link href={`/inbox/${t.id}`} className="flex items-start gap-4 px-5 py-4 transition-colors hover:bg-ink-hover/50">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink-hover text-xs font-bold text-foreground">
                    {(t.customer.name || "C")
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((w) => w[0]?.toUpperCase())
                      .join("")}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <UnreadDot on={t.unread} />
                      <p className={`truncate text-sm text-foreground ${t.unread ? "font-semibold" : "font-medium"}`}>{t.customer.name || "Customer"}</p>
                      {t.orderNumber ? <span className="shrink-0 font-mono text-[11px] text-muted">{t.orderNumber}</span> : null}
                      <span className="ml-auto shrink-0 text-xs text-muted tabular-nums">{when(t.lastMessageAt, now)}</span>
                    </div>
                    <p className="truncate text-sm text-foreground">{t.subject}</p>
                    {t.lastMessage ? (
                      <p className="truncate text-sm text-muted">
                        {t.lastMessage.from === "seller" ? "You: " : ""}
                        {t.lastMessage.body}
                      </p>
                    ) : null}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </Card>

      {composing ? <NewMessage onClose={() => setComposing(false)} initialOrder={initialOrder} /> : null}
    </Page>
  );
}
