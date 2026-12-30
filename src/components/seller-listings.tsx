"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { FileSpreadsheet, Pencil, Plus, Search, SlidersHorizontal, Trash2, X } from "lucide-react";
import { api, media } from "@/lib/api";
import { gbp } from "@/lib/format";
import { Button, Card, Empty, ErrorNote, Field, Loading, Page, PageHeader, Pill, inputCls , Thumb } from "@/components/ui";
import { BulkEditDialog, CsvUploadDialog } from "@/components/seller-listings-bulk";

export type Offer = {
  _id: string;
  variantId: string;
  productName: string;
  variantName: string;
  image: string;
  sku: string;
  price: number;
  stock: number;
  cost: number;
  active: boolean;
  status: "featured" | "outbid" | "oos" | "paused" | "blocked";
  /** Refurb Market took the listing down (admin moderation). */
  moderation?: { blocked?: boolean; reason?: string } | null;
  winningPrice: number | null;
  competitors: number;
  /** Per-listing overrides; null = the seller's default. */
  dispatchDays?: number | null;
  lowStockThreshold?: number | null;
  /** What applies to this listing. */
  dispatchDaysEffective?: number;
  dispatchLabel?: string;
  lowStockLevel?: number;
  lowStock?: boolean;
  /** The fee a sale really carries (seller / category rule + AdBoost). */
  fees?: { commissionRate: number; fixedFee: number; boostRate?: number } | null;
};

type Fees = { commissionRate: number; fixedFee: number };
type Defaults = { dispatchDays: number; lowStockThreshold: number };

export const DISPATCH_OPTIONS = [
  { value: 0, label: "Same working day" },
  { value: 1, label: "1 working day" },
  { value: 2, label: "2 working days" },
  { value: 3, label: "3 working days" },
  { value: 4, label: "4 working days" },
  { value: 5, label: "5 working days" },
];

/** What the seller keeps from one sale of this listing at this price. */
const youGet = (o: Offer, price: number, fallback: Fees) => {
  const f = o.fees || fallback;
  const boost = o.fees?.boostRate || 0;
  return Math.max(0, price * (1 - f.commissionRate - boost) - f.fixedFee);
};

const STATUS: Record<Offer["status"], { label: string; tone: "mint" | "brass" | "danger" | "muted"; help: string }> = {
  featured: { label: "Live", tone: "mint", help: "Your offer is the one customers buy." },
  outbid: { label: "Outbid", tone: "brass", help: "Another seller is cheaper, so their offer is shown." },
  oos: { label: "Out of stock", tone: "danger", help: "Add stock to sell again." },
  paused: { label: "Paused", tone: "muted", help: "Hidden from customers until you turn it on." },
  blocked: { label: "Deactivated by Refurb Market", tone: "danger", help: "Refurb Market took this listing down. Contact us through Report issues." },
};

const FILTERS = ["all", "featured", "outbid", "oos", "paused", "low"] as const;

