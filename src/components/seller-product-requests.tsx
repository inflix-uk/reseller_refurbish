"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Send } from "lucide-react";
import { api } from "@/lib/api";
import { shortDate } from "@/lib/format";
import { Button, Card, Empty, ErrorNote, Field, Loading, Page, PageHeader, Pill, inputCls } from "@/components/ui";

type ProductRequest = {
  _id: string;
  ean: string;
  title: string;
  brand: string;
  category: string;
  note: string;
  status: "Waiting for review" | "Approved" | "Declined";
  adminNote: string;
  createdAt: string;
};

const TONE = { "Waiting for review": "brass", Approved: "mint", Declined: "danger" } as const;
const CATEGORIES = ["Smartphones", "Tablets", "Laptops", "Smartwatches", "Consoles", "Audio", "Accessories", "Other"];

const EMPTY = { title: "", brand: "", ean: "", category: CATEGORIES[0], note: "" };

export function SellerProductRequests() {
  const [items, setItems] = useState<ProductRequest[] | null>(null);
  const [error, setError] = useState("");
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");
  const [sent, setSent] = useState(false);

  const load = useCallback(() => {
    api<{ items: ProductRequest[] }>("/seller/product-requests")
      .then((r) => {
        setError("");
        setItems(r.items);
      })
      .catch((e) => setError(e.message));
  }, []);

  useEffect(load, [load]);

  const set = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setFormError("");
    setSent(false);
    if (!form.title.trim()) return setFormError("Enter the product name.");
    setBusy(true);
    try {
      const r = await api<{ item: ProductRequest }>("/seller/product-requests", { method: "POST", body: form });
      setItems((prev) => [r.item, ...(prev || [])]);
      setForm(EMPTY);
      setSent(true);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not send.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page>
      <PageHeader title="My products" sub="Ask us to add a product that isn't in the catalogue yet. Once approved, you can list it from Products." />

      <div className="grid gap-6 lg:grid-cols-[380px_minmax(0,1fr)]">
        <Card className="h-fit p-5">
          <h2 className="text-sm font-semibold text-foreground">Ask for a product</h2>
          <form onSubmit={submit} className="mt-4 space-y-3" noValidate>
            <Field label="Product name" htmlFor="pr-title">
              <input id="pr-title" value={form.title} onChange={set("title")} className={inputCls} placeholder="e.g. Apple iPhone 16 Pro 256GB" />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Brand" htmlFor="pr-brand">
                <input id="pr-brand" value={form.brand} onChange={set("brand")} className={inputCls} />
              </Field>
              <Field label="Category" htmlFor="pr-cat">
                <select id="pr-cat" value={form.category} onChange={set("category")} className={inputCls}>
                  {CATEGORIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="EAN / barcode (optional)" htmlFor="pr-ean">
              <input id="pr-ean" inputMode="numeric" value={form.ean} onChange={set("ean")} className={inputCls} />
            </Field>
            <Field label="Anything we should know? (optional)" htmlFor="pr-note">
              <textarea id="pr-note" rows={3} value={form.note} onChange={set("note")} className={inputCls} />
            </Field>
            {formError ? <p className="text-sm text-danger">{formError}</p> : null}
            {sent ? <p className="text-sm text-mint">Sent. We&apos;ll review it and update the status here.</p> : null}
            <Button type="submit" busy={busy} className="w-full">
              <Send className="h-4 w-4" /> Send for review
            </Button>
          </form>
        </Card>

        <div className="space-y-3">
          {error ? <ErrorNote message={error} onRetry={load} /> : null}
          <Card className="overflow-hidden">
            {!items && !error ? <Loading /> : null}
            {items && items.length === 0 ? <Empty title="No requests yet">Products you ask for show here with their review status.</Empty> : null}
            {items && items.length > 0 ? (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs text-muted">
                    <th className="px-5 py-3 font-medium">Product</th>
                    <th className="px-5 py-3 font-medium">Sent</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((r) => (
                    <tr key={r._id} className="border-b border-border align-top last:border-0">
                      <td className="px-5 py-3">
                        <p className="font-medium text-foreground">{r.title}</p>
                        <p className="text-xs text-muted">{[r.brand, r.category, r.ean].filter(Boolean).join(" · ")}</p>
                        {r.adminNote ? <p className="mt-1 text-xs text-foreground">Refurb Market: {r.adminNote}</p> : null}
                      </td>
                      <td className="px-5 py-3 text-muted">{shortDate(r.createdAt)}</td>
                      <td className="px-5 py-3">
                        <Pill tone={TONE[r.status]}>{r.status}</Pill>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : null}
          </Card>
        </div>
      </div>
    </Page>
  );
}
