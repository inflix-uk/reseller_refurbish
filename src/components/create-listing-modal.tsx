"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, CircleCheck, Info, Minus, Plus, TriangleAlert, X } from "lucide-react";
import { payout } from "@/lib/listings-data";

export const CONDITIONS = ["New", "Open box", "Grade A", "Grade B", "Grade C"] as const;
export type Condition = (typeof CONDITIONS)[number];
export type VatScheme = "standard" | "margin";

export type NewListing = {
  grade: Condition;
  vat: VatScheme;
  price: number;
  stock: number;
  sku: string;
};

const DEFAULT_VAT: VatScheme = "margin"; // from Settings → Listings → VAT scheme
const gbp = (n: number) => `£${n.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export function CreateListingModal({
  product,
  onClose,
  onCreate,
}: {
  product: { title: string; sku: string; bestPrice: number };
  onClose: () => void;
  onCreate: (l: NewListing) => void;
}) {
  const [grade, setGrade] = useState<Condition>("New");
  const [vat, setVat] = useState<VatScheme>(DEFAULT_VAT);
  const [priceText, setPriceText] = useState("");
  const [stock, setStock] = useState(1);
  const [sku, setSku] = useState("");
  const [touched, setTouched] = useState(false);
  const priceRef = useRef<HTMLInputElement>(null);

  const price = Number.parseFloat(priceText);
  const priceOk = Number.isFinite(price) && price > 0;
  const ready = priceOk && stock >= 1;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!ready) {
      priceRef.current?.focus();
      return;
    }
    onCreate({ grade, vat, price: Math.round(price * 100) / 100, stock, sku: sku.trim() || product.sku });
  };

  const label = "text-sm font-semibold text-foreground";
  const field =
    "w-full rounded-lg border border-border bg-ink px-3 py-2.5 text-sm text-foreground outline-none transition-colors placeholder:text-muted focus:border-mint/60";

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="cl-title">
      <button type="button" aria-label="Close" onClick={onClose} className="drawer-scrim absolute inset-0 bg-black/65 backdrop-blur-sm" />

      <form
        onSubmit={submit}
        className="menu-pop relative flex max-h-[92vh] w-full max-w-[460px] flex-col overflow-hidden rounded-2xl border border-border bg-ink-raised shadow-[0_30px_80px_-20px_rgba(0,0,0,0.7)]"
      >
        {/* Header */}
        <div className="flex items-start gap-3 border-b border-border px-6 py-5">
          <div className="min-w-0 flex-1">
            <h2 id="cl-title" className="text-lg font-semibold text-foreground">Create listing</h2>
            <p className="mt-1 truncate text-sm font-medium text-foreground/90">{product.title}</p>
            <p className="font-mono text-xs text-mint">{product.sku}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-muted transition-colors hover:bg-ink-hover hover:text-foreground">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          <div className="space-y-2">
            <label htmlFor="cl-grade" className={label}>Condition</label>
            <div className="relative">
              <select id="cl-grade" value={grade} onChange={(e) => setGrade(e.target.value as Condition)} className={`${field} appearance-none pr-9`}>
                {CONDITIONS.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            </div>
          </div>

          <fieldset className="space-y-2">
            <legend className={`${label} mb-2`}>VAT scheme</legend>
            {(
              [
                { key: "standard", text: "Standard rate (20% VAT)", hint: "VAT is charged on the full sale price." },
                { key: "margin", text: "Margin scheme", hint: "VAT is charged only on your profit margin. For second-hand goods." },
              ] as const
            ).map((o) => {
              const on = vat === o.key;
              return (
                <label
                  key={o.key}
                  className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 transition-colors ${
                    on ? "border-mint/40 bg-mint-soft" : "border-border hover:bg-ink-hover"
                  }`}
                >
                  <input type="radio" name="vat" value={o.key} checked={on} onChange={() => setVat(o.key)} className="sr-only" />
                  <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 ${on ? "border-mint" : "border-muted"}`}>
                    {on && <span className="h-1.5 w-1.5 rounded-full bg-mint" />}
                  </span>
                  <span className="text-sm text-foreground">{o.text}</span>
                  {o.key === DEFAULT_VAT && (
                    <span className="rounded-full bg-ink-hover px-2 py-0.5 text-[11px] font-medium text-muted">Your default</span>
                  )}
                  <span title={o.hint} className="ml-auto text-muted">
                    <Info className="h-3.5 w-3.5" />
                  </span>
                </label>
              );
            })}
            <p className="flex items-start gap-2 rounded-lg border border-brass/30 bg-brass-soft px-3 py-2.5 text-xs text-brass">
              <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              The VAT scheme cannot be changed after this listing is created.
            </p>
          </fieldset>

          <div className="space-y-2">
            <label htmlFor="cl-price" className={label}>Price inc VAT (£)</label>
            <div
              className={`flex items-center gap-1.5 rounded-lg border bg-ink px-3 transition-colors focus-within:border-mint/60 ${
                touched && !priceOk ? "border-danger/60" : "border-border"
              }`}
            >
              <span className="text-sm text-muted">£</span>
              <input
                id="cl-price"
                ref={priceRef}
                autoFocus
                inputMode="decimal"
                value={priceText}
                onChange={(e) => setPriceText(e.target.value.replace(/[^\d.]/g, ""))}
                placeholder="0.00"
                className="w-full bg-transparent py-2.5 text-sm font-semibold tabular-nums text-foreground outline-none placeholder:font-normal placeholder:text-muted"
              />
              <button
                type="button"
                onClick={() => setPriceText(product.bestPrice.toFixed(2))}
                className="shrink-0 rounded-md bg-ink-hover px-2 py-1 text-[11px] font-medium text-muted transition-colors hover:text-foreground"
                title="Match the best offer"
              >
                Match {gbp(product.bestPrice)}
              </button>
            </div>
            {touched && !priceOk ? (
              <p className="text-xs text-danger">Enter a price above £0.</p>
            ) : priceOk ? (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                {price <= product.bestPrice ? (
                  <span className="inline-flex items-center gap-1 text-mint">
                    <CircleCheck className="h-3.5 w-3.5" /> Could be the featured offer
                  </span>
                ) : (
                  <span className="text-brass">{gbp(price - product.bestPrice)} above the best offer</span>
                )}
                <span className="text-muted">
                  You receive <b className="tabular-nums text-foreground">{gbp(payout(price))}</b> a sale
                </span>
              </div>
            ) : (
              <p className="text-xs text-muted">Best offer right now is {gbp(product.bestPrice)}.</p>
            )}
          </div>

          <div className="space-y-2">
            <label htmlFor="cl-qty" className={label}>Quantity</label>
            <div className="flex items-stretch overflow-hidden rounded-lg border border-border bg-ink focus-within:border-mint/60">
              <button type="button" onClick={() => setStock((s) => Math.max(1, s - 1))} aria-label="Decrease quantity" className="px-3 text-muted transition-colors hover:bg-ink-hover hover:text-foreground">
                <Minus className="h-4 w-4" />
              </button>
              <input
                id="cl-qty"
                inputMode="numeric"
                value={stock}
                onChange={(e) => setStock(Math.max(0, Number(e.target.value.replace(/\D/g, "")) || 0))}
                className="w-full border-x border-border bg-transparent py-2.5 text-center text-sm font-semibold tabular-nums text-foreground outline-none"
              />
              <button type="button" onClick={() => setStock((s) => s + 1)} aria-label="Increase quantity" className="px-3 text-muted transition-colors hover:bg-ink-hover hover:text-foreground">
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="cl-sku" className={label}>
              Your SKU <span className="font-normal text-muted">(optional)</span>
            </label>
            <input id="cl-sku" value={sku} onChange={(e) => setSku(e.target.value)} placeholder="e.g. IPHONE-15-BLK-128" className={`${field} font-mono`} />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-border px-6 py-4">
          <button type="button" onClick={onClose} className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-ink-hover">
            Cancel
          </button>
          <button
            type="submit"
            className={`rounded-lg bg-mint px-4 py-2 text-sm font-semibold text-on-accent transition-opacity hover:opacity-90 ${ready ? "" : "opacity-50"}`}
          >
            Create listing
          </button>
        </div>
      </form>
    </div>,
    document.body,
  );
}