export function SellerListings() {
  const [items, setItems] = useState<Offer[] | null>(null);
  const [fees, setFees] = useState<Fees>({ commissionRate: 0.08, fixedFee: 3.8 });
  const [error, setError] = useState("");
  // ?filter=low from the home page's "Running low" card.
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>(() => {
    const f = typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("filter");
    return (FILTERS as readonly string[]).includes(f || "") ? (f as (typeof FILTERS)[number]) : "all";
  });
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<Offer | null>(null);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [bulk, setBulk] = useState<"" | "csv" | "edit">("");
  const [notice, setNotice] = useState("");
  const [defaults, setDefaults] = useState<Defaults | null>(null);
  const [onVacation, setOnVacation] = useState(false);

  const load = useCallback(() => {
    api<{ items: Offer[]; fees: Fees; defaults?: Defaults; onVacation?: boolean }>("/seller/offers")
      .then((r) => {
        setError("");
        setItems(r.items);
        setFees(r.fees);
        if (r.defaults) setDefaults(r.defaults);
        setOnVacation(Boolean(r.onVacation));
      })
      .catch((e) => setError(e.message));
  }, []);

  useEffect(load, [load]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: items?.length || 0, featured: 0, outbid: 0, oos: 0, paused: 0, blocked: 0, low: 0 };
    for (const o of items || []) {
      c[o.status] += 1;
      if (o.lowStock && o.stock > 0) c.low += 1;
    }
    return c;
  }, [items]);

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (items || []).filter(
      (o) =>
        (filter === "all" || (filter === "low" ? Boolean(o.lowStock && o.stock > 0) : o.status === filter)) &&
        (!needle || `${o.productName} ${o.variantName} ${o.sku}`.toLowerCase().includes(needle)),
    );
  }, [items, filter, q]);

  const picked = useMemo(() => (items || []).filter((o) => selected.has(o._id)), [items, selected]);
  const allShown = shown.length > 0 && shown.every((o) => selected.has(o._id));

  function pick(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function pickAll() {
    setSelected((prev) => {
      const next = new Set(prev);
      for (const o of shown) {
        if (allShown) next.delete(o._id);
        else next.add(o._id);
      }
      return next;
    });
  }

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
        sub={`Your offers on catalogue products. The cheapest in-stock offer is the one customers buy. Standard fees: ${Number((fees.commissionRate * 100).toFixed(1))}% + ${gbp(fees.fixedFee)} per item sold (some categories differ; "You get" shows the real figure).`}
        actions={
          <>
            <Button type="button" variant="ghost" onClick={() => setBulk("csv")} disabled={!items}>
              <FileSpreadsheet className="h-4 w-4" /> Bulk upload
            </Button>
            <Link href="/products" className="inline-flex items-center gap-2 rounded-lg bg-mint px-3.5 py-2 text-sm font-medium text-on-accent">
              <Plus className="h-4 w-4" /> New listing
            </Link>
          </>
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
              {f === "all" ? "All" : f === "low" ? "Low stock" : STATUS[f].label} <span className="opacity-70">{counts[f]}</span>
            </button>
          ))}
        </div>
        <div className="relative ml-auto w-full max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
          <input aria-label="Search listings" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Product or SKU" className={`${inputCls} pl-9`} />
        </div>
      </div>

      {onVacation ? (
        <p role="status" className="rounded-lg border border-brass/40 bg-brass-soft px-4 py-2.5 text-sm text-brass">
          Holiday mode is on: none of your listings are shown to customers.{" "}
          <Link href="/#holiday" className="font-medium underline underline-offset-2">
            Turn it off
          </Link>
        </p>
      ) : null}
      {error ? <ErrorNote message={error} onRetry={load} /> : null}
      {notice ? (
        <p role="status" className="flex items-center justify-between gap-3 rounded-lg bg-mint-soft px-4 py-2.5 text-sm text-mint">
          {notice}
          <button type="button" onClick={() => setNotice("")} aria-label="Dismiss" className="rounded p-0.5 hover:bg-mint/10">
            <X className="h-4 w-4" />
          </button>
        </p>
      ) : null}
      {picked.length > 0 ? (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-mint/30 bg-ink-raised px-4 py-2.5 text-sm">
          <span className="font-medium text-foreground">{picked.length} selected</span>
          <Button type="button" onClick={() => setBulk("edit")} className="py-1.5">
            <SlidersHorizontal className="h-4 w-4" /> Edit price, stock or status
          </Button>
          <button type="button" onClick={() => setSelected(new Set())} className="ml-auto text-xs text-muted hover:text-foreground">
            Clear selection
          </button>
        </div>
      ) : null}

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
                  <th className="w-10 py-3 pl-5">
                    <input type="checkbox" checked={allShown} onChange={pickAll} aria-label="Select all shown listings" className="h-4 w-4 accent-[var(--mint)]" />
                  </th>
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
                  <tr key={o._id} className={`border-b border-border last:border-0 hover:bg-ink-hover ${selected.has(o._id) ? "bg-mint-soft/30" : ""}`}>
                    <td className="py-3 pl-5">
                      <input
                        type="checkbox"
                        checked={selected.has(o._id)}
                        onChange={() => pick(o._id)}
                        aria-label={`Select ${o.productName} ${o.variantName}`}
                        className="h-4 w-4 accent-[var(--mint)]"
                      />
                    </td>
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
                    <td className="px-5 py-3" title={STATUS[o.status]?.help}>
                      <div className="flex flex-col items-start gap-1">
                        <Pill tone={STATUS[o.status]?.tone || "muted"}>{STATUS[o.status]?.label || o.status}</Pill>
                        {o.status === "blocked" && o.moderation?.reason ? (
                          <span className="max-w-[200px] text-xs text-danger">{o.moderation.reason}</span>
                        ) : null}
                        {o.lowStock && o.stock > 0 ? <Pill tone="brass">Low stock</Pill> : null}
                      </div>
                    </td>
                    <td className="px-5 py-3 text-right font-medium text-foreground">{gbp(o.price)}</td>
                    <td className="px-5 py-3 text-right text-muted">
                      {o.winningPrice === null ? "None" : gbp(o.winningPrice)}
                      {o.competitors > 0 ? <span className="block text-xs">{o.competitors} other seller{o.competitors === 1 ? "" : "s"}</span> : null}
                    </td>
                    <td className="px-5 py-3 text-right text-foreground">{gbp(youGet(o, o.price, fees))}</td>
                    <td className={`px-5 py-3 text-right ${o.stock === 0 ? "text-danger" : o.lowStock ? "text-brass" : "text-foreground"}`}>
                      {o.stock}
                      {o.dispatchLabel ? <span className="block text-xs text-muted">{o.dispatchLabel.replace(/^Dispatched /, "")}</span> : null}
                    </td>
                    <td className="px-5 py-3">
                      {o.status === "blocked" ? (
                        <span className="text-xs text-muted">Off</span>
                      ) : (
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
                      )}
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

      {defaults ? <ListingDefaults defaults={defaults} onSaved={(d) => { setDefaults(d); load(); }} /> : null}

      {bulk === "csv" ? (
        <CsvUploadDialog
          offers={items || []}
          onClose={() => setBulk("")}
          onApplied={() => {
            setSelected(new Set());
            load();
          }}
        />
      ) : null}
      {bulk === "edit" && picked.length > 0 ? (
        <BulkEditDialog
          offers={picked}
          onClose={() => setBulk("")}
          onDone={(message) => {
            setBulk("");
            setSelected(new Set());
            setNotice(message);
            load();
          }}
        />
      ) : null}

      {editing ? (
        <EditOffer
          offer={editing}
          fees={fees}
          defaults={defaults}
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

function ListingDefaults({ defaults, onSaved }: { defaults: Defaults; onSaved: (d: Defaults) => void }) {
  const [dispatchDays, setDispatchDays] = useState(String(defaults.dispatchDays));
  const [level, setLevel] = useState(String(defaults.lowStockThreshold));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const dirty = dispatchDays !== String(defaults.dispatchDays) || level !== String(defaults.lowStockThreshold);

  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const r = await api<{ settings: { dispatchDays: number; lowStockThreshold: number } }>("/seller/ops/settings", {
        method: "PUT",
        body: { dispatchDays: Number(dispatchDays), lowStockThreshold: level === "" ? undefined : Number(level) },
      });
      onSaved({ dispatchDays: r.settings.dispatchDays, lowStockThreshold: r.settings.lowStockThreshold });
      setMsg({ tone: "ok", text: "Saved." });
    } catch (err) {
      setMsg({ tone: "err", text: err instanceof Error ? err.message : "Could not save." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="p-5">
      <form id="defaults" onSubmit={save} className="space-y-4" noValidate>
        <div>
          <h2 className="text-sm font-semibold text-foreground">Listing defaults</h2>
          <p className="mt-1 text-sm text-muted">
            Used by every listing unless you set its own in Edit. Customers see your dispatch time on the product page, and late
            dispatch is measured against it.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:max-w-2xl">
          <Field label="Dispatch time" htmlFor="def-dispatch" hint="Orders placed after 2pm or at the weekend count from the next working day.">
            <select id="def-dispatch" value={dispatchDays} onChange={(e) => setDispatchDays(e.target.value)} className={inputCls}>
              {DISPATCH_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Low-stock level" htmlFor="def-low" hint="We flag a listing (and email you, if that alert is on) when its stock falls to this.">
            <input id="def-low" inputMode="numeric" value={level} onChange={(e) => setLevel(e.target.value)} className={inputCls} />
          </Field>
        </div>
        <div className="flex items-center gap-3">
          <Button type="submit" busy={busy} disabled={!dirty}>
            Save defaults
          </Button>
          {msg ? <p className={`text-sm ${msg.tone === "ok" ? "text-mint" : "text-danger"}`}>{msg.text}</p> : null}
        </div>
      </form>
    </Card>
  );
}

function EditOffer({
  offer,
  fees,
  defaults,
  onClose,
  onSaved,
  onDeleted,
}: {
  offer: Offer;
  fees: Fees;
  defaults: Defaults | null;
  onClose: () => void;
  onSaved: (o: Offer) => void;
  onDeleted: (id: string) => void;
}) {
  const [price, setPrice] = useState(String(offer.price));
  const [stock, setStock] = useState(String(offer.stock));
  const [sku, setSku] = useState(offer.sku);
  const [dispatchDays, setDispatchDays] = useState(offer.dispatchDays === null || offer.dispatchDays === undefined ? "" : String(offer.dispatchDays));
  const [lowLevel, setLowLevel] = useState(offer.lowStockThreshold === null || offer.lowStockThreshold === undefined ? "" : String(offer.lowStockThreshold));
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
        body: {
          price: Number(price),
          stock: Number(stock),
          sku,
          dispatchDays: dispatchDays === "" ? null : Number(dispatchDays),
          lowStockThreshold: lowLevel.trim() === "" ? null : Number(lowLevel),
        },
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
          <div className="grid grid-cols-2 gap-3">
            <Field label="Dispatch time" htmlFor="ed-dispatch">
              <select id="ed-dispatch" value={dispatchDays} onChange={(e) => setDispatchDays(e.target.value)} className={inputCls}>
                <option value="">
                  Default{defaults ? ` (${DISPATCH_OPTIONS.find((o) => o.value === defaults.dispatchDays)?.label.toLowerCase()})` : ""}
                </option>
                {DISPATCH_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Low-stock level" htmlFor="ed-low">
              <input
                id="ed-low"
                inputMode="numeric"
                value={lowLevel}
                onChange={(e) => setLowLevel(e.target.value)}
                className={inputCls}
                placeholder={defaults ? `Default (${defaults.lowStockThreshold})` : "Default"}
              />
            </Field>
          </div>
          {Number.isFinite(p) && p > 0 ? (
            <p className="text-sm text-muted">
              You get <span className="font-medium text-foreground">{gbp(youGet(offer, p, fees))}</span> per item sold.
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
