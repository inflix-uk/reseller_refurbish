"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { api, media } from "@/lib/api";
import { gbp, netOf } from "@/lib/format";
import { Button, Card, Empty, ErrorNote, Field, Loading, Page, PageHeader, Pill, inputCls , Thumb } from "@/components/ui";

export type Offer = {
  _id: string;
  productName: string;
  variantName: string;
  image: string;
  sku: string;
  price: number;
  stock: number;
  cost: number;
  active: boolean;
  status: "featured" | "outbid" | "oos" | "paused";
  winningPrice: number | null;
  competitors: number;
};

type Fees = { commissionRate: number; fixedFee: number };

const STATUS: Record<Offer["status"], { label: string; tone: "mint" | "brass" | "danger" | "muted"; help: string }> = {
  featured: { label: "Live", tone: "mint", help: "Your offer is the one customers buy." },
  outbid: { label: "Outbid", tone: "brass", help: "Another seller is cheaper, so their offer is shown." },
  oos: { label: "Out of stock", tone: "danger", help: "Add stock to sell again." },
  paused: { label: "Paused", tone: "muted", help: "Hidden from customers until you turn it on." },
};

const FILTERS = ["all", "featured", "outbid", "oos", "paused"] as const;

export function SellerListings() {
  const [items, setItems] = useState<Offer[] | null>(null);
  const [fees, setFees] = useState<Fees>({ commissionRate: 0.08, fixedFee: 3.8 });
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<Offer | null>(null);

  const load = useCallback(() => {
    api<{ items: Offer[]; fees: Fees }>("/seller/offers")
      .then((r) => {
        setError("");
        setItems(r.items);
        setFees(r.fees);
      })
      .catch((e) => setError(e.message));
  }, []);

  useEffect(load, [load]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: items?.length || 0, featured: 0, outbid: 0, oos: 0, paused: 0 };
    for (const o of items || []) c[o.status] += 1;
    return c;
  }, [items]);

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (items || []).filter(
      (o) =>
        (filter === "all" || o.status === filter) &&
        (!needle || `${o.productName} ${o.variantName} ${o.sku}`.toLowerCase().includes(needle)),
    );
  }, [items, filter, q]);

  function replace(updated: Offer) {
    setItems((prev) => (prev || []).map((o) => (o._id === updated._id ? updated : o)));
  }

  async function toggle(o: Offer) {
    try {
      const r = await api<{ offer: Offer }>(`/seller/offers/${o._id}`, { method: "PATCH", body: { active: !o.active } });
      replace(r.offer);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not update.");
    }
  }

  return (
    <Page>
      <PageHeader
        title="Listings"
        sub={`Your offers on catalogue products. The cheapest in-stock offer is the one customers buy. Fees: ${(fees.commissionRate * 100).toFixed(0)}% + ${gbp(fees.fixedFee)} per item sold.`}
        actions={
          <Link href="/products" className="inline-flex items-center gap-2 rounded-lg bg-mint px-3.5 py-2 text-sm font-medium text-on-accent">
            <Plus className="h-4 w-4" /> New listing
          </Link>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-1 rounded-lg border border-border p-0.5" role="tablist">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={filter === f}
              onClick={() => setFilter(f)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                filter === f ? "bg-mint-soft text-mint" : "text-muted hover:text-foreground"
              }`}
            >
              {f === "all" ? "All" : STATUS[f].label} <span className="opacity-70">{counts[f]}</span>
            </button>
          ))}
        </div>
        <div className="relative ml-auto w-full max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
          <input aria-label="Search listings" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Product or SKU" className={`${inputCls} pl-9`} />
        </div>
      </div>

      {error ? <ErrorNote message={error} onRetry={load} /> : null}

      <Card className="overflow-hidden">
        {!items && !error ? <Loading /> : null}
        {items && shown.length === 0 ? (
          <Empty title={items.length === 0 ? "No listings yet" : "No listings match"}>
            {items.length === 0 ? (
              <>
                Find a product in{" "}
                <Link href="/products" className="text-mint hover:underline">
                  Products
                </Link>{" "}
                and add your price and stock.
              </>
            ) : (
              "Try another filter."
            )}
          </Empty>
        ) : null}
        {shown.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs text-muted">
                  <th className="px-5 py-3 font-medium">Product</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 text-right font-medium">Your price</th>
                  <th className="px-5 py-3 text-right font-medium">Cheapest rival</th>
                  <th className="px-5 py-3 text-right font-medium">You get</th>
                  <th className="px-5 py-3 text-right font-medium">Stock</th>
                  <th className="px-5 py-3 font-medium">On sale</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody>
                {shown.map((o) => (
                  <tr key={o._id} className="border-b border-border last:border-0 hover:bg-ink-hover">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 shrink-0 overflow-hidden rounded-md bg-ink-hover">
                          <Thumb src={media(o.image)} />
                        </div>
                        <div className="min-w-0">
                          <p className="max-w-[280px] truncate font-medium text-foreground">{o.productName}</p>
                          <p className="max-w-[280px] truncate text-xs text-muted">
                            {o.variantName}
                            {o.sku ? ` · ${o.sku}` : ""}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3" title={STATUS[o.status].help}>
                      <Pill tone={STATUS[o.status].tone}>{STATUS[o.status].label}</Pill>
                    </td>
                    <td className="px-5 py-3 text-right font-medium text-foreground">{gbp(o.price)}</td>
                    <td className="px-5 py-3 text-right text-muted">
                      {o.winningPrice === null ? "None" : gbp(o.winningPrice)}
                      {o.competitors > 0 ? <span className="block text-xs">{o.competitors} other seller{o.competitors === 1 ? "" : "s"}</span> : null}
                    </td>
                    <td className="px-5 py-3 text-right text-foreground">{gbp(netOf(o.price, fees.commissionRate, fees.fixedFee))}</td>
                    <td className={`px-5 py-3 text-right ${o.stock === 0 ? "text-danger" : "text-foreground"}`}>{o.stock}</td>
                    <td className="px-5 py-3">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={o.active}
                        aria-label={o.active ? "Pause listing" : "Put listing on sale"}
                        onClick={() => toggle(o)}
                        className={`relative h-5 w-9 rounded-full transition-colors ${o.active ? "bg-mint" : "bg-border"}`}
                      >
                        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${o.active ? "left-[18px]" : "left-0.5"}`} />
                      </button>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button type="button" onClick={() => setEditing(o)} className="rounded-md p-1.5 text-muted hover:bg-ink-hover hover:text-foreground" aria-label={`Edit ${o.productName}`}>
                        <Pencil className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </Card>

      {editing ? (
        <EditOffer
          offer={editing}
          fees={fees}
          onClose={() => setEditing(null)}
          onSaved={(o) => {
            replace(o);
            setEditing(null);
          }}
          onDeleted={(id) => {
            setItems((prev) => (prev || []).filter((o) => o._id !== id));
            setEditing(null);
          }}
        />
      ) : null}
    </Page>
  );
}

