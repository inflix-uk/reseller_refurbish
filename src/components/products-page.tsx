"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  Plus,
  Search,
  Sparkles,
  TrendingUp,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  CATALOGUE_TOTAL,
  bestThisMonth,
  bestThisWeek,
  newThisWeek,
  products,
  type CatalogueItem,
} from "@/lib/products-data";
import { CreateListingModal } from "@/components/create-listing-modal";

const gbp = (n: number) => `£${n.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const byId = (ids: string[]) => ids.map((id) => products.find((p) => p.id === id)!).filter(Boolean);

export function ProductsPageView() {
  const [query, setQuery] = useState("");
  const [listed, setListed] = useState<Record<string, number>>({});
  const [creating, setCreating] = useState<CatalogueItem | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    return products.filter((p) => [p.title, p.brand, p.ean].some((v) => v.toLowerCase().includes(q)));
  }, [query]);

  const isListed = (p: CatalogueItem) => p.yourPrice != null;
  const withPrice = (p: CatalogueItem) => (p.id in listed ? { ...p, yourPrice: listed[p.id] } : p);
  const create = (p: CatalogueItem) => setCreating(p);

  const cardProps = { isListed, onCreate: create };

  return (
    <div className="animate-fade-up w-full space-y-8 px-6 py-8 lg:px-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">Products</h1>
          <p className="mt-1 text-sm text-muted">Browse the catalogue and create listings</p>
        </div>
        <Link
          href="/my-products/add"
          className="inline-flex items-center gap-2 self-start rounded-lg bg-mint px-3.5 py-2 text-sm font-semibold text-on-accent shadow-[0_8px_20px_-8px_var(--mint)] transition-opacity hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          Add product
        </Link>
      </header>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <label className="flex w-full items-center gap-2 rounded-lg border border-border bg-ink px-3 py-2.5 text-sm text-muted transition-colors focus-within:border-mint/50 sm:w-[440px]">
          <Search className="h-4 w-4 shrink-0" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products or EAN"
            className="w-full bg-transparent text-foreground outline-none placeholder:text-muted"
          />
          {query && (
            <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="hover:text-foreground">
              <X className="h-4 w-4" />
            </button>
          )}
        </label>
        <p className="text-sm text-muted">
          <b className="font-semibold tabular-nums text-foreground">
            {(results ? results.length : CATALOGUE_TOTAL).toLocaleString("en-GB")}
          </b>{" "}
          {results ? "results" : "products"}
        </p>
      </div>

      {results ? (
        results.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border px-6 py-16 text-center">
            <Search className="mx-auto h-6 w-6 text-muted" />
            <p className="mt-3 font-medium text-foreground">No products match “{query}”</p>
            <p className="mt-1 text-sm text-muted">Not in the catalogue yet? Add it and we’ll review it.</p>
            <Link href="/my-products/add" className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-mint hover:underline">
              Add a new product <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4">
            {results.map((p) => (
              <ProductCard key={p.id} p={withPrice(p)} {...cardProps} />
            ))}
          </div>
        )
      ) : (
        <>
          <Rail title="Best sellers this week" icon={Flame} items={byId(bestThisWeek).map(withPrice)} rank {...cardProps} />
          <Rail title="Best sellers this month" icon={TrendingUp} items={byId(bestThisMonth).map(withPrice)} rank {...cardProps} />
          <Rail title="New in the catalogue" icon={Sparkles} items={byId(newThisWeek).map(withPrice)} {...cardProps} />
        </>
      )}

      {creating && (
        <CreateListingModal
          product={{ title: creating.title, sku: `A1T-${creating.ean.slice(-8)}`, bestPrice: creating.bestPrice }}
          onClose={() => setCreating(null)}
          onCreate={(l) => {
            setListed((s) => ({ ...s, [creating.id]: l.price }));
            setToast(`${l.grade} listing created for ${creating.title} at ${gbp(l.price)}`);
            setCreating(null);
          }}
        />
      )}

      {toast &&
        createPortal(
          <div
            role="status"
            className="animate-fade-up fixed bottom-6 left-1/2 z-50 flex max-w-[90vw] -translate-x-1/2 items-center gap-2 rounded-full border border-border bg-ink-raised px-4 py-2.5 text-sm text-foreground shadow-[0_18px_50px_-12px_rgba(0,0,0,0.6)]"
          >
            <Check className="h-4 w-4 shrink-0 text-mint" />
            <span className="truncate">{toast}</span>
            <Link href="/listings" className="shrink-0 font-medium text-mint hover:underline">
              Open
            </Link>
          </div>,
          document.body,
        )}
    </div>
  );
}

/* ---------------------------------------------------------------- */

type CardProps = { isListed: (p: CatalogueItem) => boolean; onCreate: (p: CatalogueItem) => void };

function Rail({
  title,
  icon: Icon,
  items,
  rank,
  ...card
}: { title: string; icon: LucideIcon; items: CatalogueItem[]; rank?: boolean } & CardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { edges, thumbRef, dragging, scroll, handlers } = useSmoothRail(ref);

  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="inline-flex items-center gap-2 text-base font-semibold text-foreground">
          <Icon className="h-4 w-4 text-brass" />
          {title}
        </h2>
        <div className="flex gap-1">
          <ArrowBtn disabled={edges.start} onClick={() => scroll(-1)} label="Scroll left">
            <ChevronLeft className="h-4 w-4" />
          </ArrowBtn>
          <ArrowBtn disabled={edges.end} onClick={() => scroll(1)} label="Scroll right">
            <ChevronRight className="h-4 w-4" />
          </ArrowBtn>
        </div>
      </div>

      <div className="relative">
        <div
          ref={ref}
          {...handlers}
          tabIndex={0}
          aria-label={`${title}, use arrow keys to scroll`}
          className={`no-scrollbar flex gap-4 overflow-x-auto overscroll-x-contain pb-1 outline-none focus-visible:ring-2 focus-visible:ring-mint/40 ${
            dragging ? "cursor-grabbing select-none [&_*]:pointer-events-none" : "cursor-grab"
          }`}
        >
          {items.map((p, i) => (
            <div key={p.id} data-rail-item className="w-[228px] shrink-0">
              <ProductCard p={p} rank={rank ? i + 1 : undefined} {...card} />
            </div>
          ))}
        </div>
        {/* edge fades */}
        <div
          aria-hidden
          className={`pointer-events-none absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-background to-transparent transition-opacity ${edges.start ? "opacity-0" : "opacity-100"}`}
        />
        <div
          aria-hidden
          className={`pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-background to-transparent transition-opacity ${edges.end ? "opacity-0" : "opacity-100"}`}
        />
      </div>

      {/* progress */}
      <div className={`mt-3 h-1 overflow-hidden rounded-full bg-ink-hover transition-opacity ${edges.start && edges.end ? "opacity-0" : ""}`} aria-hidden>
        <div ref={thumbRef} className="h-full rounded-full bg-mint/70 will-change-transform" style={{ width: "30%" }} />
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- */

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * Smooth horizontal rail on top of native scrolling (so trackpads and touch keep
 * working): eased arrow steps, mouse drag with momentum, a gentle settle onto
 * the nearest card, and a progress thumb that's updated without re-rendering.
 */
function useSmoothRail(ref: React.RefObject<HTMLDivElement | null>) {
  const thumbRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const [dragging, setDragging] = useState(false);
  const anim = useRef(0);
  const animating = useRef(false);
  const idle = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const drag = useRef<{ x: number; left: number; lastX: number; lastT: number; v: number; moved: boolean } | null>(null);

  const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const step = () => {
    const el = ref.current;
    const first = el?.querySelector<HTMLElement>("[data-rail-item]");
    if (!el || !first) return 244;
    const gap = parseFloat(getComputedStyle(el).columnGap || "16") || 16;
    return first.offsetWidth + gap;
  };
  const maxLeft = () => (ref.current ? ref.current.scrollWidth - ref.current.clientWidth : 0);
  const nearest = (x: number) => Math.max(0, Math.min(maxLeft(), Math.round(x / step()) * step()));

  const paint = () => {
    const el = ref.current;
    if (!el) return;
    const max = maxLeft();
    const ratio = el.scrollWidth ? el.clientWidth / el.scrollWidth : 1;
    const progress = max > 0 ? el.scrollLeft / max : 0;
    if (thumbRef.current) {
      thumbRef.current.style.width = `${Math.max(12, ratio * 100)}%`;
      thumbRef.current.style.transform = `translateX(${progress * ((1 - Math.max(0.12, ratio)) / Math.max(0.12, ratio)) * 100}%)`;
    }
    const start = el.scrollLeft < 4;
    const end = el.scrollLeft >= max - 4;
    setEdges((e) => (e.start === start && e.end === end ? e : { start, end }));
  };

  const animateTo = (target: number) => {
    const el = ref.current;
    if (!el) return;
    cancelAnimationFrame(anim.current);
    target = Math.max(0, Math.min(maxLeft(), target));
    const from = el.scrollLeft;
    const dist = target - from;
    if (Math.abs(dist) < 1) return;
    if (reduced()) {
      el.scrollLeft = target;
      return;
    }
    const duration = Math.min(750, Math.max(380, Math.abs(dist) * 0.55));
    const t0 = performance.now();
    animating.current = true;
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / duration);
      el.scrollLeft = from + dist * easeOutCubic(t);
      if (t < 1) anim.current = requestAnimationFrame(tick);
      else animating.current = false;
    };
    anim.current = requestAnimationFrame(tick);
  };

  const scroll = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    const s = step();
    const perView = Math.max(1, Math.floor(el.clientWidth / s));
    animateTo(nearest(el.scrollLeft) + dir * perView * s);
  };

  useEffect(() => {
    paint();
    window.addEventListener("resize", paint);
    return () => {
      window.removeEventListener("resize", paint);
      cancelAnimationFrame(anim.current);
      clearTimeout(idle.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlers = {
    onScroll: () => {
      paint();
      // After a trackpad/touch scroll comes to rest, ease onto the nearest card.
      clearTimeout(idle.current);
      if (animating.current || drag.current) return;
      idle.current = setTimeout(() => {
        const el = ref.current;
        if (el && !animating.current && !drag.current) animateTo(nearest(el.scrollLeft));
      }, 160);
    },
    onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.pointerType !== "mouse" || e.button !== 0 || !ref.current) return;
      cancelAnimationFrame(anim.current);
      animating.current = false;
      drag.current = { x: e.clientX, left: ref.current.scrollLeft, lastX: e.clientX, lastT: performance.now(), v: 0, moved: false };
    },
    onPointerMove: (e: React.PointerEvent<HTMLDivElement>) => {
      const d = drag.current;
      const el = ref.current;
      if (!d || !el) return;
      const dx = e.clientX - d.x;
      if (!d.moved && Math.abs(dx) > 5) {
        d.moved = true;
        setDragging(true);
        el.setPointerCapture(e.pointerId);
      }
      if (!d.moved) return;
      el.scrollLeft = d.left - dx;
      const now = performance.now();
      const dt = Math.max(1, now - d.lastT);
      d.v = 0.8 * ((e.clientX - d.lastX) / dt) + 0.2 * d.v; // px per ms, smoothed
      d.lastX = e.clientX;
      d.lastT = now;
    },
    onPointerUp: (e: React.PointerEvent<HTMLDivElement>) => {
      const d = drag.current;
      const el = ref.current;
      drag.current = null;
      if (!d || !el || !d.moved) return;
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
      setDragging(false);
      // Swallow the click that ends a drag so cards don't open.
      const block = (ev: MouseEvent) => {
        ev.stopPropagation();
        ev.preventDefault();
      };
      el.addEventListener("click", block, { capture: true, once: true });
      setTimeout(() => el.removeEventListener("click", block, { capture: true }), 100);
      animateTo(nearest(el.scrollLeft - d.v * 260)); // momentum, then settle
    },
    onPointerCancel: () => {
      drag.current = null;
      setDragging(false);
    },
    onDragStart: (e: React.DragEvent) => e.preventDefault(),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        scroll(e.key === "ArrowRight" ? 1 : -1);
      }
    },
  };

  return { edges, thumbRef, dragging, scroll, handlers };
}

function ArrowBtn({ disabled, onClick, label, children }: { disabled: boolean; onClick: () => void; label: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-label={label}
      className="rounded-lg border border-border p-1.5 text-muted transition-colors hover:bg-ink-hover hover:text-foreground disabled:opacity-30 disabled:hover:bg-transparent"
    >
      {children}
    </button>
  );
}

function ProductCard({ p, rank, isListed, onCreate }: { p: CatalogueItem; rank?: number } & CardProps) {
  const listed = isListed(p);
  const winning = p.yourPrice != null && p.yourPrice <= p.bestPrice;

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-ink-raised transition-all duration-200 hover:-translate-y-0.5 hover:border-foreground/15 hover:shadow-[0_16px_40px_-20px_rgba(0,0,0,0.7)]">
      <Link href={`/products/${p.id}`} className="relative block" aria-label={`View ${p.title}`}>
        <DeviceArt p={p} />
        {rank && (
          <span className="absolute left-2.5 top-2.5 flex h-6 min-w-6 items-center justify-center rounded-md bg-ink/80 px-1.5 text-xs font-bold tabular-nums text-foreground backdrop-blur">
            #{rank}
          </span>
        )}
        <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-ink/80 px-2 py-0.5 text-[11px] text-foreground backdrop-blur">
          <Users className="h-3 w-3 text-muted" />
          {p.sellers} seller{p.sellers === 1 ? "" : "s"}
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-3.5">
        <Link
          href={`/products/${p.id}`}
          className="line-clamp-2 min-h-10 text-sm font-semibold leading-5 text-foreground transition-colors hover:text-mint"
          title={p.title}
        >
          {p.title}
        </Link>
        <p className="mt-1 text-xs text-muted">{p.brand}</p>
        <p className="mt-0.5 font-mono text-[11px] text-muted">EAN {p.ean}</p>

        <div className="mt-auto pt-3">
          {listed ? (
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-mint-soft px-2 py-0.5 text-[11px] font-semibold text-mint">
                <Check className="h-3 w-3" />
                Listed
              </span>
              {p.yourPrice != null ? (
                <span className="text-sm font-semibold tabular-nums text-foreground" title={winning ? "You have the best price" : `Best offer ${gbp(p.bestPrice)}`}>
                  {gbp(p.yourPrice)}
                  {!winning && <span className="ml-1 text-[10px] font-medium text-brass">▲</span>}
                </span>
              ) : (
                <span className="text-xs text-muted">Set a price</span>
              )}
              <Link href="/listings" className="ml-auto inline-flex items-center gap-0.5 text-xs font-medium text-mint hover:underline">
                View <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-xs text-muted">
                Best offer <b className="tabular-nums text-foreground">{gbp(p.bestPrice)}</b>
              </p>
              <button
                type="button"
                onClick={() => onCreate(p)}
                className="w-full rounded-lg border border-mint/40 bg-mint-soft py-2 text-sm font-semibold text-mint transition-colors hover:bg-mint hover:text-on-accent"
              >
                Create listing
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

/** Illustrated device, tinted with the product's finish. */
export function DeviceArt({
  p,
  className = "h-44",
  artClass = "h-32 w-32",
}: {
  p: CatalogueItem;
  className?: string;
  artClass?: string;
}) {
  const c = p.colour;
  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden ${className}`}
      style={{ background: `radial-gradient(ellipse 70% 80% at 50% 60%, color-mix(in srgb, ${c} 28%, transparent), transparent 70%), var(--ink)` }}
    >
      <svg viewBox="0 0 100 100" className={`${artClass} drop-shadow-[0_12px_18px_rgba(0,0,0,0.45)] transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-105`} aria-hidden>
        {p.kind === "phone" && (
          <>
            <rect x="30" y="8" width="40" height="84" rx="8" fill={c} stroke="rgba(255,255,255,.18)" />
            <rect x="33" y="11" width="34" height="78" rx="6" fill="rgba(0,0,0,.55)" />
            <rect x="43" y="14" width="14" height="3.5" rx="1.75" fill="#000" />
            <rect x="33" y="11" width="34" height="78" rx="6" fill="url(#shine)" />
          </>
        )}
        {p.kind === "tablet" && (
          <>
            <rect x="16" y="14" width="68" height="72" rx="7" fill={c} stroke="rgba(255,255,255,.18)" />
            <rect x="20" y="18" width="60" height="64" rx="4" fill="rgba(0,0,0,.55)" />
            <rect x="20" y="18" width="60" height="64" rx="4" fill="url(#shine)" />
          </>
        )}
        {p.kind === "watch" && (
          <>
            <rect x="38" y="4" width="24" height="26" rx="5" fill={c} opacity=".85" />
            <rect x="38" y="70" width="24" height="26" rx="5" fill={c} opacity=".85" />
            <rect x="29" y="27" width="42" height="46" rx="11" fill={c} stroke="rgba(255,255,255,.2)" />
            <rect x="33" y="31" width="34" height="38" rx="8" fill="rgba(0,0,0,.65)" />
            <rect x="33" y="31" width="34" height="38" rx="8" fill="url(#shine)" />
          </>
        )}
        {p.kind === "camera" && (
          <>
            <rect x="18" y="30" width="64" height="44" rx="8" fill={c} stroke="rgba(255,255,255,.2)" />
            <rect x="26" y="25" width="16" height="7" rx="2" fill={c} />
            <circle cx="50" cy="52" r="15" fill="#1b1b1b" stroke="rgba(255,255,255,.25)" strokeWidth="2" />
            <circle cx="50" cy="52" r="8" fill="#2b3a55" />
            <circle cx="46" cy="48" r="2.5" fill="rgba(255,255,255,.6)" />
            <circle cx="74" cy="38" r="3" fill="rgba(255,255,255,.5)" />
          </>
        )}
        <defs>
          <linearGradient id="shine" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity=".16" />
            <stop offset=".45" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}
