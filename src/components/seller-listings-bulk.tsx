"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Download, FileSpreadsheet, Upload, X } from "lucide-react";
import { api } from "@/lib/api";
import { gbp } from "@/lib/format";
import { Button, ErrorNote, Field, Pill, inputCls } from "@/components/ui";

/** Bulk listing tools: CSV upload with a preview, and bulk edit of selected listings. */

export type BulkOffer = {
  _id: string;
  variantId: string;
  productName: string;
  variantName: string;
  sku: string;
  price: number;
  stock: number;
  active: boolean;
};

type BulkRowIn = { row?: number; offerId?: string; sku?: string; variantId?: string; price?: string | number; stock?: string | number; active?: string | boolean };

type BulkRowOut = {
  row: number;
  key: string;
  sku: string;
  variantId: string;
  offerId?: string;
  productName?: string;
  variantName?: string;
  action: "create" | "update" | "unchanged" | "error";
  error?: string;
  before?: { price: number; stock: number; active: boolean };
  after?: { price?: number; stock?: number; active?: boolean };
};

type BulkResult = {
  dryRun: boolean;
  applied: boolean;
  summary: { create: number; update: number; unchanged: number; error: number };
  rows: BulkRowOut[];
};

const MAX_ROWS = 2000;
const HEADERS = ["sku", "variantId", "price", "stock", "active"];

/* ---------------------------------------------------------------- CSV */

/** RFC 4180-ish: commas, quoted fields with "" escapes, CRLF or LF. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  const src = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  if (field !== "" || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((f) => f.trim() !== ""));
}

const cell = (v: string | number | boolean) => {
  const s = String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const HEADER_ALIASES: Record<string, keyof BulkRowIn> = {
  sku: "sku",
  variantid: "variantId",
  variant: "variantId",
  price: "price",
  stock: "stock",
  quantity: "stock",
  qty: "stock",
  active: "active",
  onsale: "active",
  live: "active",
};

/** CSV text to API rows. Row numbers match the spreadsheet (header is row 1). */
export function csvToRows(text: string): { rows: BulkRowIn[]; error?: string } {
  const table = parseCsv(text);
  if (table.length < 2) return { rows: [], error: "The file has no rows under the header." };
  const cols = table[0].map((h) => HEADER_ALIASES[h.trim().toLowerCase().replace(/[\s_-]/g, "")]);
  if (!cols.includes("sku") && !cols.includes("variantId")) {
    return { rows: [], error: "The first row must be the header: sku, variantId, price, stock, active." };
  }
  if (table.length - 1 > MAX_ROWS) return { rows: [], error: `Upload up to ${MAX_ROWS} rows at a time.` };
  const rows = table.slice(1).map((r, i) => {
    const out: BulkRowIn = { row: i + 2 };
    cols.forEach((k, j) => {
      if (k && k !== "row" && k !== "offerId") out[k] = (r[j] ?? "").trim();
    });
    return out;
  });
  return { rows };
}

