"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Crown,
  Eye,
  Info,
  Plus,
  Search,
  TriangleAlert,
  Users,
  X,
} from "lucide-react";
import type { ProductDetail } from "@/lib/product-detail-data";
import { DeviceArt } from "@/components/products-page";
import { CreateListingModal } from "@/components/create-listing-modal";

const gbp = (n: number) => `£${n.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export function ProductDetailView({ p }: { p: ProductDetail }) {
  const [moreDesc, setMoreDesc] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [listings, setListings] = useState(p.myListings);
  const [creating, setCreating] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const copy = (v: string) => {
    navigator.clipboard?.writeText(v);
    setCopied(v);
    setTimeout(() => setCopied(null), 1200);
  };

  return (
    <div className="animate-fade-up w-full space-y-5 px-6 py-8 lg:px-10">
      <header>
        <Link href="/products" className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-foreground">
          <ArrowLeft className="h-4 w-4" />
          Products
        </Link>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-foreground">Product details</h1>
      </header>

      {/* Hero */}
      <section className="grid overflow-hidden rounded-xl border border-border bg-ink-raised lg:grid-cols-[360px_1fr]">
        <div className="relative border-b border-border lg:border-b-0 lg:border-r">
          <div className="lg:sticky lg:top-0">
            <DeviceArt p={p} className="h-80 lg:h-[420px]" artClass="h-60 w-60" />
            <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-ink/80 px-2 py-0.5 text-[11px] text-foreground backdrop-blur">
              <Users className="h-3 w-3 text-muted" />
              {p.sellers} seller{p.sellers === 1 ? "" : "s"}
            </span>
          </div>
        </div>

        <div className="min-w-0 p-5 sm:p-6">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
            <div className="min-w-0">
              <h2 className="text-2xl font-semibold tracking-tight text-foreground">{p.title}</h2>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Chip>{p.brand}</Chip>
                <Chip>{p.category}</Chip>
              </div>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-muted">
                {[["SKU", p.sku], ["GTIN", p.ean]].map(([k, v]) => (
                  <button key={k} type="button" onClick={() => copy(v)} className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground" title={`Copy ${k}`}>
                    {k} {v}
                    {copied === v ? <Check className="h-3 w-3 text-mint" /> : <Copy className="h-3 w-3" />}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <a href="#" className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-ink-hover">
                <Eye className="h-4 w-4 text-muted" />
                View on site
              </a>
              <button
                type="button"
                onClick={() => setCreating(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-mint px-3 py-2 text-sm font-semibold text-on-accent transition-opacity hover:opacity-90"
              >
                <Plus className="h-4 w-4" />
                Create listing
              </button>
              <Link href={`/report-issues?product=${p.id}`} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-ink-hover">
                <TriangleAlert className="h-4 w-4 text-muted" />
                Report issue
              </Link>
            </div>
          </div>

          {/* Highlights */}
          <div className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-3 xl:grid-cols-5">
            {p.highlights.map((h) => (
              <div key={h.label} className="bg-ink px-3.5 py-3">
                <p className="text-[11px] uppercase tracking-wider text-muted">{h.label}</p>
                <p className="mt-0.5 text-sm font-semibold text-foreground">{h.value}</p>
              </div>
            ))}
          </div>

          {/* Description */}
          <div className="mt-5 border-t border-border pt-5">
            <p className="text-[11px] font-medium uppercase tracking-wider text-muted">Description</p>
            <div className="relative mt-2 space-y-3 text-sm leading-relaxed text-foreground/90">
              {(moreDesc ? p.description : p.description.slice(0, 2)).map((para, i) => (
                <p key={i}>{para}</p>
              ))}
              {!moreDesc && p.description.length > 2 && (
                <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-ink-raised to-transparent" />
              )}
            </div>
            {p.description.length > 2 && (
              <button type="button" onClick={() => setMoreDesc((v) => !v)} className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-mint hover:underline">
                {moreDesc ? "Show less" : `Read more · ${p.description.length - 2} more paragraphs`}
                <ChevronDown className={`h-4 w-4 transition-transform ${moreDesc ? "rotate-180" : ""}`} />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Listings + featured */}
      <div className="grid gap-5 xl:grid-cols-2">
        <section className="rounded-xl border border-border bg-ink-raised p-5">
          <h2 className="text-base font-semibold text-foreground">
            My listings <span className="font-normal text-muted">({listings.length})</span>
          </h2>
          {listings.length === 0 ? (
            <div className="mt-3 rounded-lg border border-dashed border-border px-4 py-6 text-center text-sm text-muted">
              You don’t list this product yet.
              <button type="button" onClick={() => setCreating(true)} className="ml-1 font-medium text-mint hover:underline">Create a listing</button>
            </div>
          ) : (
            <ul className="mt-3 space-y-2">
              {listings.map((l, i) => {
                const featured = p.featuredIsYours && l.active && l.price <= p.bestPrice;
                return (
                  <li key={i}>
                    <Link
                      href="/listings"
                      className={`group flex items-center gap-3 rounded-lg border border-border bg-ink px-3.5 py-3 transition-colors hover:bg-ink-hover ${l.active ? "" : "opacity-60"}`}
                    >
                      <span className={`h-2 w-2 shrink-0 rounded-full ${l.active ? "bg-mint" : "bg-muted"}`} />
                      <span className="rounded-md bg-ink-hover px-2 py-0.5 text-xs font-medium text-foreground">{l.grade}</span>
                      <span className="font-semibold tabular-nums text-foreground">{gbp(l.price)}</span>
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${l.stock > 0 ? "bg-brass-soft text-brass" : "bg-danger-soft text-danger"}`}>
                        {l.stock > 0 ? `${l.stock} in stock` : "No stock"}
                      </span>
                      {featured && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-mint-soft px-2 py-0.5 text-[11px] font-medium text-mint">
                          <Crown className="h-3 w-3" /> Featured
                        </span>
                      )}
                      <span className="ml-auto text-xs text-muted">{l.active ? "Active" : "Inactive"}</span>
                      <ChevronRight className="h-4 w-4 text-muted transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-border bg-ink-raised p-5">
          <h2 className="text-base font-semibold text-foreground">Featured offer</h2>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            <div className={`rounded-lg border p-3.5 ${p.featuredIsYours ? "border-mint/30 bg-mint-soft" : "border-border bg-ink"}`}>
              <p className="text-[11px] text-muted">Featured offer</p>
              <p className={`mt-1 inline-flex items-center gap-1.5 text-lg font-semibold ${p.featuredIsYours ? "text-mint" : "text-foreground"}`}>
                <Crown className={`h-4 w-4 ${p.featuredIsYours ? "" : "text-muted"}`} />
                {p.featuredIsYours ? "Yours" : "Another seller’s"}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-ink p-3.5">
              <p className="text-[11px] text-muted">Competition</p>
              <p className="mt-1 text-lg font-semibold text-foreground">
                {p.sellers} seller{p.sellers === 1 ? "" : "s"}
              </p>
            </div>
            <Link
              href="/listings"
              className="group flex flex-col justify-between rounded-lg border border-mint/30 bg-mint-soft p-3.5 transition-colors hover:bg-mint/20"
            >
              <p className="text-[11px] text-muted">Best offer {gbp(p.bestPrice)}</p>
              <p className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-mint">
                See the price to set
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </p>
            </Link>
          </div>
          <p className="mt-3 flex gap-2 text-xs leading-relaxed text-muted">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            The featured offer is the one that leaves A1 the most per sale: your price after A1’s referral fee and your advertising
            boost, among active listings with stock. Each of your listings shows the price that takes it at your current boost;
            price cuts also have to clear the minimum step shown there.
          </p>
        </section>
      </div>

      {/* Product information */}
      <section className="rounded-xl border border-border bg-ink-raised p-5">
        <h2 className="text-base font-semibold text-foreground">Product information</h2>
        <dl className="mt-3 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border md:grid-cols-4">
          {Object.entries({ Manufacturer: p.info.manufacturer, Brand: p.info.brand, Model: p.info.model, Colour: p.info.colour }).map(([k, v]) => (
            <div key={k} className="flex items-center gap-3 bg-ink px-4 py-3">
              {k === "Colour" && <span className="h-5 w-5 shrink-0 rounded-full ring-1 ring-border" style={{ background: p.colour }} />}
              <div>
                <dt className="text-[11px] uppercase tracking-wider text-muted">{k}</dt>
                <dd className="mt-0.5 font-medium text-foreground">{v}</dd>
              </div>
            </div>
          ))}
        </dl>
      </section>

      <Specifications specs={p.specs} />

      {creating && (
        <CreateListingModal
          product={{ title: p.title, sku: p.sku, bestPrice: p.bestPrice }}
          onClose={() => setCreating(false)}
          onCreate={(l) => {
            setListings((ls) => [...ls, { grade: l.grade, price: l.price, stock: l.stock, active: true }]);
            setCreating(false);
            setToast(`${l.grade} listing created at ${gbp(l.price)}`);
          }}
        />
      )}

      {toast &&
        createPortal(
          <div role="status" className="animate-fade-up fixed bottom-6 left-1/2 z-50 inline-flex -translate-x-1/2 items-center gap-2 rounded-full border border-border bg-ink-raised px-4 py-2.5 text-sm text-foreground shadow-[0_18px_50px_-12px_rgba(0,0,0,0.6)]">
            <Check className="h-4 w-4 text-mint" />
            {toast}
          </div>,
          document.body,
        )}
    </div>
  );
}

