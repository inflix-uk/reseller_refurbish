"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ChevronRight, Flag } from "lucide-react";
import { api } from "@/lib/api";
import { shortDate } from "@/lib/format";
import { Button, Card, Empty, ErrorNote, Field, Loading, Page, PageHeader, Pill, inputCls } from "@/components/ui";
import { UnderlineTabs, UnreadDot, type CaseStatus, type SellerCase } from "@/components/seller-inbox-chat";
import { OrderSelect, useOrderOptions } from "@/components/seller-inbox";

export const ISSUE_CATEGORY_LABEL: Record<string, string> = {
  payouts: "Payouts and balance",
  listings: "Listings and stock",
  orders: "Orders and delivery",
  account: "My account",
  other: "Something else",
};

/** Issues are open until Refurb Market resolves them. */
export const ISSUE_STATUS: Record<CaseStatus, { label: string; tone: "mint" | "brass" | "danger" | "muted" }> = {
  open: { label: "Open", tone: "brass" },
  accepted: { label: "In progress", tone: "mint" },
  refused: { label: "Declined", tone: "muted" },
  escalated: { label: "In progress", tone: "mint" },
  resolved: { label: "Resolved", tone: "muted" },
  closed: { label: "Closed", tone: "muted" },
};

function ReportForm({ onCreated }: { onCreated: (c: SellerCase) => void }) {
  const { orders, error: ordersError } = useOrderOptions();
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("other");
  const [orderId, setOrderId] = useState("");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!subject.trim()) return setError("Enter a subject.");
    if (!details.trim()) return setError("Describe the issue.");
    setBusy(true);
    try {
      const r = await api<{ case: SellerCase }>("/seller/issues", {
        method: "POST",
        body: { subject: subject.trim(), category, orderId: orderId || undefined, details: details.trim() },
      });
      setSubject("");
      setDetails("");
      setOrderId("");
      setCategory("other");
      onCreated(r.case);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="p-5">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <Flag className="h-4 w-4 text-brass" /> Report an issue
      </h2>
      <p className="mt-1 text-sm text-muted">Tell Refurb Market about a problem. We reply here.</p>
      <form onSubmit={submit} className="mt-4 space-y-3" noValidate>
        <Field label="Subject" htmlFor="issue-subject">
          <input id="issue-subject" value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={160} className={inputCls} placeholder="e.g. Payout missing for May" />
        </Field>
        <Field label="Category" htmlFor="issue-category">
          <select id="issue-category" value={category} onChange={(e) => setCategory(e.target.value)} className={inputCls}>
            {Object.entries(ISSUE_CATEGORY_LABEL).map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Order (optional)" htmlFor="issue-order">
          <OrderSelect id="issue-order" value={orderId} onChange={setOrderId} orders={orders} optional />
        </Field>
        {ordersError ? <p className="text-xs text-danger">{ordersError}</p> : null}
        <Field label="Details" htmlFor="issue-details">
          <textarea id="issue-details" rows={5} value={details} onChange={(e) => setDetails(e.target.value)} maxLength={4000} className={inputCls} placeholder="What happened, and what you expected" />
        </Field>
        {error ? <p className="text-sm text-danger">{error}</p> : null}
        <Button type="submit" busy={busy} className="w-full">
          Send to Refurb Market
        </Button>
      </form>
    </Card>
  );
}

type TabKey = "open" | "resolved" | "all";
const TABS: ReadonlyArray<{ key: TabKey; label: string }> = [
  { key: "open", label: "Open" },
  { key: "resolved", label: "Resolved" },
  { key: "all", label: "All" },
];
type Counts = { all: number; open: number; resolved: number; closed: number; unread: number };

export function SellerIssues() {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("open");
  const [items, setItems] = useState<SellerCase[] | null>(null);
  const [counts, setCounts] = useState<Counts | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    const qs = new URLSearchParams();
    if (tab !== "all") qs.set("status", tab);
    api<{ items: SellerCase[]; counts: Counts }>(`/seller/issues?${qs}`)
      .then((r) => {
        setError("");
        setItems(r.items);
        setCounts(r.counts);
      })
      .catch((e) => setError(e.message));
  }, [tab]);

  useEffect(load, [load]);

  return (
    <Page>
      <PageHeader
        title="Report issues"
        sub="Problems with payouts, listings, orders or your account. Refurb Market replies here."
        actions={counts && counts.unread > 0 ? <Pill tone="mint">{counts.unread} new repl{counts.unread === 1 ? "y" : "ies"}</Pill> : null}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-4">
          <UnderlineTabs
            tabs={TABS}
            value={tab}
            onChange={setTab}
            counts={counts ? { open: counts.open, resolved: counts.resolved + counts.closed, all: counts.all } : {}}
          />
          {error ? <ErrorNote message={error} onRetry={load} /> : null}
          <Card className="overflow-hidden">
            {!items && !error ? <Loading /> : null}
            {items && items.length === 0 ? (
              <Empty title={tab === "open" ? "No open issues" : "Nothing here"}>Issues you report show here with our replies.</Empty>
            ) : null}
            {items && items.length > 0 ? (
              <ul className="divide-y divide-border">
                {items.map((c) => {
                  const s = ISSUE_STATUS[c.status];
                  return (
                    <li key={c.id}>
                      <button
                        type="button"
                        onClick={() => router.push(`/report-issues/${c.id}`)}
                        className="group flex w-full items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-ink-hover/50"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <UnreadDot on={c.unread} label="New reply" />
                            <p className={`truncate text-sm text-foreground ${c.unread ? "font-semibold" : "font-medium"}`}>{c.subject}</p>
                          </div>
                          <p className="truncate text-xs text-muted">
                            {c.reference} · {ISSUE_CATEGORY_LABEL[c.category] || c.category}
                            {c.orderNumber ? ` · Order ${c.orderNumber}` : ""} · {shortDate(c.createdAt)}
                          </p>
                        </div>
                        <Pill tone={s.tone}>{s.label}</Pill>
                        <ChevronRight className="h-4 w-4 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </Card>
        </div>

        <div>
          <ReportForm
            onCreated={(c) => {
              router.push(`/report-issues/${c.id}?sent=1`);
            }}
          />
          <p className="mt-3 text-xs text-muted">
            A question for a customer? Use your{" "}
            <Link href="/inbox" className="text-mint hover:underline">
              Inbox
            </Link>
            .
          </p>
        </div>
      </div>
    </Page>
  );
}