export function downloadTemplate(offers: BulkOffer[]) {
  const lines = [HEADERS.join(",")];
  for (const o of offers) lines.push([o.sku, o.variantId, o.price, o.stock, o.active ? "yes" : "no"].map(cell).join(","));
  const blob = new Blob([lines.join("\r\n") + "\r\n"], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = offers.length ? "refurb-market-listings.csv" : "refurb-market-listings-template.csv";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ---------------------------------------------------------------- dialogs */

function Dialog({ title, sub, onClose, children, wide }: { title: string; sub?: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`flex max-h-[calc(100dvh-2rem)] w-full flex-col rounded-xl border border-border bg-ink-raised shadow-2xl ${wide ? "max-w-4xl" : "max-w-md"}`}
      >
        <div className="flex items-start justify-between gap-4 px-6 pt-6">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-foreground">{title}</h2>
            {sub ? <p className="text-sm text-muted">{sub}</p> : null}
          </div>
          <button type="button" onClick={onClose} className="rounded-md p-1 text-muted hover:text-foreground" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 pt-5 pb-6">{children}</div>
      </div>
    </div>
  );
}

const ACTION: Record<BulkRowOut["action"], { label: string; tone: "mint" | "brass" | "danger" | "muted" }> = {
  create: { label: "New listing", tone: "mint" },
  update: { label: "Update", tone: "brass" },
  unchanged: { label: "No change", tone: "muted" },
  error: { label: "Error", tone: "danger" },
};

function Change({ before, after, fmt }: { before?: number | boolean; after?: number | boolean; fmt: (v: number | boolean) => string }) {
  if (after === undefined) return <span className="text-muted">—</span>;
  if (before === undefined || before === after) return <span className="text-foreground">{fmt(after)}</span>;
  return (
    <span className="whitespace-nowrap">
      <span className="text-muted line-through">{fmt(before)}</span> <span className="font-medium text-foreground">{fmt(after)}</span>
    </span>
  );
}

const money = (v: number | boolean) => gbp(Number(v));
const plain = (v: number | boolean) => String(v);
const yesNo = (v: number | boolean) => (v ? "On sale" : "Paused");

function Preview({ result }: { result: BulkResult }) {
  const [onlyErrors, setOnlyErrors] = useState(false);
  const rows = onlyErrors ? result.rows.filter((r) => r.action === "error") : result.rows;
  const s = result.summary;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <Pill tone="mint">{s.create} new</Pill>
        <Pill tone="brass">{s.update} to update</Pill>
        <Pill tone="muted">{s.unchanged} no change</Pill>
        <Pill tone={s.error ? "danger" : "muted"}>{s.error} with errors</Pill>
        {s.error ? (
          <label className="ml-auto inline-flex items-center gap-2 text-xs text-muted">
            <input type="checkbox" checked={onlyErrors} onChange={(e) => setOnlyErrors(e.target.checked)} className="h-3.5 w-3.5 accent-[var(--mint)]" />
            Show errors only
          </label>
        ) : null}
      </div>
      <div className="max-h-[45vh] overflow-auto rounded-lg border border-border">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="sticky top-0 bg-ink">
            <tr className="text-left text-xs text-muted">
              <th className="px-3 py-2 font-medium">Row</th>
              <th className="px-3 py-2 font-medium">Product</th>
              <th className="px-3 py-2 font-medium">Result</th>
              <th className="px-3 py-2 text-right font-medium">Price</th>
              <th className="px-3 py-2 text-right font-medium">Stock</th>
              <th className="px-3 py-2 font-medium">On sale</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((r) => (
              <tr key={`${r.row}-${r.key}`} className={r.action === "error" ? "bg-danger-soft/40" : ""}>
                <td className="px-3 py-2 text-muted tabular-nums">{r.row}</td>
                <td className="px-3 py-2">
                  {r.productName ? (
                    <>
                      <p className="max-w-[260px] truncate text-foreground">{r.productName}</p>
                      <p className="max-w-[260px] truncate text-xs text-muted">
                        {r.variantName}
                        {r.sku ? ` · ${r.sku}` : ""}
                      </p>
                    </>
                  ) : (
                    <p className="max-w-[260px] truncate font-mono text-xs text-muted">{r.key || "(empty)"}</p>
                  )}
                  {r.error ? <p className="text-xs text-danger">{r.error}</p> : null}
                </td>
                <td className="px-3 py-2">
                  <Pill tone={ACTION[r.action].tone}>{ACTION[r.action].label}</Pill>
                </td>
                <td className="px-3 py-2 text-right">
                  <Change before={r.before?.price} after={r.after?.price} fmt={money} />
                </td>
                <td className="px-3 py-2 text-right">
                  <Change before={r.before?.stock} after={r.after?.stock} fmt={plain} />
                </td>
                <td className="px-3 py-2">
                  <Change before={r.before?.active} after={r.after?.active} fmt={yesNo} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function CsvUploadDialog({ offers, onClose, onApplied }: { offers: BulkOffer[]; onClose: () => void; onApplied: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState("");
  const [rows, setRows] = useState<BulkRowIn[] | null>(null);
  const [result, setResult] = useState<BulkResult | null>(null);
  const [busy, setBusy] = useState<"" | "check" | "apply">("");
  const [error, setError] = useState("");

  async function onFile(file: File | undefined) {
    setError("");
    setResult(null);
    setRows(null);
    if (!file) return;
    setFileName(file.name);
    if (file.size > 2_000_000) return setError("The file is too big. Upload up to 2 MB.");
    const parsed = csvToRows(await file.text());
    if (parsed.error) return setError(parsed.error);
    setRows(parsed.rows);
    setBusy("check");
    try {
      setResult(await api<BulkResult>("/seller/offers/bulk", { method: "POST", body: { rows: parsed.rows, dryRun: true } }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not check the file.");
    } finally {
      setBusy("");
    }
  }

  async function apply() {
    if (!rows) return;
    setBusy("apply");
    setError("");
    try {
      const r = await api<BulkResult>("/seller/offers/bulk", { method: "POST", body: { rows, dryRun: false } });
      setResult(r);
      onApplied();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not apply the changes.");
    } finally {
      setBusy("");
    }
  }

  const changes = result ? result.summary.create + result.summary.update : 0;

  return (
    <Dialog title="Bulk upload" sub="Create or update many listings from a CSV file." onClose={onClose} wide={Boolean(result)}>
      <div className="space-y-4">
        <ol className="space-y-2 text-sm text-muted">
          <li>
            <span className="font-medium text-foreground">1.</span> Download the template. It has your current listings, so you can edit them and add new rows.
          </li>
          <li>
            <span className="font-medium text-foreground">2.</span> Fill in <span className="font-mono text-xs">sku</span> or{" "}
            <span className="font-mono text-xs">variantId</span>, <span className="font-mono text-xs">price</span>, <span className="font-mono text-xs">stock</span> and{" "}
            <span className="font-mono text-xs">active</span> (yes or no). Blank cells keep the current value.
          </li>
          <li>
            <span className="font-medium text-foreground">3.</span> Upload it, check the preview, then apply.
          </li>
        </ol>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="ghost" onClick={() => downloadTemplate(offers)}>
            <Download className="h-4 w-4" /> Download template
          </Button>
          <Button type="button" variant="ghost" busy={busy === "check"} onClick={() => fileRef.current?.click()}>
            <Upload className="h-4 w-4" /> {fileName ? "Choose another file" : "Choose CSV file"}
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              onFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          {fileName ? (
            <span className="inline-flex items-center gap-1.5 text-sm text-muted">
              <FileSpreadsheet className="h-4 w-4" /> {fileName}
              {rows ? ` · ${rows.length} row${rows.length === 1 ? "" : "s"}` : ""}
            </span>
          ) : null}
        </div>

        {error ? <ErrorNote message={error} /> : null}

        {result ? (
          <>
            {result.applied ? (
              <p className="rounded-lg bg-mint-soft px-3 py-2 text-sm text-mint">
                Done: {result.summary.create} created, {result.summary.update} updated
                {result.summary.error ? `, ${result.summary.error} skipped with errors` : ""}.
              </p>
            ) : null}
            <Preview result={result} />
            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              {!result.applied && result.summary.error ? <p className="mr-auto text-xs text-muted">Rows with errors are skipped. Fix them in the file and upload again.</p> : null}
              <Button type="button" variant="ghost" onClick={onClose}>
                {result.applied ? "Close" : "Cancel"}
              </Button>
              {!result.applied ? (
                <Button type="button" busy={busy === "apply"} disabled={changes === 0} onClick={apply}>
                  Apply {changes} change{changes === 1 ? "" : "s"}
                </Button>
              ) : null}
            </div>
          </>
        ) : null}
      </div>
    </Dialog>
  );
}

/* ---------------------------------------------------------------- bulk edit */

export function BulkEditDialog({ offers, onClose, onDone }: { offers: BulkOffer[]; onClose: () => void; onDone: (message: string) => void }) {
  const [priceMode, setPriceMode] = useState<"keep" | "set" | "percent">("keep");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");
  const [active, setActive] = useState<"keep" | "on" | "off">("keep");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save() {
    setError("");
    const p = Number(price);
    if (priceMode !== "keep" && (price.trim() === "" || !Number.isFinite(p))) return setError("Enter a number for the price.");
    if (priceMode === "percent" && (p <= -100 || p > 500)) return setError("Change the price by between -99% and 500%.");
    if (priceMode === "keep" && stock.trim() === "" && active === "keep") return setError("Choose something to change.");
    const rows = offers.map((o) => {
      const r: BulkRowIn = { offerId: o._id };
      if (priceMode === "set") r.price = p;
      if (priceMode === "percent") r.price = Math.round(o.price * (1 + p / 100) * 100) / 100;
      if (stock.trim() !== "") r.stock = stock.trim();
      if (active !== "keep") r.active = active === "on";
      return r;
    });
    setBusy(true);
    try {
      const check = await api<BulkResult>("/seller/offers/bulk", { method: "POST", body: { rows, dryRun: true } });
      const bad = check.rows.find((r) => r.action === "error");
      if (bad) {
        const o = offers.find((x) => x._id === bad.offerId) || offers[bad.row - 1];
        setError(`${o ? `${o.productName} ${o.variantName}: ` : ""}${bad.error}`);
        setBusy(false);
        return;
      }
      const r = await api<BulkResult>("/seller/offers/bulk", { method: "POST", body: { rows, dryRun: false } });
      onDone(`${r.summary.update} listing${r.summary.update === 1 ? "" : "s"} updated.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save.");
      setBusy(false);
    }
  }

  const seg = (on: boolean) => `rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${on ? "bg-mint-soft text-mint" : "text-muted hover:text-foreground"}`;

  return (
    <Dialog title={`Edit ${offers.length} listing${offers.length === 1 ? "" : "s"}`} sub="Only the fields you fill in change." onClose={onClose}>
      <div className="space-y-5">
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted">Price</p>
          <div className="inline-flex gap-1 rounded-lg border border-border p-0.5" role="radiogroup" aria-label="Price change">
            {(
              [
                ["keep", "Keep"],
                ["set", "Set to £"],
                ["percent", "Change by %"],
              ] as const
            ).map(([k, label]) => (
              <button key={k} type="button" role="radio" aria-checked={priceMode === k} onClick={() => setPriceMode(k)} className={seg(priceMode === k)}>
                {label}
              </button>
            ))}
          </div>
          {priceMode !== "keep" ? (
            <input
              aria-label={priceMode === "set" ? "New price in pounds" : "Price change in percent"}
              inputMode="decimal"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder={priceMode === "set" ? "e.g. 249.00" : "e.g. -5 for 5% cheaper"}
              className={inputCls}
            />
          ) : null}
        </div>
        <Field label="Stock" htmlFor="be-stock" hint="Leave blank to keep each listing's stock.">
          <input id="be-stock" inputMode="numeric" value={stock} onChange={(e) => setStock(e.target.value)} className={inputCls} />
        </Field>
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted">On sale</p>
          <div className="inline-flex gap-1 rounded-lg border border-border p-0.5" role="radiogroup" aria-label="On sale">
            {(
              [
                ["keep", "Keep"],
                ["on", "Put on sale"],
                ["off", "Pause"],
              ] as const
            ).map(([k, label]) => (
              <button key={k} type="button" role="radio" aria-checked={active === k} onClick={() => setActive(k)} className={seg(active === k)}>
                {label}
              </button>
            ))}
          </div>
        </div>
        {error ? <p className="text-sm text-danger">{error}</p> : null}
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" busy={busy} onClick={save}>
            Save changes
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