/* ---------------------------------------------------------------- */

function Chip({ children }: { children: React.ReactNode }) {
  return <span className="rounded-full bg-ink-hover px-2.5 py-0.5 text-xs font-medium text-foreground">{children}</span>;
}

function Specifications({ specs }: { specs: Array<[string, string]> }) {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<string | null>(null);

  const groups = useMemo(() => {
    const map = new Map<string, Array<{ label: string; value: string }>>();
    for (const [key, value] of specs) {
      const [g, ...rest] = key.split(" - ");
      const label = rest.length ? rest.join(" - ") : g;
      const name = rest.length ? g : "General";
      if (!map.has(name)) map.set(name, []);
      map.get(name)!.push({ label, value });
    }
    return [...map.entries()];
  }, [specs]);

  const q = query.trim().toLowerCase();
  const shown = groups
    .filter(([g]) => !group || g === group)
    .map(([g, rows]) => [g, rows.filter((r) => !q || `${r.label} ${r.value}`.toLowerCase().includes(q))] as const)
    .filter(([, rows]) => rows.length);

  return (
    <section className="rounded-xl border border-border bg-ink-raised">
      <div className="flex flex-col gap-3 border-b border-border p-5 lg:flex-row lg:items-center">
        <h2 className="text-base font-semibold text-foreground">
          Specifications <span className="font-normal text-muted">({specs.length})</span>
        </h2>
        <div className="flex flex-wrap gap-1.5 lg:ml-4">
          {[null, ...groups.map(([g]) => g)].map((g) => (
            <button
              key={g ?? "all"}
              type="button"
              onClick={() => setGroup(g)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                group === g ? "bg-mint text-on-accent" : "bg-ink-hover text-muted hover:text-foreground"
              }`}
            >
              {g ?? "All"}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 rounded-lg border border-border bg-ink px-3 py-1.5 text-sm text-muted focus-within:border-mint/50 lg:ml-auto lg:w-64">
          <Search className="h-3.5 w-3.5 shrink-0" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a spec" className="w-full bg-transparent text-foreground outline-none placeholder:text-muted" />
          {query && (
            <button type="button" onClick={() => setQuery("")} aria-label="Clear">
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </label>
      </div>

      {shown.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-muted">No specs match “{query}”.</p>
      ) : (
        <div className="divide-y divide-border">
          {shown.map(([g, rows]) => (
            <div key={g} className="grid gap-2 px-5 py-4 lg:grid-cols-[180px_1fr]">
              <p className="text-xs font-semibold uppercase tracking-wider text-mint lg:pt-2">{g}</p>
              <dl className="grid gap-x-8 md:grid-cols-2">
                {rows.map((r) => {
                  const parts = r.value.split(" - ").map((s) => s.trim()).filter(Boolean);
                  const list = parts.length > 1;
                  return (
                    <div key={r.label} className={`flex gap-4 border-b border-border/60 py-2.5 last:border-0 ${list && parts.length > 4 ? "md:col-span-2" : ""}`}>
                      <dt className="w-40 shrink-0 text-sm text-muted">{r.label}</dt>
                      <dd className="min-w-0 flex-1 text-sm font-medium text-foreground">
                        {list ? (
                          <ul className={`space-y-1 ${parts.length > 4 ? "sm:columns-2 sm:gap-6" : ""}`}>
                            {parts.map((x) => (
                              <li key={x} className="flex break-inside-avoid gap-2">
                                <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-mint" />
                                <span>{x}</span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          r.value
                        )}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
