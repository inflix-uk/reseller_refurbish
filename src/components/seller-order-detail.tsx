"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, Ban, MessageSquare, Truck } from "lucide-react";
import { api, media } from "@/lib/api";
import { dateTime, gbp, shortDate } from "@/lib/format";
import { Button, Card, ErrorNote, Field, Loading, Page, Pill, inputCls , Thumb } from "@/components/ui";
import { STATE_TONE, type SellerOrder } from "@/components/seller-orders";

const CARRIERS = ["Royal Mail", "DPD", "DHL", "Evri", "UPS", "Parcelforce", "Other"];

const CANCEL_REASONS = [
  { value: "out_of_stock", label: "Out of stock" },
  { value: "damaged", label: "Item damaged or faulty" },
  { value: "pricing_error", label: "Pricing error" },
  { value: "cannot_ship", label: "Cannot ship to this address" },
  { value: "other", label: "Other" },
];

const CANCELLED_BY = { seller: "you", customer: "the customer", admin: "Refurb Market" } as const;

export function SellerOrderDetail({ id }: { id: string }) {
  const [order, setOrder] = useState<SellerOrder | null>(null);
  const [error, setError] = useState("");
  const [carrier, setCarrier] = useState(CARRIERS[0]);
  const [tracking, setTracking] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [editTracking, setEditTracking] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [delivering, setDelivering] = useState(false);

  const load = useCallback(() => {
    api<{ order: SellerOrder }>(`/seller/orders/${encodeURIComponent(id)}`)
      .then((r) => {
        setError("");
        setOrder(r.order);
      })
      .catch((e) => setError(e.message));
  }, [id]);

  useEffect(load, [load]);

  async function dispatch(e: FormEvent) {
    e.preventDefault();
    setFormError("");
    if (!tracking.trim()) return setFormError("Enter the tracking number.");
    setSaving(true);
    try {
      const r = await api<{ order: SellerOrder }>(`/seller/orders/${encodeURIComponent(id)}/dispatch`, {
        method: "POST",
        body: { carrier, trackingNumber: tracking.trim() },
      });
      setOrder((prev) => (prev ? { ...r.order, shipTo: prev.shipTo } : r.order));
      setEditTracking(false);
      setTracking("");
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setSaving(false);
    }
  }

  async function markDelivered() {
    setFormError("");
    setDelivering(true);
    try {
      await api(`/seller/orders/${encodeURIComponent(id)}/delivered`, { method: "POST", body: {} });
      setNotice("Marked as delivered. The customer can now rate you.");
      load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setDelivering(false);
    }
  }

  const sent = order?.lines.find((l) => l.fulfilment?.status === "dispatched")?.fulfilment;
  const awaitingDelivery = order ? order.lines.some((l) => !l.cancelled && l.fulfilment?.status === "dispatched" && !l.fulfilment.deliveredAt) : false;
  const open = order ? order.lines.filter((l) => !l.cancelled && l.fulfilment?.status !== "dispatched") : [];

  return (
    <Page>
      <Link href="/orders" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Orders
      </Link>

      {error ? <ErrorNote message={error} onRetry={load} /> : null}
      {!order && !error ? <Loading /> : null}

      {order ? (
        <>
          <header className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-semibold tracking-tight text-foreground">Order {order.orderNumber}</h1>
            <Pill tone={STATE_TONE[order.state]}>{order.state}</Pill>
            <span className="text-sm text-muted">Placed {dateTime(order.createdAt)}</span>
            {order.shipBy && (order.state === "to dispatch" || order.state === "final check") ? (
              <span className={`text-sm ${order.late ? "font-medium text-danger" : "text-muted"}`}>
                {order.late ? "Late: should have been sent by" : "Send by"} {shortDate(order.shipBy)}
              </span>
            ) : null}
          </header>

          {notice ? (
            <p role="status" className="rounded-lg bg-mint-soft px-4 py-2.5 text-sm text-mint">
              {notice}
            </p>
          ) : null}

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
            <Card className="overflow-hidden">
              <h2 className="border-b border-border px-5 py-3 text-sm font-semibold text-foreground">Your items</h2>
              <ul>
                {order.lines.map((l) => (
                  <li key={l.index} className="flex items-center gap-4 border-b border-border px-5 py-4 last:border-0">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-ink-hover">
                      <Thumb src={media(l.image)} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className={`truncate font-medium ${l.cancelled ? "text-muted line-through" : "text-foreground"}`}>{l.productName}</p>
                      <p className="truncate text-xs text-muted">
                        {l.variantName}
                        {l.sku ? ` · SKU ${l.sku}` : ""}
                      </p>
                      {l.cancelled ? (
                        <p className="mt-1 text-xs text-danger">
                          Cancelled by {CANCELLED_BY[l.fulfilment.cancelledBy || "seller"] || "Refurb Market"}
                          {l.fulfilment.cancelledAt ? ` on ${shortDate(l.fulfilment.cancelledAt)}` : ""}
                          {l.fulfilment.reason ? ` · ${l.fulfilment.reason}` : ""}
                          {l.refund ? ` · ${gbp(l.refund.amount)} refund ${l.refund.status === "refunded" ? "sent" : "being processed"}` : ""}
                        </p>
                      ) : l.fulfilment?.status === "dispatched" ? (
                        <p className="mt-1 text-xs text-mint">
                          Dispatched {dateTime(l.fulfilment.dispatchedAt)}
                          {l.fulfilment.deliveredAt
                            ? ` · Delivered ${shortDate(l.fulfilment.deliveredAt)}${l.fulfilment.deliveredBy === "customer" ? " (confirmed by the customer)" : ""}`
                            : ""}
                        </p>
                      ) : null}
                    </div>
                    <div className="text-right text-sm">
                      <p className={l.cancelled ? "text-muted" : "text-foreground"}>
                        {l.qty} × {gbp(l.unit)}
                      </p>
                      <p className="text-xs text-muted">{l.cancelled ? "You get £0.00" : `You get ${gbp(l.net)}`}</p>
                    </div>
                  </li>
                ))}
              </ul>
              <dl className="space-y-1.5 border-t border-border px-5 py-4 text-sm">
                <div className="flex justify-between text-muted">
                  <dt>Sale</dt>
                  <dd>{gbp(order.totals.gross)}</dd>
                </div>
                <div className="flex justify-between text-muted">
                  <dt>Marketplace fees</dt>
                  <dd>−{gbp(order.totals.fees)}</dd>
                </div>
                <div className="flex justify-between font-semibold text-foreground">
                  <dt>You get</dt>
                  <dd>{gbp(order.totals.net)}</dd>
                </div>
                {order.totals.refunded ? (
                  <p className="pt-1 text-xs text-muted">Cancelled items ({gbp(order.totals.refunded)}) are refunded to the customer and not included.</p>
                ) : null}
              </dl>
              {order.canCancel && open.length > 0 ? (
                <div className="border-t border-border px-5 py-4">
                  {cancelOpen ? (
                    <CancelForm
                      orderId={id}
                      lines={open}
                      onClose={() => setCancelOpen(false)}
                      onDone={(message) => {
                        setCancelOpen(false);
                        setNotice(message);
                        load();
                      }}
                    />
                  ) : (
                    <button type="button" onClick={() => setCancelOpen(true)} className="inline-flex items-center gap-1.5 text-sm font-medium text-danger hover:underline">
                      <Ban className="h-4 w-4" /> Can&apos;t send it? Cancel items
                    </button>
                  )}
                </div>
              ) : null}
            </Card>

            <div className="space-y-6">
              <Card className="p-5">
                <h2 className="text-sm font-semibold text-foreground">Ship to</h2>
                <p className="mt-2 text-sm text-foreground">{order.shipTo?.name || "—"}</p>
                <p className="text-sm text-muted">{order.shipTo?.address || "—"}</p>
                <Link
                  href={`/inbox?order=${encodeURIComponent(id)}`}
                  className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-mint hover:underline"
                >
                  <MessageSquare className="h-4 w-4" /> Message customer
                </Link>
              </Card>

              <Card className="p-5">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Truck className="h-4 w-4 text-mint" /> Dispatch
                </h2>
                {order.state === "dispatched" && sent && !editTracking ? (
                  <>
                  <dl className="mt-3 space-y-1 text-sm">
                    <div className="flex justify-between">
                      <dt className="text-muted">Carrier</dt>
                      <dd className="text-foreground">{sent.carrier}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-muted">Tracking</dt>
                      <dd className="font-mono text-foreground">{sent.trackingNumber}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-muted">Sent</dt>
                      <dd className="text-foreground">{dateTime(sent.dispatchedAt)}</dd>
                    </div>
                    {sent.deliveredAt ? (
                      <div className="flex justify-between">
                        <dt className="text-muted">Delivered</dt>
                        <dd className="text-foreground">{shortDate(sent.deliveredAt)}</dd>
                      </div>
                    ) : null}
                  </dl>
                  {awaitingDelivery ? (
                    <Button type="button" onClick={markDelivered} disabled={delivering} className="mt-3 w-full">
                      {delivering ? "Saving…" : "Mark as delivered"}
                    </Button>
                  ) : null}
                  {formError ? <p className="mt-2 text-sm text-danger">{formError}</p> : null}
                  <button
                    type="button"
                    onClick={() => {
                      setCarrier(CARRIERS.includes(sent.carrier || "") ? sent.carrier || CARRIERS[0] : "Other");
                      setTracking(sent.trackingNumber || "");
                      setEditTracking(true);
                    }}
                    className="mt-3 text-sm font-medium text-mint hover:underline"
                  >
                    Change tracking
                  </button>
                  </>
                ) : order.state === "to dispatch" || (order.state === "dispatched" && editTracking) ? (
                  <form onSubmit={dispatch} className="mt-3 space-y-3" noValidate>
                    <Field label="Carrier" htmlFor="carrier">
                      <select id="carrier" value={carrier} onChange={(e) => setCarrier(e.target.value)} className={inputCls}>
                        {CARRIERS.map((c) => (
                          <option key={c}>{c}</option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Tracking number" htmlFor="tracking">
                      <input id="tracking" value={tracking} onChange={(e) => setTracking(e.target.value)} className={inputCls} placeholder="e.g. AB123456789GB" />
                    </Field>
                    {formError ? <p className="text-sm text-danger">{formError}</p> : null}
                    <Button type="submit" busy={saving} className="w-full">
                      {editTracking ? "Save tracking" : "Mark as dispatched"}
                    </Button>
                    {editTracking ? (
                      <Button type="button" variant="ghost" className="w-full" onClick={() => setEditTracking(false)}>
                        Keep the old tracking
                      </Button>
                    ) : null}
                  </form>
                ) : (
                  <p className="mt-2 text-sm text-muted">
                    {order.state === "final check"
                      ? "Paid. Refurb Market is doing its final check on this order. You can dispatch it once it's approved, usually within a few hours."
                      : order.state === "awaiting payment"
                        ? "Wait until the customer's payment clears before you send this."
                        : order.state === "cancelled"
                          ? "This order was cancelled. Don't send it."
                          : "This order doesn't need dispatching."}
                  </p>
                )}
              </Card>
            </div>
          </div>
        </>
      ) : null}
    </Page>
  );
}

function CancelForm({
  orderId,
  lines,
  onClose,
  onDone,
}: {
  orderId: string;
  lines: SellerOrder["lines"];
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const [picked, setPicked] = useState<Set<number>>(() => new Set(lines.map((l) => l.index)));
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const refund = lines.filter((l) => picked.has(l.index)).reduce((t, l) => t + l.gross, 0);

  function toggle(i: number) {
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
    setConfirm(false);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (picked.size === 0) return setError("Pick at least one item.");
    if (!reason) return setError("Choose why you are cancelling.");
    if (reason === "other" && !note.trim()) return setError("Tell the customer why you are cancelling.");
    if (!confirm) return setConfirm(true);
    setBusy(true);
    try {
      const r = await api<{ cancelled: number; refundAmount: number }>(`/seller/orders/${encodeURIComponent(orderId)}/cancel`, {
        method: "POST",
        body: { lineIndexes: [...picked], reason, note: note.trim() },
      });
      onDone(
        `${r.cancelled} item${r.cancelled === 1 ? "" : "s"} cancelled. The customer gets ${gbp(r.refundAmount)} back and an email, and the stock is back on your listing.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not cancel.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3" noValidate>
      <div>
        <h3 className="text-sm font-semibold text-foreground">Cancel items you can&apos;t send</h3>
        <p className="mt-1 text-xs text-muted">The customer is refunded in full for these items. Cancellations count against your performance.</p>
      </div>
      {lines.length > 1 ? (
        <ul className="space-y-1.5">
          {lines.map((l) => (
            <li key={l.index}>
              <label className="flex items-center gap-2 text-sm text-foreground">
                <input type="checkbox" checked={picked.has(l.index)} onChange={() => toggle(l.index)} className="h-4 w-4 accent-[var(--mint)]" />
                {l.qty} × {l.productName} · {l.variantName}
              </label>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Reason" htmlFor="cancel-reason">
          <select
            id="cancel-reason"
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              setConfirm(false);
            }}
            className={inputCls}
          >
            <option value="">Choose a reason</option>
            {CANCEL_REASONS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label={reason === "other" ? "Note to the customer" : "Note to the customer (optional)"} htmlFor="cancel-note">
          <input id="cancel-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={400} className={inputCls} />
        </Field>
      </div>
      {error ? <p className="text-sm text-danger">{error}</p> : null}
      {confirm ? (
        <p className="rounded-lg border border-danger/40 bg-danger-soft px-3 py-2 text-sm text-danger">
          Cancel {picked.size} item{picked.size === 1 ? "" : "s"} and refund {gbp(refund)} to the customer? This can&apos;t be undone.
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="danger" busy={busy}>
          {confirm ? "Yes, cancel and refund" : "Cancel items"}
        </Button>
        <Button type="button" variant="ghost" onClick={onClose}>
          Keep the order
        </Button>
      </div>
    </form>
  );
}
