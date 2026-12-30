"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Check, ChevronLeft, ChevronRight, Plus, Search, X } from "lucide-react";
import { api, media } from "@/lib/api";
import { gbp, netOf } from "@/lib/format";
import { useSeller } from "@/components/seller-session";
import { Button, Card, Empty, ErrorNote, Field, Loading, Page, PageHeader, inputCls , Thumb } from "@/components/ui";

type Variant = {
  variantId: string;
  name: string;
  sku: string;
  ean: string;
  image: string;
  offers: number;
  bestPrice: number | null;
  yourPrice: number | null;
  yourOfferId: string | null;
};

type CatalogueItem = {
  productId: string;
  name: string;
  brand: string;
  category: string;
  image: string;
  variants: Variant[];
};

type CatalogueResponse = { total: number; page: number; pages: number; items: CatalogueItem[] };

export function SellerCatalogue() {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<CatalogueResponse | null>(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [adding, setAdding] = useState<{ product: CatalogueItem; variant: Variant } | null>(null);

  const load = useCallback(() => {
    setError("");
    const qs = new URLSearchParams({ page: String(page), limit: "20" });
    if (q.trim()) qs.set("q", q.trim());
    api<CatalogueResponse>(`/seller/catalogue?${qs}`)
      .then((r) => {
        setError("");
        setData(r);
      })
      .catch((e) => setError(e.message));
  }, [q, page]);

  useEffect(() => {
    const t = setTimeout(load, q ? 300 : 0);
    return () => clearTimeout(t);
  }, [load, q]);

  function markListed(productId: string, variantId: string, price: number, offerId: string) {
    setData((d) =>
      d
        ? {
            ...d,
            items: d.items.map((p) =>
              p.productId !== productId
                ? p
                : {
                    ...p,
                    variants: p.variants.map((v) =>
                      v.variantId === variantId ? { ...v, yourPrice: price, yourOfferId: offerId, offers: v.offers + 1, bestPrice: v.bestPrice === null ? price : Math.min(v.bestPrice, price) } : v,
                    ),
                  },
            ),
          }
        : d,
    );
  }

  return (
    <Page>
      <PageHeader
        title="Products"
        sub="The Refurb Market catalogue. Pick a product and variant, then add your price and stock."
        actions={
          <Link href="/my-products" className="inline-flex items-center gap-2 rounded-lg border border-border px-3.5 py-2 text-sm font-medium text-foreground hover:bg-ink-hover">
            Can&apos;t find it? Ask for a product
          </Link>
        }
      />

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
        <input
          aria-label="Search the catalogue"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
          placeholder="Search by name, brand, SKU or EAN"
          className={`${inputCls} pl-9`}
        />
      </div>

      {error ? <ErrorNote message={error} onRetry={load} /> : null}
      {!data && !error ? <Loading /> : null}

      {data ? (
        <>
          <p className="text-sm text-muted">
            {data.total.toLocaleString("en-GB")} product{data.total === 1 ? "" : "s"}
          </p>
          <Card className="overflow-hidden">
            {data.items.length === 0 ? (
              <Empty title="Nothing found">
                Try another search, or{" "}
                <Link href="/my-products" className="text-mint hover:underline">
                  ask us to add it
                </Link>
                .
              </Empty>
            ) : (
              <ul>
                {data.items.map((p) => {
                  const listed = p.variants.filter((v) => v.yourOfferId).length;
                  const isOpen = open === p.productId;
                  return (
                    <li key={p.productId} className="border-b border-border last:border-0">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpen(isOpen ? null : p.productId)}
                        className="flex w-full items-center gap-4 px-5 py-3 text-left hover:bg-ink-hover"
                      >
                        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-md bg-ink-hover">
                          <Thumb src={media(p.image)} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-foreground">{p.name}</p>
                          <p className="text-xs text-muted">
                            {[p.brand, p.category].filter(Boolean).join(" · ")} · {p.variants.length} variant{p.variants.length === 1 ? "" : "s"}
                            {listed ? <span className="text-mint"> · you list {listed}</span> : null}
                          </p>
                        </div>
                        <ChevronRight className={`h-4 w-4 shrink-0 text-muted transition-transform ${isOpen ? "rotate-90" : ""}`} />
                      </button>
                      {isOpen ? (
                        <div className="overflow-x-auto border-t border-border bg-ink/40">
                          <table className="w-full min-w-[640px] text-sm">
                            <thead>
                              <tr className="text-left text-xs text-muted">
                                <th className="px-5 py-2 font-medium">Variant</th>
                                <th className="px-5 py-2 font-medium">SKU / EAN</th>
                                <th className="px-5 py-2 text-right font-medium">Sellers</th>
                                <th className="px-5 py-2 text-right font-medium">Best price</th>
                                <th className="px-5 py-2" />
                              </tr>
                            </thead>
                            <tbody>
                              {p.variants.map((v) => (
                                <tr key={v.variantId} className="border-t border-border">
                                  <td className="px-5 py-2.5 text-foreground">{v.name}</td>
                                  <td className="px-5 py-2.5 text-xs text-muted">
                                    {v.sku || "—"}
                                    {v.ean ? <span className="block">{v.ean}</span> : null}
                                  </td>
                                  <td className="px-5 py-2.5 text-right text-muted">{v.offers}</td>
                                  <td className="px-5 py-2.5 text-right text-foreground">{gbp(v.bestPrice)}</td>
                                  <td className="px-5 py-2.5 text-right">
                                    {v.yourOfferId ? (
                                      <Link href="/listings" className="inline-flex items-center gap-1 text-xs font-medium text-mint hover:underline">
                                        <Check className="h-3.5 w-3.5" /> Listed at {gbp(v.yourPrice)}
                                      </Link>
                                    ) : (
                                      <Button type="button" variant="ghost" className="px-2.5 py-1 text-xs" onClick={() => setAdding({ product: p, variant: v })}>
                                        <Plus className="h-3.5 w-3.5" /> Sell this
                                      </Button>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
          {data.pages > 1 ? (
            <div className="flex items-center justify-end gap-2 text-sm text-muted">
              <Button type="button" variant="ghost" disabled={page <= 1} onClick={() => setPage((n) => n - 1)} aria-label="Previous page">
                <ChevronLeft className="h-4 w-4" />
              </Button>
              Page {data.page} of {data.pages}
              <Button type="button" variant="ghost" disabled={page >= data.pages} onClick={() => setPage((n) => n + 1)} aria-label="Next page">
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          ) : null}
        </>
      ) : null}

      {adding ? (
        <NewOffer
          product={adding.product}
          variant={adding.variant}
          onClose={() => setAdding(null)}
          onCreated={(price, offerId) => {
            markListed(adding.product.productId, adding.variant.variantId, price, offerId);
            setAdding(null);
          }}
        />
      ) : null}
    </Page>
  );
}

function NewOffer({
  product,
  variant,
  onClose,
  onCreated,
}: {
  product: CatalogueItem;
  variant: Variant;
  onClose: () => void;
  onCreated: (price: number, offerId: string) => void;
}) {
  const { seller } = useSeller();
  const [price, setPrice] = useState(variant.bestPrice ? String(variant.bestPrice) : "");
  const [stock, setStock] = useState("1");
  const [sku, setSku] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // The fee checkout will really charge (seller, category or default rule).
  const [fees, setFees] = useState<{ commissionRate: number; fixedFee: number } | null>(null);

  useEffect(() => {
    let live = true;
    api<{ fees: { commissionRate: number; fixedFee: number } }>(`/seller/fees/preview?productId=${encodeURIComponent(product.productId)}`)
      .then((r) => live && setFees(r.fees))
      .catch(() => live && setFees(null));
    return () => {
      live = false;
    };
  }, [product.productId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const r = await api<{ offer: { _id: string; price: number } }>("/seller/offers", {
        method: "POST",
        body: { productId: product.productId, variantId: variant.variantId, price: Number(price), stock: Number(stock), sku },
      });
      onCreated(r.offer.price, r.offer._id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the listing.");
      setBusy(false);
    }
  }

  const p = Number(price);
  const rate = fees?.commissionRate ?? seller?.commissionRate ?? 0.08;
  const fixed = fees?.fixedFee ?? seller?.fixedFee ?? 3.8;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="new-title" className="w-full max-w-md rounded-xl border border-border bg-ink-raised p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 id="new-title" className="truncate text-lg font-semibold text-foreground">
              Sell {product.name}
            </h2>
            <p className="truncate text-sm text-muted">{variant.name}</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-md p-1 text-muted hover:text-foreground" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Price (£)" htmlFor="new-price" hint={variant.bestPrice !== null ? `Best now ${gbp(variant.bestPrice)}` : "You'd be the only seller"}>
              <input id="new-price" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} className={inputCls} autoFocus />
            </Field>
            <Field label="Stock" htmlFor="new-stock">
              <input id="new-stock" inputMode="numeric" value={stock} onChange={(e) => setStock(e.target.value)} className={inputCls} />
            </Field>
          </div>
          <Field label="Your SKU (optional)" htmlFor="new-sku">
            <input id="new-sku" value={sku} onChange={(e) => setSku(e.target.value)} className={inputCls} placeholder={variant.sku} />
          </Field>
          {seller && Number.isFinite(p) && p > 0 ? (
            <p className="text-sm text-muted">
              You get <span className="font-medium text-foreground">{gbp(netOf(p, rate, fixed))}</span> per item after{" "}
              {Number((rate * 100).toFixed(1))}% + {gbp(fixed)} fees.
            </p>
          ) : null}
          {error ? <p className="text-sm text-danger">{error}</p> : null}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" busy={busy}>
              Create listing
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
