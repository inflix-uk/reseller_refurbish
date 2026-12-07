"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowLeft,
  Ban,
  ExternalLink,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { OrderDetail, OrderStatus } from "@/lib/mock-data";

function statusStyles(status: OrderStatus) {
  switch (status) {
    case "Processing":
    case "Awaiting dispatch":
      return "bg-brass-soft text-brass";
    case "Shipped":
    case "Delivered":
      return "bg-mint-soft text-mint";
    case "Cancelled":
    case "Refunded":
      return "bg-danger-soft text-danger";
    default:
      return "bg-ink-hover text-muted";
  }
}

function productInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export function OrderDetailView({ order }: { order: OrderDetail }) {
  const [imei, setImei] = useState(order.imei);
  const [note, setNote] = useState(order.sellerNote);
  const [imeiSaved, setImeiSaved] = useState(Boolean(order.imei));
  const [noteSaved, setNoteSaved] = useState(false);

  return (
    <div className="animate-fade-up w-full space-y-5 px-6 py-8 lg:px-10">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-3">
          <Link
            href="/orders"
            className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to orders
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-semibold tracking-tight text-foreground">
              Order {order.id}
            </h1>
            <span
              className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${statusStyles(order.status)}`}
            >
              {order.status}
            </span>
          </div>
        </div>

        <button
          type="button"
          className="inline-flex items-center gap-2 rounded-lg border border-danger/40 bg-danger-soft px-3.5 py-2 text-sm font-medium text-danger transition-colors hover:bg-danger/20"
        >
          <Ban className="h-4 w-4" />
          Issue refund
        </button>
      </div>

      <section className="rounded-xl border border-border bg-ink-raised p-4 sm:p-5">
        <div className="mb-3 flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-mint" />
          <h2 className="text-base font-semibold text-foreground">
            Questions with AI
          </h2>
        </div>
        <button
          type="button"
          className="w-full rounded-lg border border-dashed border-border bg-ink px-4 py-3 text-left text-sm text-muted transition-colors hover:border-mint/40 hover:text-foreground"
        >
          Ask AI about this order…
        </button>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-xl border border-border bg-ink-raised p-4 sm:p-5">
          <p className="text-sm text-muted">Purchase date</p>
          <p className="mt-2 text-base font-medium text-foreground">
            {order.purchaseDate}
          </p>
        </section>
        <section className="rounded-xl border border-border bg-ink-raised p-4 sm:p-5">
          <p className="text-sm text-muted">Ship by</p>
          <p className="mt-2 text-base font-medium text-foreground">
            {order.shipBy}
          </p>
        </section>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-xl border border-border bg-ink-raised p-4 sm:p-5">
          <h2 className="mb-3 text-base font-semibold text-foreground">
            Billing address
          </h2>
          <p className="font-medium text-foreground">{order.billingName}</p>
          <div className="mt-2 space-y-1 text-sm text-muted">
            {order.billingLines.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        </section>
        <section className="rounded-xl border border-border bg-ink-raised p-4 sm:p-5">
          <h2 className="mb-3 text-base font-semibold text-foreground">
            Shipping address
          </h2>
          <p className="font-medium text-foreground">{order.shippingName}</p>
          <div className="mt-2 space-y-1 text-sm text-muted">
            {order.shippingLines.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        </section>
      </div>

      <section className="overflow-hidden rounded-xl border border-border bg-ink-raised">
        <div className="border-b border-border px-4 py-3 sm:px-5">
          <h2 className="text-base font-semibold text-foreground">
            Order contents
          </h2>
          <p className="mt-0.5 text-sm text-muted">
            {order.products} product{order.products === 1 ? "" : "s"} ·{" "}
            {order.items} unit{order.items === 1 ? "" : "s"}
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="border-b border-border bg-ink/50 text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">Product</th>
                <th className="px-4 py-3 font-medium">Item ID</th>
                <th className="px-4 py-3 font-medium">SKU</th>
                <th className="px-4 py-3 font-medium">EAN</th>
                <th className="px-4 py-3 font-medium">Condition</th>
                <th className="px-4 py-3 font-medium text-right">Qty</th>
                <th className="px-4 py-3 font-medium text-right">Unit price</th>
                <th className="px-4 py-3 font-medium text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {order.lineItems.map((item) => (
                <tr key={item.itemId} className="border-b border-border">
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border bg-ink text-[11px] font-semibold text-muted">
                        {productInitials(item.name)}
                      </div>
                      <p className="max-w-[240px] font-medium text-foreground">
                        {item.name}
                      </p>
                    </div>
                  </td>
                  <td className="px-4 py-4 text-muted">{item.itemId}</td>
                  <td className="px-4 py-4 text-muted">{item.sku}</td>
                  <td className="px-4 py-4 text-muted">{item.ean}</td>
                  <td className="px-4 py-4 text-muted">{item.condition}</td>
                  <td className="px-4 py-4 text-right tabular-nums text-foreground">
                    {item.qty}
                  </td>
                  <td className="px-4 py-4 text-right tabular-nums text-foreground">
                    {item.unitPrice}
                  </td>
                  <td className="px-4 py-4 text-right font-medium tabular-nums text-foreground">
                    {item.lineTotal}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex justify-end border-t border-border px-4 py-4 sm:px-5">
          <div className="w-full max-w-xs space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted">Subtotal (ex VAT)</span>
              <span className="tabular-nums text-foreground">
                {order.subtotalExVat}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted">VAT</span>
              <span className="tabular-nums text-foreground">{order.vat}</span>
            </div>
            <div className="flex items-center justify-between border-t border-border pt-2">
              <span className="font-semibold text-foreground">Total</span>
              <span className="text-lg font-semibold tabular-nums text-foreground">
                {order.total}
              </span>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-border bg-ink-raised p-4 sm:p-5">
          <h2 className="mb-1 text-base font-semibold text-foreground">
            IMEI / serial
          </h2>
          <p className="mb-4 text-sm text-muted">{order.product}</p>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <input
                value={imei}
                onChange={(e) => {
                  setImei(e.target.value);
                  setImeiSaved(false);
                }}
                placeholder="IMEI or serial"
                className="w-full rounded-lg border border-border bg-ink px-3 py-2 text-sm text-foreground placeholder:text-muted"
              />
              {imeiSaved ? (
                <span className="shrink-0 rounded-full bg-mint-soft px-2.5 py-1 text-xs font-medium text-mint">
                  Saved
                </span>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => setImeiSaved(true)}
              className="text-sm text-mint hover:text-foreground"
            >
              Save serial
            </button>
          </div>
          <button
            type="button"
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-border px-3 py-2.5 text-sm text-muted transition-colors hover:border-mint/40 hover:text-foreground"
          >
            <Plus className="h-4 w-4" />
            Add IMEI / serial
          </button>
        </section>

        <section className="rounded-xl border border-border bg-ink-raised p-4 sm:p-5">
          <h2 className="mb-3 text-base font-semibold text-foreground">
            Seller notes
          </h2>
          <textarea
            value={note}
            onChange={(e) => {
              setNote(e.target.value);
              setNoteSaved(false);
            }}
            rows={5}
            placeholder="Battery health, accessories included, packaging notes…"
            className="w-full resize-none rounded-lg border border-border bg-ink px-3 py-2 text-sm text-foreground placeholder:text-muted"
          />
          <div className="mt-3 flex items-center justify-between gap-3">
            <span className="text-xs text-muted">
              {noteSaved ? "Note saved" : "Not saved yet"}
            </span>
            <button
              type="button"
              onClick={() => setNoteSaved(true)}
              className="rounded-lg bg-mint px-3.5 py-2 text-sm font-semibold text-on-accent transition-opacity hover:opacity-90"
            >
              Save note
            </button>
          </div>
        </section>
      </div>

      <section className="rounded-xl border border-border bg-ink-raised p-4 sm:p-5">
        <h2 className="mb-4 text-base font-semibold text-foreground">
          Shipments
        </h2>

        {order.trackingNumber ? (
          <div className="rounded-xl border border-border bg-ink p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-medium text-foreground">Package 1</p>
                <span className="rounded-full bg-mint-soft px-2.5 py-1 text-xs font-medium text-mint">
                  {order.shipmentStatus}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-mint px-3 py-1.5 text-sm font-semibold text-on-accent transition-opacity hover:opacity-90"
                >
                  Track
                  <ExternalLink className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  className="rounded-lg p-1.5 text-muted transition-colors hover:bg-ink-hover hover:text-danger"
                  aria-label="Delete shipment"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            <p className="mt-2 text-sm text-muted">
              {order.shippingCarrier}
              {order.shipmentCreatedAt ? ` · ${order.shipmentCreatedAt}` : ""}
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
              <span className="text-muted">Tracking</span>
              <span className="font-medium text-foreground">
                {order.trackingNumber}
              </span>
            </div>

            <div className="mt-4 border-t border-border pt-3">
              <p className="mb-2 text-xs font-medium tracking-wide text-muted uppercase">
                Package contents
              </p>
              <ul className="space-y-1 text-sm text-foreground">
                {order.lineItems.map((item) => (
                  <li key={item.itemId}>
                    {item.qty}x {item.name}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-ink px-4 py-8 text-center text-sm text-muted">
            No shipment created yet.
          </div>
        )}
      </section>

      <section className="rounded-xl border border-border bg-ink-raised p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-foreground">
            Transactions
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-mint-soft px-2.5 py-1 text-xs font-medium text-mint">
              {order.released} released
            </span>
            <span className="rounded-full bg-brass-soft px-2.5 py-1 text-xs font-medium text-brass">
              {order.pending} pending
            </span>
          </div>
        </div>

        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-ink">
          {order.transactions.map((txn) => (
            <li
              key={`${txn.type}-${txn.label}`}
              className="flex items-center justify-between gap-3 px-4 py-3"
            >
              <div className="min-w-0">
                <p className="truncate text-sm text-foreground">{txn.label}</p>
                <span
                  className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${
                    txn.type === "SALE"
                      ? "bg-mint-soft text-mint"
                      : txn.type === "REFUND"
                        ? "bg-danger-soft text-danger"
                        : "bg-ink-hover text-muted"
                  }`}
                >
                  {txn.type}
                </span>
              </div>
              <p
                className={`shrink-0 text-sm font-medium tabular-nums ${
                  txn.positive ? "text-mint" : "text-foreground"
                }`}
              >
                {txn.amount}
              </p>
            </li>
          ))}
          <li className="flex items-center justify-between gap-3 px-4 py-3">
            <span className="text-sm font-semibold text-foreground">
              Net total
            </span>
            <span className="text-base font-semibold tabular-nums text-foreground">
              {order.netTotal}
            </span>
          </li>
        </ul>
      </section>
    </div>
  );
}
