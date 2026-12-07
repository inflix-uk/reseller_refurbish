"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ChevronDown,
  Ban,
  Box,
  Copy,
  ExternalLink,
  Flag,
  History,
  Info,
  Power,
  Minus,
  MoreHorizontal,
  Plus,
  Rocket,
  Store,
  TrendingDown,
  X,
  Zap,
} from "lucide-react";
import {
  COMMISSION,
  FIXED_FEE,
  gbp,
  marginPct,
  payout,
  statusOf,
  type Listing,
} from "@/lib/listings-data";
import { STATUS_META, ProductThumb, Switch, marginTone } from "@/components/listings-shared";

type Draft = Pick<Listing, "price" | "stock" | "sku" | "adBoost" | "adBoostDefault">;

const round2 = (n: number) => Math.round(n * 100) / 100;

export function ListingDrawer({
  listing,
  onClose,
  onSave,
}: {
  listing: Listing;
  onClose: () => void;
  onSave: (patch: Partial<Listing>) => void;
}) {
  const initial: Draft = {
    price: listing.price,
    stock: listing.stock,
    sku: listing.sku,
    adBoost: listing.adBoost,
    adBoostDefault: listing.adBoostDefault,
  };
  const [draft, setDraft] = useState<Draft>(initial);
  const [priceText, setPriceText] = useState(listing.price.toFixed(2));
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [showHistory, setShowHistory] = useState(true);
  const stockRef = useRef<HTMLInputElement>(null);
  const historyRef = useRef<HTMLElement>(null);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  const setPrice = (p: number) => {
    const v = round2(Math.max(0, p));
    set("price", v);
    setPriceText(v.toFixed(2));
  };

  const changes = (Object.keys(initial) as (keyof Draft)[]).filter(
    (k) => draft[k] !== initial[k],
  ).length;

  const status = statusOf({ ...listing, ...draft });
  const meta = STATUS_META[status];
  const boost = draft.adBoostDefault ? 0 : draft.adBoost;
  const boostCost = (draft.price * boost) / 100;
  const net = payout(draft.price) - boostCost;
  const profit = net - listing.cost;
  const margin = marginPct(draft.price, listing.cost + boostCost);

  // Close on Escape, lock page scroll while open.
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

  const save = () => {
    onSave(draft);
    onClose();
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={listing.title}>
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="drawer-scrim absolute inset-0 bg-black/55 backdrop-blur-[2px]"
      />

      <aside className="drawer-panel relative flex h-full w-full max-w-[560px] flex-col border-l border-border bg-ink shadow-[-24px_0_60px_-20px_rgba(0,0,0,0.6)]">
        {/* Header */}
        <header className="flex items-start gap-3 border-b border-border px-5 py-4">
          <ProductThumb listing={listing} size="lg" />
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-semibold leading-snug text-foreground">{listing.title}</h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
              <span className="rounded-md bg-ink-hover px-1.5 py-0.5 font-medium text-foreground">
                {listing.grade}
              </span>
              <button
                type="button"
                onClick={() => navigator.clipboard?.writeText(listing.sku)}
                className="inline-flex items-center gap-1 font-mono transition-colors hover:text-foreground"
                title="Copy SKU"
              >
                {listing.sku}
                <Copy className="h-3 w-3" />
              </button>
              <span className="font-mono">EAN {listing.ean}</span>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <Switch
              checked={listing.active}
              onChange={(v) => onSave({ active: v })}
              label={listing.active ? "Active" : "Paused"}
            />
            <MoreMenu
              active={listing.active}
              onToggleActive={() => onSave({ active: !listing.active })}
              onHistory={() => {
                setShowHistory(true);
                requestAnimationFrame(() =>
                  historyRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
                );
              }}
            />
            <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-2 text-muted transition-colors hover:bg-ink-hover hover:text-foreground">
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          {/* Visibility + price ladder */}
          <section className={`overflow-hidden rounded-xl border ${meta.border} bg-ink-raised`}>
            <div className={`flex items-center gap-2 px-4 py-3 ${meta.soft}`}>
              <meta.icon className={`h-4 w-4 ${meta.text}`} />
              <p className={`text-sm font-semibold ${meta.text}`}>{meta.label}</p>
              <p className="truncate text-sm text-muted">· {meta.hint(listing, draft.price)}</p>
            </div>

            <PriceLadder listing={listing} price={draft.price} tone={meta.dot} />

            <Suggestions
              listing={listing}
              draft={draft}
              status={status}
              onPrice={setPrice}
              onBoost={(v) => setDraft((d) => ({ ...d, adBoost: v, adBoostDefault: false }))}
              onAddStock={() => stockRef.current?.focus()}
            />
          </section>

          {/* Price & stock */}
          <section className="space-y-3">
            <SectionTitle>Price & stock</SectionTitle>
            <div className="grid grid-cols-[1fr_120px] gap-3">
              <Field label="Your price" hint="Includes VAT. Buyers see this price.">
                <div className="flex items-stretch overflow-hidden rounded-lg border border-border bg-ink-raised focus-within:border-mint/60">
                  <button type="button" onClick={() => setPrice(draft.price - 1)} aria-label="Lower price by £1" className="px-3 text-muted transition-colors hover:bg-ink-hover hover:text-foreground">
                    <Minus className="h-4 w-4" />
                  </button>
                  <div className="flex flex-1 items-center gap-1 border-x border-border px-3">
                    <span className="text-muted">£</span>
                    <input
                      inputMode="decimal"
                      value={priceText}
                      onChange={(e) => {
                        setPriceText(e.target.value);
                        const n = parseFloat(e.target.value);
                        if (!Number.isNaN(n)) set("price", round2(n));
                      }}
                      onBlur={() => setPriceText(draft.price.toFixed(2))}
                      className="w-full bg-transparent py-2 text-sm font-semibold tabular-nums text-foreground outline-none"
                    />
                  </div>
                  <button type="button" onClick={() => setPrice(draft.price + 1)} aria-label="Raise price by £1" className="px-3 text-muted transition-colors hover:bg-ink-hover hover:text-foreground">
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </Field>
              <Field label="Stock">
                <input
                  ref={stockRef}
                  type="number"
                  min={0}
                  value={draft.stock}
                  onChange={(e) => set("stock", Math.max(0, Number(e.target.value) || 0))}
                  className={`w-full rounded-lg border bg-ink-raised px-3 py-2 text-sm font-semibold tabular-nums outline-none focus:border-mint/60 ${
                    draft.stock === 0 ? "border-danger/50 text-danger" : "border-border text-foreground"
                  }`}
                />
              </Field>
            </div>

            {/* You receive */}
            <div className="rounded-xl border border-border bg-ink-raised">
              <button
                type="button"
                onClick={() => setShowBreakdown((v) => !v)}
                aria-expanded={showBreakdown}
                className="flex w-full items-center gap-2 px-4 py-3 text-left"
              >
                <ChevronDown className={`h-4 w-4 text-muted transition-transform ${showBreakdown ? "" : "-rotate-90"}`} />
                <span className="text-sm font-medium text-foreground">You receive</span>
                <span className={`ml-2 rounded-full px-2 py-0.5 text-[11px] font-medium ${marginTone(margin).chip}`}>
                  {margin.toFixed(0)}% margin
                </span>
                <span className="ml-auto text-lg font-semibold tabular-nums text-foreground">{gbp(net)}</span>
              </button>
              {showBreakdown && (
                <dl className="space-y-1.5 border-t border-border px-4 py-3 text-sm">
                  <Row label="Your price" value={gbp(draft.price)} />
                  <Row label={`Commission (${COMMISSION * 100}%)`} value={`− ${gbp(draft.price * COMMISSION)}`} muted />
                  <Row label="Fixed fee" value={`− ${gbp(FIXED_FEE)}`} muted />
                  {boost > 0 && <Row label={`AdBoost (${boost}%)`} value={`− ${gbp(boostCost)}`} muted />}
                  <div className="my-1 border-t border-dashed border-border" />
                  <Row label="Payout" value={gbp(net)} strong />
                  <Row label="Unit cost" value={`− ${gbp(listing.cost)}`} muted />
                  <Row label="Profit per sale" value={gbp(profit)} strong tone={profit < 0 ? "text-danger" : "text-mint"} />
                </dl>
              )}
            </div>

            <Field label="Your SKU (optional)">
              <input
                value={draft.sku}
                onChange={(e) => set("sku", e.target.value)}
                className="w-full rounded-lg border border-border bg-ink-raised px-3 py-2 font-mono text-sm text-foreground outline-none focus:border-mint/60"
              />
            </Field>
          </section>

          {/* Market */}
          <section className="space-y-3">
            <SectionTitle hint="Shops we compare your price against.">Shops checked</SectionTitle>
            <div className="flex items-start gap-3 rounded-xl border border-dashed border-border px-4 py-3">
              <Store className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
              <p className="text-sm text-muted">{listing.shopsNote}</p>
            </div>
          </section>

          {/* Price history */}
          <section ref={historyRef} className="scroll-mt-4 space-y-3">
            <button
              type="button"
              onClick={() => setShowHistory((v) => !v)}
              aria-expanded={showHistory}
              className="flex w-full items-center gap-2 text-left"
            >
              <ChevronDown className={`h-4 w-4 text-muted transition-transform ${showHistory ? "" : "-rotate-90"}`} />
              <SectionTitle>Price history</SectionTitle>
              <span className="ml-auto text-xs text-muted">Last 8 weeks</span>
            </button>
            {showHistory && (
              <PriceHistory history={listing.history} current={draft.price} winning={listing.winningPrice} />
            )}
          </section>

          {/* AdBoost */}
          <section className="space-y-3 rounded-xl border border-border bg-ink-raised p-4">
            <div className="flex items-center gap-2">
              <Rocket className="h-4 w-4 text-brass" />
              <SectionTitle hint="Pay a % of the sale only when an AdBoosted offer sells.">AdBoost</SectionTitle>
              <span className="ml-auto text-sm text-muted">
                {boost === 0 ? (
                  "Off · no charge on a sale"
                ) : (
                  <>
                    <span className="font-semibold text-brass">{boost}%</span> · {gbp(boostCost)} a sale
                  </>
                )}
              </span>
            </div>

            <div className={draft.adBoostDefault ? "pointer-events-none opacity-40" : ""}>
              <input
                type="range"
                min={0}
                max={20}
                step={1}
                value={boost}
                onChange={(e) => set("adBoost", Number(e.target.value))}
                aria-label="AdBoost percentage"
                className="boost-range w-full"
                style={{ ["--fill" as string]: `${(boost / 20) * 100}%` }}
              />
              <div className="mt-1 flex justify-between text-[11px] text-muted">
                <span>Off</span>
                <span>5%</span>
                <span>10%</span>
                <span>15%</span>
                <span>20%</span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
              <Switch
                checked={draft.adBoostDefault}
                onChange={(v) => set("adBoostDefault", v)}
                label="Use account default"
              />
              <a href="/adboost" className="inline-flex items-center gap-1 text-xs font-medium text-mint hover:underline">
                Dedicated campaign <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </section>
        </div>

        {/* Footer */}
        <footer className="flex items-center gap-3 border-t border-border bg-ink-raised px-5 py-3">
          <p className="text-sm text-muted">
            {changes === 0 ? (
              "No changes"
            ) : (
              <>
                <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-brass align-middle" />
                {changes} unsaved change{changes === 1 ? "" : "s"}
              </>
            )}
          </p>
          <div className="ml-auto flex items-center gap-2">
            {changes > 0 && (
              <button
                type="button"
                onClick={() => {
                  setDraft(initial);
                  setPriceText(initial.price.toFixed(2));
                }}
                className="rounded-lg px-3 py-2 text-sm text-muted transition-colors hover:bg-ink-hover hover:text-foreground"
              >
                Discard
              </button>
            )}
            <button
              type="button"
              disabled={changes === 0}
              onClick={save}
              className="rounded-lg bg-mint px-4 py-2 text-sm font-semibold text-on-accent transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-35"
            >
              Save changes
            </button>
          </div>
        </footer>
      </aside>
    </div>,
    document.body,
  );
}

