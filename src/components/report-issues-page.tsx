"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Check,
  ChevronDown,
  CircleCheck,
  CircleDashed,
  CircleDot,
  CircleSlash,
  Flag,
  MessageSquareReply,
  Plus,
  Search,
  X,
  type LucideIcon,
} from "lucide-react";
import { DeviceArt } from "@/components/products-page";
import { products, type CatalogueItem } from "@/lib/products-data";
import {
  addIssue,
  ISSUE_STATUSES,
  ISSUE_TYPES,
  STATUS_LABEL,
  useIssues,
  type Issue,
  type IssueStatus,
  type IssueType,
} from "@/lib/issues-data";

const STATUS_STYLE: Record<IssueStatus, { chip: string; icon: LucideIcon }> = {
  open: { chip: "bg-brass-soft text-brass", icon: CircleDot },
  in_progress: { chip: "bg-mint-soft text-mint", icon: CircleDashed },
  resolved: { chip: "bg-foreground/10 text-foreground", icon: CircleCheck },
  wont_fix: { chip: "bg-ink-hover text-muted", icon: CircleSlash },
};

const productById = (id: string) => products.find((p) => p.id === id)!;
const dayFmt = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export function ReportIssuesView() {
  const issues = useIssues();
  const router = useRouter();
  const params = useSearchParams();
  // /report-issues?product=<id> (from a product page) opens the form for that product.
  const preset = params.get("product");
  const [reporting, setReporting] = useState<string | null>(preset && products.some((p) => p.id === preset) ? preset : null);
  const [status, setStatus] = useState<IssueStatus | "all">("all");
  const [query, setQuery] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  const counts = useMemo(() => {
    const c = { all: issues.length } as Record<IssueStatus | "all", number>;
    ISSUE_STATUSES.forEach((s) => (c[s] = issues.filter((i) => i.status === s).length));
    return c;
  }, [issues]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return issues.filter((i) => {
      if (status !== "all" && i.status !== status) return false;
      if (!q) return true;
      const p = productById(i.productId);
      return [i.id, i.type, i.details, p.title, p.ean].some((v) => v.toLowerCase().includes(q));
    });
  }, [issues, status, query]);

  const closeForm = () => {
    setReporting(null);
    if (preset) router.replace("/report-issues", { scroll: false });
  };

  return (
    <div className="animate-fade-up w-full space-y-6 px-6 py-8 lg:px-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">Report issues</h1>
          <p className="mt-1 text-sm text-muted">Track the status of product issues you’ve reported.</p>
        </div>
        <button
          type="button"
          onClick={() => setReporting("")}
          className="inline-flex items-center gap-2 self-start rounded-lg bg-mint px-3.5 py-2 text-sm font-semibold text-on-accent shadow-[0_8px_20px_-8px_var(--mint)] transition-opacity hover:opacity-90"
        >
          <Flag className="h-4 w-4" /> Report an issue
        </button>
      </header>

      {issues.length > 0 && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {ISSUE_STATUSES.map((s) => {
            const S = STATUS_STYLE[s];
            const on = status === s;
            return (
              <button
                key={s}
                type="button"
                onClick={() => setStatus(on ? "all" : s)}
                aria-pressed={on}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-left transition-colors ${
                  on ? S.chip : "border border-border bg-ink-raised hover:bg-ink-hover/50"
                } ${status !== "all" && !on ? "opacity-60" : ""}`}
              >
                <S.icon className={`h-5 w-5 ${on ? "" : "text-muted"}`} />
                <div>
                  <p className={`text-2xl leading-none font-semibold tabular-nums ${on ? "" : "text-foreground"}`}>{counts[s]}</p>
                  <p className={`mt-1 text-xs ${on ? "" : "text-muted"}`}>{STATUS_LABEL[s]}</p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <StatusMenu value={status} counts={counts} onChange={setStatus} />
        <label className="flex w-full items-center gap-2 rounded-lg border border-border bg-ink-raised px-3 py-2 text-sm text-muted focus-within:border-mint/50 sm:w-80">
          <Search className="h-4 w-4 shrink-0" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Product, GTIN or issue number"
            className="w-full bg-transparent text-foreground outline-none placeholder:text-muted"
          />
          {query && (
            <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="hover:text-foreground">
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </label>
        <p className="text-sm text-muted sm:ml-auto">
          {rows.length} {rows.length === 1 ? "issue" : "issues"}
        </p>
      </div>

      {rows.length === 0 ? (
        <section className="flex flex-col items-center rounded-2xl border border-border bg-ink-raised px-6 py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-mint-soft text-mint">
            <Flag className="h-6 w-6" />
          </span>
          <p className="mt-5 text-base font-semibold text-foreground">{issues.length ? "No issues match" : "No issues reported"}</p>
          <p className="mt-1 max-w-sm text-sm text-muted">
            {issues.length
              ? "Try another status or clear the search."
              : "You haven’t reported any product issues yet. Open a product and choose Report issue to send one."}
          </p>
          <button
            type="button"
            onClick={() => setReporting("")}
            className="mt-5 inline-flex items-center gap-2 rounded-lg border border-border px-3.5 py-2 text-sm font-medium text-foreground hover:bg-ink-hover"
          >
            <Plus className="h-4 w-4" /> Report an issue
          </button>
        </section>
      ) : (
        <section className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-ink-raised">
          {rows.map((i) => (
            <IssueRow key={i.id} i={i} />
          ))}
        </section>
      )}

      {reporting !== null && (
        <ReportModal
          initialProduct={reporting || null}
          onClose={closeForm}
          onSubmit={(v) => {
            const id = addIssue(v);
            closeForm();
            setStatus("all");
            setToast(`${id} sent to A1. We’ll update its status here.`);
          }}
        />
      )}

      {toast &&
        createPortal(
          <div className="fixed bottom-6 left-1/2 z-[70] -translate-x-1/2">
            <div className="menu-pop inline-flex items-center gap-2 rounded-xl border border-border bg-ink-raised px-4 py-2.5 text-sm text-foreground shadow-[0_16px_40px_rgba(0,0,0,0.35)]">
              <Check className="h-4 w-4 text-mint" />
              {toast}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

/* ---------------------------------------------------------------- */

function StatusMenu({
  value,
  counts,
  onChange,
}: {
  value: IssueStatus | "all";
  counts: Record<IssueStatus | "all", number>;
  onChange: (v: IssueStatus | "all") => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  const options: Array<[IssueStatus | "all", string]> = [["all", "All statuses"], ...ISSUE_STATUSES.map((s) => [s, STATUS_LABEL[s]] as [IssueStatus, string])];
  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`inline-flex w-44 items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm transition-colors ${
          value === "all" ? "bg-ink-raised text-foreground hover:bg-ink-hover" : "bg-mint-soft text-mint"
        }`}
      >
        {options.find((o) => o[0] === value)?.[1]}
        <ChevronDown className={`h-4 w-4 opacity-70 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div role="listbox" className="menu-pop absolute top-full left-0 z-30 mt-1 w-52 rounded-xl border border-border bg-ink-raised p-1 shadow-[0_16px_40px_rgba(0,0,0,0.35)]">
          {options.map(([v, label]) => (
            <button
              key={v}
              type="button"
              role="option"
              aria-selected={v === value}
              onClick={() => {
                onChange(v);
                setOpen(false);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-foreground hover:bg-ink-hover"
            >
              <span className="flex-1">{label}</span>
              <span className="text-xs text-muted tabular-nums">{counts[v]}</span>
              <Check className={`h-3.5 w-3.5 text-mint ${v === value ? "" : "invisible"}`} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function IssueRow({ i }: { i: Issue }) {
  const [open, setOpen] = useState(false);
  const p = productById(i.productId);
  const S = STATUS_STYLE[i.status];
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-ink-hover/40"
      >
        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-border">
          <DeviceArt p={p} className="h-12" artClass="h-9 w-9" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-foreground">{p.title}</p>
          <p className="mt-0.5 truncate text-xs text-muted">
            <span className="font-mono">{i.id}</span> · {i.type} · GTIN {p.ean}
          </p>
        </div>
        <div className="hidden text-right text-xs text-muted md:block">
          <p>Reported {dayFmt(i.reportedAt)}</p>
          {+i.updatedAt !== +i.reportedAt && <p>Updated {dayFmt(i.updatedAt)}</p>}
        </div>
        <span className={`inline-flex w-28 shrink-0 items-center justify-center gap-1.5 rounded-full px-2 py-1 text-xs font-semibold ${S.chip}`}>
          <S.icon className="h-3.5 w-3.5" />
          {STATUS_LABEL[i.status]}
        </span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="menu-pop grid gap-3 px-5 pb-5 md:grid-cols-2 md:pl-[84px]">
          <div className="rounded-xl bg-ink p-4">
            <p className="text-xs font-medium text-muted">You reported · {dayFmt(i.reportedAt)}</p>
            <p className="mt-1.5 text-sm leading-relaxed text-foreground">{i.details}</p>
            <Link href={`/products/${p.id}`} className="mt-3 inline-block text-xs font-medium text-mint hover:underline">
              View product
            </Link>
          </div>
          <div className={`rounded-xl p-4 ${i.reply ? "bg-mint-soft/60" : "border border-dashed border-border"}`}>
            <p className="flex items-center gap-1.5 text-xs font-medium text-muted">
              <MessageSquareReply className="h-3.5 w-3.5" /> A1 catalogue team
              {i.reply && ` · ${dayFmt(i.updatedAt)}`}
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-foreground">
              {i.reply ?? <span className="text-muted">No reply yet. Most issues are picked up within 2 working days.</span>}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- */

const MIN = 20;

function ReportModal({
  initialProduct,
  onClose,
  onSubmit,
}: {
  initialProduct: string | null;
  onClose: () => void;
  onSubmit: (v: { productId: string; type: IssueType; details: string }) => void;
}) {
  const [product, setProduct] = useState<CatalogueItem | null>(initialProduct ? productById(initialProduct) : null);
  const [find, setFind] = useState("");
  const [type, setType] = useState<IssueType | null>(null);
  const [details, setDetails] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const matches = useMemo(() => {
    const q = find.trim().toLowerCase();
    return (q ? products.filter((p) => p.title.toLowerCase().includes(q) || p.ean.includes(q)) : products).slice(0, 6);
  }, [find]);

  const ready = product && type && details.trim().length >= MIN;

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Report an issue">
      <div className="drawer-scrim absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (ready) onSubmit({ productId: product.id, type, details: details.trim() });
        }}
        className="menu-pop relative flex max-h-[calc(100dvh-2rem)] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-border bg-ink-raised shadow-[0_24px_60px_rgba(0,0,0,0.5)]"
      >
        <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-foreground">Report an issue</h2>
            <p className="text-xs text-muted">Tell the A1 catalogue team what’s wrong with a product page.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-md p-1 text-muted hover:bg-ink-hover hover:text-foreground">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 overflow-y-auto px-5 py-5">
          <div>
            <p className="mb-2 text-sm font-medium text-foreground">Product</p>
            {product ? (
              <div className="flex items-center gap-3 rounded-xl border border-mint/40 bg-mint-soft/40 p-2.5">
                <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-border">
                  <DeviceArt p={product} className="h-11" artClass="h-8 w-8" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">{product.title}</p>
                  <p className="text-xs text-muted">GTIN {product.ean}</p>
                </div>
                <button type="button" onClick={() => setProduct(null)} className="rounded-md px-2 py-1 text-xs font-medium text-mint hover:bg-mint-soft">
                  Change
                </button>
              </div>
            ) : (
              <div className="overflow-hidden rounded-xl border border-border">
                <label className="flex items-center gap-2 border-b border-border bg-ink px-3 py-2 text-sm text-muted">
                  <Search className="h-4 w-4" />
                  <input
                    autoFocus
                    value={find}
                    onChange={(e) => setFind(e.target.value)}
                    placeholder="Search by title or GTIN"
                    className="w-full bg-transparent text-foreground outline-none placeholder:text-muted"
                  />
                </label>
                <ul className="max-h-56 overflow-y-auto">
                  {matches.length === 0 ? (
                    <li className="px-3 py-4 text-center text-sm text-muted">No products found</li>
                  ) : (
                    matches.map((p) => (
                      <li key={p.id}>
                        <button
                          type="button"
                          onClick={() => setProduct(p)}
                          className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-ink-hover"
                        >
                          <div className="h-8 w-8 shrink-0 overflow-hidden rounded-md border border-border">
                            <DeviceArt p={p} className="h-8" artClass="h-6 w-6" />
                          </div>
                          <span className="min-w-0 flex-1 truncate text-sm text-foreground">{p.title}</span>
                          <span className="font-mono text-[11px] text-muted">{p.ean}</span>
                        </button>
                      </li>
                    ))
                  )}
                </ul>
              </div>
            )}
          </div>

          <div>
            <p className="mb-2 text-sm font-medium text-foreground">What’s wrong?</p>
            <div className="flex flex-wrap gap-2">
              {ISSUE_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-pressed={type === t}
                  onClick={() => setType(t)}
                  className={`rounded-full px-3 py-1.5 text-sm transition-colors ${
                    type === t ? "bg-mint font-medium text-on-accent" : "bg-ink text-muted hover:bg-ink-hover hover:text-foreground"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <label className="block">
            <span className="mb-2 flex items-center justify-between text-sm font-medium text-foreground">
              Details
              <span className={`text-xs font-normal tabular-nums ${details.trim().length >= MIN ? "text-mint" : "text-muted"}`}>
                {details.trim().length < MIN ? `${MIN - details.trim().length} more characters` : "Looks good"}
              </span>
            </span>
            <textarea
              value={details}
              onChange={(e) => setDetails(e.target.value.slice(0, 1000))}
              rows={4}
              placeholder="What’s incorrect, and what should it say? Include the correct value if you know it."
              className="w-full resize-none rounded-xl border border-border bg-ink px-3 py-2.5 text-sm text-foreground outline-none placeholder:text-muted focus:border-mint/50"
            />
          </label>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-border px-5 py-3.5">
          <button type="button" onClick={onClose} className="rounded-lg px-3.5 py-2 text-sm text-muted hover:bg-ink-hover hover:text-foreground">
            Cancel
          </button>
          <button
            type="submit"
            disabled={!ready}
            className="inline-flex items-center gap-2 rounded-lg bg-mint px-3.5 py-2 text-sm font-semibold text-on-accent transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Flag className="h-4 w-4" /> Send report
          </button>
        </div>
      </form>
    </div>,
    document.body,
  );
}
