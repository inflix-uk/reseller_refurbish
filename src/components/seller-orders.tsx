"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Search } from "lucide-react";
import { api } from "@/lib/api";
import { gbp, shortDate } from "@/lib/format";
import { Card, Empty, ErrorNote, Loading, Page, PageHeader, Pill, inputCls } from "@/components/ui";

export type OrderLine = {
  index: number;
  productName: string;
  variantName: string;
  sku: string;
  image: string;
  qty: number;
  unit: number;
  gross: number;
  fees: number;
  net: number;
  fulfilment: {
    status: string;
    carrier?: string;
    trackingNumber?: string;
    dispatchedAt?: string;
    deliveredAt?: string;
    deliveredBy?: "customer" | "seller" | "admin";
    cancelledAt?: string;
    cancelledBy?: "seller" | "customer" | "admin";
    reason?: string;
  };
  /** Cancelled before dispatch: earns nothing, the customer is refunded. */
  cancelled?: boolean;
  refund?: { amount: number; status: string; at?: string } | null;
};

export type SellerOrder = {
  id: string;
  orderNumber: string;
  createdAt: string;
  orderStatus: string;
  state: "awaiting payment" | "final check" | "to dispatch" | "dispatched" | "cancelled" | "refunded";
  customer: { name: string };
  lines: OrderLine[];
  totals: { qty: number; gross: number; fees: number; net: number; refunded?: number };
  shipTo?: { name: string; address: string };
  /** Delivery promise and the dispatch deadline it gives. */
  dispatchDays?: number;
  shipBy?: string | null;
  late?: boolean;
  canCancel?: boolean;
};

export const STATE_TONE: Record<SellerOrder["state"], "mint" | "brass" | "danger" | "muted"> = {
  "to dispatch": "brass",
  dispatched: "mint",
  "awaiting payment": "muted",
  "final check": "muted",
  cancelled: "danger",
  refunded: "danger",
};

const TABS = [
  { key: "", label: "All" },
  { key: "to dispatch", label: "To dispatch" },
  { key: "dispatched", label: "Dispatched" },
  { key: "final check", label: "Final check" },
  { key: "cancelled", label: "Cancelled" },
] as const;

export function SellerOrders() {
  // ?state=... from links on the home page (the dashboard renders on the client
  // only, inside SellerSession, so reading the URL here is safe).
  const [state, setState] = useState<string>(() =>
    typeof window === "undefined" ? "" : new URLSearchParams(window.location.search).get("state") || "",
  );
  const [q, setQ] = useState("");
  const [items, setItems] = useState<SellerOrder[] | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    setError("");
    const qs = new URLSearchParams();
    if (state) qs.set("state", state);
    if (q.trim()) qs.set("q", q.trim());
    api<{ items: SellerOrder[] }>(`/seller/orders?${qs}`)
      .then((r) => {
        setError("");
        setItems(r.items);
      })
      .catch((e) => setError(e.message));
  }, [state, q]);

  useEffect(() => {
    const t = setTimeout(load, q ? 250 : 0);
    return () => clearTimeout(t);
  }, [load, q]);

  return (
    <Page>
      <PageHeader title="Orders" sub="Orders for your listings. Dispatch paid orders and add tracking." />

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-1 rounded-lg border border-border p-0.5" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.key}
              role="tab"
              aria-selected={state === t.key}
              type="button"
              onClick={() => setState(t.key)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                state === t.key ? "bg-mint-soft text-mint" : "text-muted hover:text-foreground"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="relative ml-auto w-full max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            aria-label="Search orders"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Order number, customer or product"
            className={`${inputCls} pl-9`}
          />
        </div>
      </div>

      {error ? <ErrorNote message={error} onRetry={load} /> : null}

      <Card className="overflow-hidden">
        {!items && !error ? <Loading /> : null}
        {items && items.length === 0 ? (
          <Empty title={state || q ? "No orders match" : "No orders yet"}>
            {state || q ? "Try another filter." : "When a customer buys one of your listings, it shows here."}
          </Empty>
        ) : null}
        {items && items.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs text-muted">
                  <th className="px-5 py-3 font-medium">Order</th>
                  <th className="px-5 py-3 font-medium">Date</th>
                  <th className="px-5 py-3 font-medium">Items</th>
                  <th className="px-5 py-3 font-medium">Customer</th>
                  <th className="px-5 py-3 text-right font-medium">Sale</th>
                  <th className="px-5 py-3 text-right font-medium">You get</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {items.map((o) => (
                  <tr key={o.id} className="border-b border-border last:border-0 hover:bg-ink-hover">
                    <td className="px-5 py-3">
                      <Link href={`/orders/${o.id}`} className="font-medium text-mint hover:underline">
                        {o.orderNumber}
                      </Link>
                    </td>
                    <td className="px-5 py-3 text-muted">{shortDate(o.createdAt)}</td>
                    <td className="px-5 py-3">
                      <p className="max-w-[260px] truncate text-foreground">{o.lines[0]?.productName}</p>
                      <p className="text-xs text-muted">
                        {o.totals.qty} item{o.totals.qty === 1 ? "" : "s"}
                        {o.lines.length > 1 ? ` · ${o.lines.length} listings` : ""}
                      </p>
                    </td>
                    <td className="px-5 py-3 text-muted">{o.customer.name || "—"}</td>
                    <td className="px-5 py-3 text-right text-foreground">{gbp(o.totals.gross)}</td>
                    <td className="px-5 py-3 text-right font-medium text-foreground">{gbp(o.totals.net)}</td>
                    <td className="px-5 py-3">
                      <Pill tone={o.late ? "danger" : STATE_TONE[o.state]}>{o.late ? "late" : o.state}</Pill>
                      {o.state === "to dispatch" && o.shipBy ? (
                        <span className={`block pt-1 text-xs ${o.late ? "text-danger" : "text-muted"}`}>Send by {shortDate(o.shipBy)}</span>
                      ) : null}
                      {o.lines.some((l) => l.cancelled) && o.state !== "cancelled" ? (
                        <span className="block pt-1 text-xs text-muted">Part cancelled</span>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </Card>
    </Page>
  );
}