/* ---------------------------------------------------------------- */

function MoreMenu({
  active,
  onToggleActive,
  onHistory,
}: {
  active: boolean;
  onToggleActive: () => void;
  onHistory: () => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    // Capture phase so Escape closes the menu without also closing the drawer.
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopImmediatePropagation();
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [open]);

  const run = (fn?: () => void) => () => {
    setOpen(false);
    fn?.();
  };

  const item =
    "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors";

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label="More actions"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`rounded-lg p-2 transition-colors hover:bg-ink-hover hover:text-foreground ${
          open ? "bg-ink-hover text-foreground" : "text-muted"
        }`}
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>

      {open && (
        <div
          role="menu"
          className="menu-pop absolute right-0 top-full z-20 mt-1.5 w-56 rounded-xl border border-border bg-ink-raised p-1.5 shadow-[0_18px_40px_-12px_rgba(0,0,0,0.6)]"
        >
          <a role="menuitem" href="#" target="_blank" rel="noreferrer" onClick={run()} className={`${item} text-foreground hover:bg-ink-hover`}>
            <ExternalLink className="h-4 w-4 text-muted" />
            View on website
          </a>
          <a role="menuitem" href="/products" onClick={run()} className={`${item} text-foreground hover:bg-ink-hover`}>
            <Box className="h-4 w-4 text-muted" />
            View product
          </a>
          <button role="menuitem" type="button" onClick={run(onHistory)} className={`${item} text-foreground hover:bg-ink-hover`}>
            <History className="h-4 w-4 text-muted" />
            History
          </button>
          <a role="menuitem" href="/report-issues" onClick={run()} className={`${item} text-foreground hover:bg-ink-hover`}>
            <Flag className="h-4 w-4 text-muted" />
            Report issue
          </a>
          <div className="my-1.5 border-t border-border" />
          {active ? (
            <button role="menuitem" type="button" onClick={run(onToggleActive)} className={`${item} text-danger hover:bg-danger-soft`}>
              <Ban className="h-4 w-4" />
              Deactivate
            </button>
          ) : (
            <button role="menuitem" type="button" onClick={run(onToggleActive)} className={`${item} text-mint hover:bg-mint-soft`}>
              <Power className="h-4 w-4" />
              Activate
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function PriceLadder({ listing, price, tone }: { listing: Listing; price: number; tone: string }) {
  const points = [...listing.competitors, price, listing.priceCap];
  const lo = Math.min(...points);
  const hi = Math.max(...points);
  const pad = (hi - lo || hi * 0.05) * 0.08;
  const min = lo - pad;
  const max = hi + pad;
  const pct = (v: number) => ((v - min) / (max - min)) * 100;
  const pos = (v: number) => `${pct(v)}%`;
  const youPct = pct(price);
  // Keep the "You" bubble inside the card near either edge.
  const bubbleAlign =
    youPct < 18 ? "left-0 -translate-x-1" : youPct > 82 ? "right-0 translate-x-1" : "left-1/2 -translate-x-1/2";

  return (
    <div className="px-5 pb-4 pt-10">
      <div className="relative h-4">
        {/* track */}
        <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-ink-hover" />
        {/* featurable zone: up to the best offer */}
        <div
          className="absolute left-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-mint/35"
          style={{ width: pos(listing.winningPrice) }}
        />
        {/* price cap */}
        <div
          className="absolute -top-1.5 -bottom-1.5 border-l-2 border-dashed border-brass/70"
          style={{ left: pos(listing.priceCap) }}
          title={`Feature cap ${gbp(listing.priceCap)}`}
        />
        {/* competitors */}
        {listing.competitors.map((c, i) => (
          <span
            key={i}
            title={`Competitor ${gbp(c)}`}
            className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-ink-raised ${
              c === listing.winningPrice ? "h-3 w-3 bg-foreground" : "h-2 w-2 bg-muted/70"
            }`}
            style={{ left: pos(c) }}
          />
        ))}
        {/* you */}
        <div
          className="absolute top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 transition-[left] duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
          style={{ left: pos(price) }}
        >
          <span className={`block h-4 w-4 rounded-full ring-4 ring-ink-raised ${tone}`} />
          <span
            className={`absolute bottom-full mb-2 whitespace-nowrap rounded-md bg-foreground px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-background ${bubbleAlign}`}
          >
            You {gbp(price)}
          </span>
        </div>
      </div>

      {/* legend */}
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-foreground" />
          Best offer <b className="font-semibold tabular-nums text-foreground">{gbp(listing.winningPrice)}</b>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-muted/70" />
          {listing.competitors.length - 1} other seller{listing.competitors.length === 2 ? "" : "s"}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 border-l-2 border-dashed border-brass/70" />
          Feature cap <b className="font-semibold tabular-nums text-brass">{gbp(listing.priceCap)}</b>
        </span>
      </div>
    </div>
  );
}

function Suggestions({
  listing,
  draft,
  status,
  onPrice,
  onBoost,
  onAddStock,
}: {
  listing: Listing;
  draft: Draft;
  status: ReturnType<typeof statusOf>;
  onPrice: (p: number) => void;
  onBoost: (v: number) => void;
  onAddStock: () => void;
}) {
  const items: Array<{ key: string; cta: string; text: React.ReactNode; onClick: () => void; primary?: boolean }> = [];

  if (status === "outbid" || status === "held") {
    const target = status === "outbid" ? listing.winningPrice : listing.priceCap;
    const loss = payout(draft.price) - payout(target);
    items.push({
      key: "price",
      cta: `Set ${gbp(target)}`,
      primary: true,
      text: (
        <>
          <span className="font-medium text-foreground">Best move</span> · {gbp(loss)} less a sale
          {status === "outbid" && target <= listing.priceCap ? ", wins the buy box" : ", back under the cap"}
        </>
      ),
      onClick: () => onPrice(target),
    });
  }
  if (status === "outbid") {
    items.push({
      key: "boost",
      cta: "Boost 5%",
      text: (
        <>
          Keep your price, rank higher · {gbp(draft.price * 0.05)} a sale
        </>
      ),
      onClick: () => onBoost(5),
    });
  }
  if (status === "oos") {
    items.push({
      key: "stock",
      cta: "Add stock",
      primary: true,
      text: <>{listing.visitors} people viewed this listing this week</>,
      onClick: onAddStock,
    });
  }
  const boosted = !draft.adBoostDefault && draft.adBoost > 0;
  if (status === "featured" && !boosted) {
    items.push({
      key: "ok",
      cta: "Boost 3%",
      text: <>You hold the buy box. Boost to appear in more search results.</>,
      onClick: () => onBoost(3),
    });
  }

  if (status === "featured" && boosted) {
    return (
      <div className="flex items-center gap-3 border-t border-border px-4 py-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brass-soft text-brass">
          <Rocket className="h-4 w-4" />
        </span>
        <p className="min-w-0 flex-1 text-xs text-muted">
          <span className="font-semibold text-foreground">Boosted at {draft.adBoost}%</span> ·{" "}
          {gbp((draft.price * draft.adBoost) / 100)} a sale. You hold the buy box.
        </p>
        <button
          type="button"
          onClick={() => onBoost(0)}
          className="shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted transition-colors hover:bg-ink-hover hover:text-foreground"
        >
          Turn off
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2 border-t border-border px-4 py-3">
      {items.map((s) => (
        <div key={s.key} className="flex items-center gap-3">
          <button
            type="button"
            onClick={s.onClick}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition-opacity hover:opacity-90 ${
              s.primary ? "bg-mint text-on-accent" : "border border-border bg-ink text-foreground hover:bg-ink-hover"
            }`}
          >
            {s.key === "price" ? <TrendingDown className="h-3.5 w-3.5" /> : <Zap className="h-3.5 w-3.5" />}
            {s.cta}
          </button>
          <p className="min-w-0 text-xs text-muted">{s.text}</p>
        </div>
      ))}
    </div>
  );
}

function PriceHistory({ history, current, winning }: { history: number[]; current: number; winning: number }) {
  const data = [...history.slice(0, -1), current];
  const W = 480;
  const H = 96;
  const all = [...data, winning];
  const lo = Math.min(...all) * 0.995;
  const hi = Math.max(...all) * 1.005;
  const x = (i: number) => (i / (data.length - 1)) * W;
  const y = (v: number) => H - ((v - lo) / (hi - lo || 1)) * H;
  const line = data.map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const area = `${line} L${W},${H} L0,${H} Z`;
  const change = current - history[0];

  return (
    <div className="rounded-xl border border-border bg-ink-raised p-4">
      <div className="mb-3 flex items-baseline gap-2">
        <span className="text-lg font-semibold tabular-nums text-foreground">{gbp(current)}</span>
        <span className={`text-xs font-medium ${change <= 0 ? "text-mint" : "text-brass"}`}>
          {change <= 0 ? "▼" : "▲"} {gbp(Math.abs(change))} since 8 weeks ago
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-24 w-full overflow-visible" preserveAspectRatio="none" aria-hidden>
        <defs>
          <linearGradient id="hist-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--mint)" stopOpacity="0.28" />
            <stop offset="100%" stopColor="var(--mint)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <line x1="0" x2={W} y1={y(winning)} y2={y(winning)} stroke="var(--muted)" strokeDasharray="4 4" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <path d={area} fill="url(#hist-fill)" />
        <path d={line} fill="none" stroke="var(--mint)" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      </svg>
      <div className="mt-2 flex items-center gap-4 text-[11px] text-muted">
        <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-3 bg-mint" /> Your price</span>
        <span className="inline-flex items-center gap-1.5"><span className="w-3 border-t border-dashed border-muted" /> Best offer today</span>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- */

function SectionTitle({ children, hint }: { children: React.ReactNode; hint?: string }) {
  return (
    <h3 className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
      {children}
      {hint && (
        <span title={hint} className="text-muted">
          <Info className="h-3.5 w-3.5" />
        </span>
      )}
    </h3>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="inline-flex items-center gap-1 text-xs text-muted">
        {label}
        {hint && (
          <span title={hint}>
            <Info className="h-3 w-3" />
          </span>
        )}
      </span>
      {children}
    </label>
  );
}

function Row({ label, value, muted, strong, tone }: { label: string; value: string; muted?: boolean; strong?: boolean; tone?: string }) {
  return (
    <div className="flex items-center justify-between">
      <dt className={muted ? "text-muted" : "text-foreground"}>{label}</dt>
      <dd className={`tabular-nums ${strong ? "font-semibold" : ""} ${tone ?? (muted ? "text-muted" : "text-foreground")}`}>{value}</dd>
    </div>
  );
}
