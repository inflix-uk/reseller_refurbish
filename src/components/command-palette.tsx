"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  Boxes,
  Command,
  CornerDownLeft,
  FileText,
  Gavel,
  LayoutList,
  Search,
  Settings,
  ShoppingBag,
  Undo2,
  Users,
  type LucideIcon,
} from "lucide-react";
import { growNav, mainNav } from "@/lib/nav";
import { ordersList } from "@/lib/mock-data";
import { products } from "@/lib/products-data";
import { listings } from "@/lib/listings-data";
import { returns } from "@/lib/returns-data";
import { disputes } from "@/lib/disputes-data";
import { policies } from "@/lib/legal-data";

/* ------------------------------------------------------------------ *
 * Search index: pages first, then records from each module.
 * ------------------------------------------------------------------ */

type Group = "Pages" | "Orders" | "Products" | "Listings" | "Returns" | "Disputes" | "Legal";
type Entry = {
  id: string;
  group: Group;
  title: string;
  hint?: string;
  href: string;
  icon: LucideIcon;
  /** Extra words that should match but aren't shown. */
  keywords?: string;
};

const GROUP_LIMIT: Record<Group, number> = { Pages: 8, Orders: 5, Products: 5, Listings: 5, Returns: 4, Disputes: 4, Legal: 4 };

const PAGES: Entry[] = [
  ...[...mainNav, ...growNav].map((n) => ({ id: `p:${n.href}`, group: "Pages" as const, title: n.label, href: n.href, icon: n.icon })),
  { id: "p:settings", group: "Pages", title: "Settings", hint: "General", href: "/settings/general", icon: Settings, keywords: "preferences account" },
  { id: "p:settings-selling", group: "Pages", title: "Selling settings", hint: "Settings", href: "/settings/general#selling", icon: Settings, keywords: "holiday dispatch" },
  { id: "p:settings-payouts", group: "Pages", title: "Payout settings", hint: "Settings", href: "/settings/general#payouts", icon: Settings, keywords: "bank account iban" },
  { id: "p:settings-listings", group: "Pages", title: "Listing settings", hint: "Settings", href: "/settings/general#listings", icon: Settings },
  { id: "p:settings-emails", group: "Pages", title: "Email notifications", hint: "Settings", href: "/settings/general#emails", icon: Settings, keywords: "notifications alerts" },
  { id: "p:team", group: "Pages", title: "Manage team", hint: "Team", href: "/team", icon: Users, keywords: "members invite users" },
  { id: "p:roles", group: "Pages", title: "Roles & permissions", hint: "Team", href: "/team/roles", icon: Users, keywords: "access" },
  { id: "p:add-product", group: "Pages", title: "Add a product", hint: "My products", href: "/my-products/add", icon: Boxes, keywords: "new create listing" },
  { id: "p:returns-guide", group: "Pages", title: "Returns guide", hint: "Returns", href: "/returns/guide", icon: Undo2, keywords: "help how" },
  { id: "p:boost-explained", group: "Pages", title: "AdBoost explained", hint: "AdBoost", href: "/boost/explained", icon: LayoutList, keywords: "ads help how" },
];

