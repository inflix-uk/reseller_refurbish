"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, Truck } from "lucide-react";
import { api, media } from "@/lib/api";
import { dateTime, gbp } from "@/lib/format";
import { Button, Card, ErrorNote, Field, Loading, Page, Pill, inputCls , Thumb } from "@/components/ui";
import { STATE_TONE, type SellerOrder } from "@/components/seller-orders";

const CARRIERS = ["Royal Mail", "DPD", "DHL", "Evri", "UPS", "Parcelforce", "Other"];

export function SellerOrderDetail({ id }: { id: string }) {
  const [order, setOrder] = useState<SellerOrder | null>(null);
  const [error, setError] = useState("");
  const [carrier, setCarrier] = useState(CARRIERS[0]);
  const [tracking, setTracking] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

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
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setSaving(false);
    }
  }

  const sent = order?.lines.find((l) => l.fulfilment?.status === "dispatched")?.fulfilment;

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
          </header>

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
                      <p className="truncate font-medium text-foreground">{l.productName}</p>
                      <p className="truncate text-xs text-muted">
                        {l.variantName}
                        {l.sku ? ` · SKU ${l.sku}` : ""}
                      </p>
                    </div>
                    <div className="text-right text-sm">
                      <p className="text-foreground">
                        {l.qty} × {gbp(l.unit)}
                      </p>
                      <p className="text-xs text-muted">You get {gbp(l.net)}</p>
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
              </dl>
            </Card>

            <div className="space-y-6">
              <Card className="p-5">
                <h2 className="text-sm font-semibold text-foreground">Ship to</h2>
                <p className="mt-2 text-sm text-foreground">{order.shipTo?.name || "—"}</p>
                <p className="text-sm text-muted">{order.shipTo?.address || "—"}</p>
              </Card>

              <Card className="p-5">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Truck className="h-4 w-4 text-mint" /> Dispatch
                </h2>
                {order.state === "dispatched" && sent ? (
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
                  </dl>
                ) : order.state === "to dispatch" ? (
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
                      Mark as dispatched
                    </Button>
                  </form>
                ) : (
                  <p className="mt-2 text-sm text-muted">
                    {order.state === "awaiting payment"
                      ? "Wait until the customer's payment clears before you send this."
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