function EditOffer({
  offer,
  fees,
  onClose,
  onSaved,
  onDeleted,
}: {
  offer: Offer;
  fees: Fees;
  onClose: () => void;
  onSaved: (o: Offer) => void;
  onDeleted: (id: string) => void;
}) {
  const [price, setPrice] = useState(String(offer.price));
  const [stock, setStock] = useState(String(offer.stock));
  const [sku, setSku] = useState(offer.sku);
  const [busy, setBusy] = useState<"" | "save" | "delete">("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function save(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy("save");
    try {
      const r = await api<{ offer: Offer }>(`/seller/offers/${offer._id}`, {
        method: "PATCH",
        body: { price: Number(price), stock: Number(stock), sku },
      });
      onSaved(r.offer);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
      setBusy("");
    }
  }

  async function remove() {
    setBusy("delete");
    try {
      await api(`/seller/offers/${offer._id}`, { method: "DELETE" });
      onDeleted(offer._id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove.");
      setBusy("");
    }
  }

  const p = Number(price);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="edit-title" className="w-full max-w-md rounded-xl border border-border bg-ink-raised p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 id="edit-title" className="truncate text-lg font-semibold text-foreground">
              {offer.productName}
            </h2>
            <p className="truncate text-sm text-muted">{offer.variantName}</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-md p-1 text-muted hover:text-foreground" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        <form onSubmit={save} className="mt-5 space-y-4" noValidate>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Price (£)" htmlFor="ed-price" hint={offer.winningPrice !== null ? `Cheapest rival ${gbp(offer.winningPrice)}` : "No rival offers"}>
              <input id="ed-price" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} className={inputCls} />
            </Field>
            <Field label="Stock" htmlFor="ed-stock">
              <input id="ed-stock" inputMode="numeric" value={stock} onChange={(e) => setStock(e.target.value)} className={inputCls} />
            </Field>
          </div>
          <Field label="Your SKU" htmlFor="ed-sku">
            <input id="ed-sku" value={sku} onChange={(e) => setSku(e.target.value)} className={inputCls} />
          </Field>
          {Number.isFinite(p) && p > 0 ? (
            <p className="text-sm text-muted">
              You get <span className="font-medium text-foreground">{gbp(netOf(p, fees.commissionRate, fees.fixedFee))}</span> per item sold.
            </p>
          ) : null}
          {error ? <p className="text-sm text-danger">{error}</p> : null}
          <div className="flex items-center justify-between gap-3 pt-2">
            {confirmDelete ? (
              <Button type="button" variant="danger" busy={busy === "delete"} onClick={remove}>
                <Trash2 className="h-4 w-4" /> Yes, remove it
              </Button>
            ) : (
              <Button type="button" variant="ghost" onClick={() => setConfirmDelete(true)}>
                <Trash2 className="h-4 w-4" /> Remove
              </Button>
            )}
            <div className="flex gap-2">
              <Button type="button" variant="ghost" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" busy={busy === "save"}>
                Save
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