const INDEX: Entry[] = [
  ...PAGES,
  ...ordersList.map((o) => ({
    id: `o:${o.id}`,
    group: "Orders" as const,
    title: o.id,
    hint: `${o.product} · ${o.buyer} · ${o.status}`,
    href: `/orders/${encodeURIComponent(o.id)}`,
    icon: ShoppingBag,
    keywords: `${o.email} ${o.sku} ${o.ean}`,
  })),
  ...products.map((p) => ({
    id: `c:${p.id}`,
    group: "Products" as const,
    title: p.title,
    hint: `${p.brand} · ${p.sellers} sellers`,
    href: `/products/${p.id}`,
    icon: Boxes,
    keywords: p.ean,
  })),
  ...listings.map((l) => ({
    id: `l:${l.id}`,
    group: "Listings" as const,
    title: l.title,
    hint: `${l.grade} · ${l.sku} · £${l.price.toFixed(2)}`,
    href: "/listings",
    icon: LayoutList,
    keywords: `${l.brand} ${l.ean}`,
  })),
  ...returns.map((r) => ({
    id: `r:${r.id}`,
    group: "Returns" as const,
    title: r.id,
    hint: `${r.product} · ${r.customer} · ${r.status}`,
    href: `/returns/${r.id.replace("RTN-", "")}`,
    icon: Undo2,
    keywords: `${r.order} ${r.reason} ${r.trackingNo}`,
  })),
  ...disputes.map((d) => ({
    id: `d:${d.id}`,
    group: "Disputes" as const,
    title: d.id,
    hint: `${d.reason} · £${d.amount.toFixed(2)}`,
    href: `/disputes/${d.id}`,
    icon: Gavel,
    keywords: d.items.map((i) => i.title).join(" "),
  })),
  ...policies.map((p) => ({
    id: `g:${p.slug}`,
    group: "Legal" as const,
    title: p.title,
    hint: p.summary,
    href: `/legal/${p.slug}`,
    icon: FileText,
  })),
];

const lower = (s: string) => s.toLowerCase();
const HAY = new Map(INDEX.map((e) => [e.id, lower(`${e.title} ${e.hint ?? ""} ${e.keywords ?? ""} ${e.group}`)]));

/** Every word must match; titles that start with the query rank first. */
function search(query: string): Entry[] {
  const q = lower(query.trim());
  if (!q) return PAGES.slice(0, 10);
  const words = q.split(/\s+/);
  const scored: Array<{ e: Entry; score: number }> = [];
  for (const e of INDEX) {
    const hay = HAY.get(e.id)!;
    if (!words.every((w) => hay.includes(w))) continue;
    const t = lower(e.title);
    const score = (t.startsWith(q) ? 0 : t.includes(q) ? 1 : 2) + (e.group === "Pages" ? -0.5 : 0);
    scored.push({ e, score });
  }
  scored.sort((a, b) => a.score - b.score);
  const used: Partial<Record<Group, number>> = {};
  const out = scored
    .map((s) => s.e)
    .filter((e) => (used[e.group] = (used[e.group] ?? 0) + 1) <= GROUP_LIMIT[e.group]);
  // Keep groups together, in the order their best hit appeared.
  const order = [...new Set(out.map((e) => e.group))];
  return order.flatMap((g) => out.filter((e) => e.group === g));
}

function Highlight({ text, query }: { text: string; query: string }) {
  const q = query.trim().split(/\s+/)[0]?.toLowerCase();
  const i = q ? text.toLowerCase().indexOf(q) : -1;
  if (!q || i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded-sm bg-mint-soft text-mint">{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  );
}

/* ------------------------------------------------------------------ *
 * Open state, shared by the sidebar trigger and the keyboard shortcut.
 * ------------------------------------------------------------------ */

let open = false;
const listeners = new Set<() => void>();
const setOpen = (v: boolean) => {
  open = v;
  listeners.forEach((l) => l());
};
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};
const noop = () => () => {};
const isMac = () => /Mac|iPhone|iPad/.test(navigator.platform);

/** The sidebar's search box: opens the palette and owns the shortcut. */
export function SidebarSearch() {
  const mac = useSyncExternalStore(noop, isMac, () => false);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const t = e.target as HTMLElement;
      const typing = t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen(!open);
      } else if (e.key === "/" && !typing && !open) {
        e.preventDefault();
        setOpen(true);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search pages and records"
        aria-keyshortcuts={mac ? "Meta+K" : "Control+K"}
        className="flex w-full items-center gap-2 rounded-lg border border-border bg-ink px-3 py-2 text-left text-sm text-muted transition-colors hover:border-muted hover:text-foreground"
      >
        <Search className="h-4 w-4 shrink-0" />
        <span className="flex-1 truncate">Search pages...</span>
        <kbd className="inline-flex items-center gap-0.5 rounded border border-border px-1.5 py-0.5 font-sans text-[10px] text-muted">
          {mac ? <Command className="h-2.5 w-2.5" /> : "Ctrl"} K
        </kbd>
      </button>
      <CommandPalette />
    </>
  );
}

