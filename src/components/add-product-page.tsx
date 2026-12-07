"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowLeft,
  Barcode,
  CircleCheck,
  CircleX,
  Clock,
  Info,
  Loader2,
  PackageCheck,
  PackagePlus,
  RotateCcw,
  Search,
  Store,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import {
  CATEGORIES,
  addSubmission,
  findInCatalogue,
  gtinValid,
  type CatalogueProduct,
} from "@/lib/my-products-store";
import { Switch } from "@/components/listings-shared";

type Result =
  | { kind: "found"; product: CatalogueProduct }
  | { kind: "new"; ean: string }
  | null;

const gbp = (n: number) => `£${n.toLocaleString("en-GB", { minimumFractionDigits: 2 })}`;

function describe(code: string) {
  if (!code) return null;
  const n = code.length;
  const type = n === 8 ? "EAN-8" : n === 12 ? "UPC-A" : n === 13 ? "EAN-13" : n === 14 ? "GTIN-14" : null;
  if (!type) return { ok: false, text: `${n} digit${n === 1 ? "" : "s"} · barcodes have 8, 12, 13 or 14` };
  if (!gtinValid(code) && !findInCatalogue(code)) return { ok: false, text: `${type} · check digit doesn’t match` };
  return { ok: true, text: `${type} · looks valid` };
}

export function AddProductPageView() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Result>(null);
  const [error, setError] = useState<string | null>(null);

  const info = describe(code);

  const search = (value = code) => {
    setError(null);
    setResult(null);
    const found = findInCatalogue(value);
    if (!found && !info?.ok && value === code) {
      setError(info ? `That barcode isn’t valid: ${info.text}. Check it and try again.` : "Enter a barcode first.");
      return;
    }
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setResult(found ? { kind: "found", product: found } : { kind: "new", ean: value });
    }, 550);
  };

  const reset = () => {
    setResult(null);
    setCode("");
    setError(null);
  };

  return (
    <div className="animate-fade-up w-full space-y-6 px-6 py-8 lg:px-10">
      <header>
        <Link href="/my-products" className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-foreground">
          <ArrowLeft className="h-4 w-4" />
          My products
        </Link>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-foreground">Add product</h1>
        <p className="mt-1 text-sm text-muted">
          Search by GTIN/EAN first. If the product is already in our catalogue, you just need to add your listing.
        </p>
      </header>

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-5">
          {/* Search */}
          <section className="rounded-xl border border-border bg-ink-raised p-5">
            <label htmlFor="gtin" className="text-sm font-semibold text-foreground">
              GTIN / EAN barcode
            </label>
            <form
              className="mt-3 flex flex-col gap-2 sm:flex-row"
              onSubmit={(e) => {
                e.preventDefault();
                search();
              }}
            >
              <div
                className={`flex flex-1 items-center gap-2 rounded-lg border bg-ink px-3 transition-colors focus-within:border-mint/60 ${
                  error ? "border-danger/60" : "border-border"
                }`}
              >
                <Barcode className="h-4 w-4 shrink-0 text-muted" />
                <input
                  id="gtin"
                  inputMode="numeric"
                  autoComplete="off"
                  autoFocus
                  value={code}
                  disabled={!!result}
                  onChange={(e) => {
                    setCode(e.target.value.replace(/\D/g, "").slice(0, 14));
                    setError(null);
                  }}
                  placeholder="e.g. 5901234123457"
                  className="w-full bg-transparent py-2.5 font-mono text-sm tracking-wider text-foreground outline-none placeholder:font-sans placeholder:tracking-normal placeholder:text-muted disabled:opacity-60"
                />
                {info && !result && (
                  <span className={`hidden shrink-0 items-center gap-1 text-xs sm:inline-flex ${info.ok ? "text-mint" : "text-muted"}`}>
                    {info.ok ? <CircleCheck className="h-3.5 w-3.5" /> : <Info className="h-3.5 w-3.5" />}
                    {info.text}
                  </span>
                )}
              </div>
              {result ? (
                <button
                  type="button"
                  onClick={reset}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-ink-hover"
                >
                  <RotateCcw className="h-4 w-4" />
                  New search
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!code || loading}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-mint px-5 py-2.5 text-sm font-semibold text-on-accent transition-opacity hover:opacity-90 disabled:opacity-40"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                  {loading ? "Searching" : "Search"}
                </button>
              )}
            </form>

            {error && (
              <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-danger">
                <CircleX className="h-4 w-4" />
                {error}
              </p>
            )}

            {!result && !loading && (
              <p className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted">
                Try:
                {[
                  { code: "195950639025", label: "on A1" },
                  { code: "5901234123457", label: "new product" },
                ].map((t) => (
                  <button
                    key={t.code}
                    type="button"
                    onClick={() => {
                      setCode(t.code);
                      search(t.code);
                    }}
                    className="rounded-full border border-border px-2.5 py-0.5 font-mono transition-colors hover:border-mint/40 hover:text-foreground"
                  >
                    {t.code} <span className="font-sans text-muted">· {t.label}</span>
                  </button>
                ))}
              </p>
            )}
          </section>

          {loading && (
            <div className="flex items-center gap-3 rounded-xl border border-dashed border-border px-5 py-6 text-sm text-muted">
              <Loader2 className="h-4 w-4 animate-spin text-mint" />
              Checking the A1 catalogue…
            </div>
          )}

          {result?.kind === "found" && (
            <FoundCard
              product={result.product}
              onAdd={() => {
                addSubmission({
                  ean: result.product.ean,
                  title: result.product.title,
                  brand: result.product.brand,
                  category: result.product.category,
                  status: "Already on A1",
                });
                router.push("/my-products?added=listing");
              }}
            />
          )}

          {result?.kind === "new" && (
            <NewProductForm
              ean={result.ean}
              onSubmit={(p) => {
                addSubmission(p);
                router.push("/my-products?added=review");
              }}
            />
          )}
        </div>

        {/* Right rail */}
        <aside className="space-y-4">
          <div className="flex gap-3 rounded-xl border border-mint/25 bg-mint-soft p-4">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-mint" />
            <p className="text-sm leading-relaxed text-foreground/90">
              A product you add stays hidden from shoppers, even with a listing on it, until our catalogue team approves it.
            </p>
          </div>

          <div className="rounded-xl border border-border bg-ink-raised p-4">
            <p className="text-sm font-semibold text-foreground">Track it in My products</p>
            <ol className="mt-3 space-y-3">
              <Step icon={Clock} tone="text-muted bg-ink-hover" title="Waiting for stock" body="Added, but you haven’t set stock yet." />
              <Step icon={Clock} tone="text-brass bg-brass-soft" title="Waiting for review" body="Our team checks details, usually within 2 working days." />
              <Step icon={PackageCheck} tone="text-mint bg-mint-soft" title="Approved" body="Live for shoppers with your listing on it." />
              <Step icon={XCircle} tone="text-danger bg-danger-soft" title="Declined" body="We’ll tell you why and what to fix." />
              <Step icon={Store} tone="text-mint bg-mint-soft" title="Already on A1" body="Matched to an existing product. Just add your listing." last />
            </ol>
          </div>
        </aside>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- */

function Step({ icon: Icon, tone, title, body, last }: { icon: LucideIcon; tone: string; title: string; body: string; last?: boolean }) {
  return (
    <li className="relative flex gap-3">
      {!last && <span className="absolute left-[13px] top-7 h-[calc(100%-4px)] w-px bg-border" aria-hidden />}
      <span className={`relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${tone}`}>
        <Icon className="h-3.5 w-3.5" />
      </span>
      <div>
        <p className="text-sm font-medium text-foreground">{title}</p>
        <p className="text-xs text-muted">{body}</p>
      </div>
    </li>
  );
}