function CommandPalette() {
  const isOpen = useSyncExternalStore(subscribe, () => open, () => false);
  if (!isOpen) return null;
  return createPortal(<Palette onClose={() => setOpen(false)} />, document.body);
}

function Palette({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const results = useMemo(() => search(query), [query]);
  const current = Math.min(active, Math.max(results.length - 1, 0));

  // Keep the highlighted row in view while arrowing through.
  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${current}"]`)?.scrollIntoView({ block: "nearest" });
  }, [current]);

  function go(e: Entry | undefined) {
    if (!e) return;
    router.push(e.href);
    onClose();
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((current + 1) % Math.max(results.length, 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((current - 1 + results.length) % Math.max(results.length, 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      go(results[current]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    }
  }

  let lastGroup: Group | null = null;

  return (
    <div className="fixed inset-0 z-[160] flex items-start justify-center px-4 pt-[12vh]" onKeyDown={onKeyDown}>
      <div className="drawer-scrim absolute inset-0 bg-black/55 backdrop-blur-[2px]" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search"
        className="menu-pop relative flex max-h-[70vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-border bg-ink-raised shadow-[0_24px_80px_-20px_rgba(0,0,0,0.7)]"
        style={{ transformOrigin: "top center" }}
      >
        <div className="flex items-center gap-3 border-b border-border px-4">
          <Search className="h-4 w-4 shrink-0 text-mint" />
          <input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            placeholder="Search pages, orders, products, returns…"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-results"
            aria-activedescendant={results[current] ? `palette-${results[current].id}` : undefined}
            className="h-14 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted"
          />
          <kbd className="rounded border border-border px-1.5 py-0.5 font-sans text-[10px] text-muted">Esc</kbd>
        </div>

        <div ref={listRef} id="palette-results" role="listbox" className="min-h-0 flex-1 overflow-y-auto p-2">
          {results.length === 0 ? (
            <div className="px-4 py-12 text-center">
              <p className="text-sm font-medium text-foreground">No results for “{query.trim()}”</p>
              <p className="mt-1 text-xs text-muted">Try an order number, product name, SKU or page.</p>
            </div>
          ) : (
            results.map((e, i) => {
              const header = e.group !== lastGroup ? (query.trim() ? e.group : "Jump to") : null;
              lastGroup = e.group;
              const Icon = e.icon;
              const on = i === current;
              return (
                <div key={e.id}>
                  {header && (
                    <p className="px-3 pt-3 pb-1.5 text-[11px] font-medium tracking-wide text-muted uppercase first:pt-1">{header}</p>
                  )}
                  <button
                    type="button"
                    id={`palette-${e.id}`}
                    role="option"
                    aria-selected={on}
                    data-index={i}
                    onMouseMove={() => active !== i && setActive(i)}
                    onClick={() => go(e)}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${on ? "bg-mint-soft" : ""}`}
                  >
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${on ? "bg-mint text-on-accent" : "bg-ink-hover text-muted"}`}>
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={`block truncate text-sm ${on ? "text-foreground" : "text-foreground/90"}`}>
                        <Highlight text={e.title} query={query} />
                      </span>
                      {e.hint && <span className="block truncate text-xs text-muted">{e.hint}</span>}
                    </span>
                    {on && <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-mint" />}
                  </button>
                </div>
              );
            })
          )}
        </div>

        <div className="flex items-center gap-4 border-t border-border px-4 py-2.5 text-[11px] text-muted">
          <span className="inline-flex items-center gap-1">
            <ArrowUp className="h-3 w-3" />
            <ArrowDown className="h-3 w-3" /> navigate
          </span>
          <span className="inline-flex items-center gap-1">
            <CornerDownLeft className="h-3 w-3" /> open
          </span>
          <span className="ml-auto">{results.length} result{results.length === 1 ? "" : "s"}</span>
        </div>
      </div>
    </div>
  );
}