function FoundCard({ product, onAdd }: { product: CatalogueProduct; onAdd: () => void }) {
  return (
    <section className="animate-fade-up overflow-hidden rounded-xl border border-mint/30 bg-ink-raised">
      <div className="flex items-center gap-2 bg-mint-soft px-5 py-2.5 text-sm font-medium text-mint">
        <CircleCheck className="h-4 w-4" />
        Already on A1. No review needed.
      </div>
      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
        <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-border bg-gradient-to-br from-mint/20 to-transparent text-sm font-bold text-foreground">
          {product.brand.slice(0, 2).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-foreground">{product.title}</p>
          <p className="mt-0.5 text-sm text-muted">
            {product.brand} · {product.category} · <span className="font-mono">EAN {product.ean}</span>
          </p>
          <p className="mt-2 text-xs text-muted">
            <b className="text-foreground">{product.offers} sellers</b> list this · best offer from{" "}
            <b className="text-foreground">{gbp(product.from)}</b>
          </p>
        </div>
        <button
          type="button"
          onClick={onAdd}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-mint px-4 py-2.5 text-sm font-semibold text-on-accent transition-opacity hover:opacity-90"
        >
          <PackagePlus className="h-4 w-4" />
          Add your listing
        </button>
      </div>
    </section>
  );
}

function NewProductForm({
  ean,
  onSubmit,
}: {
  ean: string;
  onSubmit: (p: { ean: string; title: string; brand: string; category: string; status: "Waiting for review" | "Waiting for stock" }) => void;
}) {
  const [title, setTitle] = useState("");
  const [brand, setBrand] = useState("");
  const [category, setCategory] = useState("");
  const [variant, setVariant] = useState("");
  const [description, setDescription] = useState("");
  const [hasStock, setHasStock] = useState(true);
  const ready = title.trim().length > 3 && brand.trim() && category;

  const input =
    "w-full rounded-lg border border-border bg-ink px-3 py-2 text-sm text-foreground outline-none transition-colors placeholder:text-muted focus:border-mint/60";

  return (
    <form
      className="animate-fade-up overflow-hidden rounded-xl border border-border bg-ink-raised"
      onSubmit={(e) => {
        e.preventDefault();
        if (!ready) return;
        onSubmit({
          ean,
          title: [title.trim(), variant.trim()].filter(Boolean).join(" - "),
          brand: brand.trim(),
          category,
          status: hasStock ? "Waiting for review" : "Waiting for stock",
        });
      }}
    >
      <div className="flex items-center gap-2 bg-brass-soft px-5 py-2.5 text-sm font-medium text-brass">
        <PackagePlus className="h-4 w-4" />
        Not on A1 yet. Add the details and we’ll review it.
      </div>

      <div className="grid gap-4 p-5 md:grid-cols-2">
        <Field label="Product title" required className="md:col-span-2">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Sony WH-CH720N Wireless Headphones" className={input} autoFocus />
        </Field>
        <Field label="Brand" required>
          <input value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="e.g. Sony" className={input} />
        </Field>
        <Field label="Category" required>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className={`${input} ${category ? "" : "text-muted"}`}>
            <option value="">Choose a category</option>
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field label="Colour / variant">
          <input value={variant} onChange={(e) => setVariant(e.target.value)} placeholder="e.g. Black, 128GB" className={input} />
        </Field>
        <Field label="Barcode">
          <input value={ean} readOnly className={`${input} font-mono text-muted`} />
        </Field>
        <Field label="Description" className="md:col-span-2">
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="Key specs shoppers should know"
            className={`${input} resize-y`}
          />
        </Field>
      </div>

      <div className="flex flex-col gap-3 border-t border-border px-5 py-3.5 sm:flex-row sm:items-center">
        <Switch checked={hasStock} onChange={setHasStock} label="I have stock ready to sell" />
        <button
          type="submit"
          disabled={!ready}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-mint px-4 py-2 text-sm font-semibold text-on-accent transition-opacity hover:opacity-90 disabled:opacity-35 sm:ml-auto"
        >
          Send for review
        </button>
      </div>
    </form>
  );
}

function Field({ label, required, className = "", children }: { label: string; required?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <label className={`block space-y-1.5 ${className}`}>
      <span className="text-xs text-muted">
        {label}
        {required && <span className="text-danger"> *</span>}
      </span>
      {children}
    </label>
  );
}
