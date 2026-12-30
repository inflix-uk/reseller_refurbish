"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, ChevronRight, Search, X } from "lucide-react";
import { api } from "@/lib/api";
import { gbp, shortDate } from "@/lib/format";
import { Card, Empty, ErrorNote, Loading, Page, PageHeader, Pill } from "@/components/ui";
import {
  RespondBy,
  STATUS_LABEL,
  STATUS_TONE,
  UnderlineTabs,
  UnreadDot,
  itemsSummary,
  type SellerCase,
} from "@/components/seller-inbox-chat";

type TabKey = "open" | "overdue" | "accepted" | "refused" | "escalated" | "resolved" | "all";

const TABS: ReadonlyArray<{ key: TabKey; label: string }> = [
  { key: "open", label: "Needs answer" },
  { key: "overdue", label: "Overdue" },
  { key: "accepted", label: "Accepted" },
  { key: "refused", label: "Refused" },
  { key: "escalated", label: "Escalated" },
  { key: "resolved", label: "Resolved" },
  { key: "all", label: "All" },
];

type Counts = Record<"all" | "overdue" | "unread" | "open" | "accepted" | "refused" | "escalated" | "resolved" | "closed", number>;

export function SellerReturns() {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("open");
  const [q, setQ] = useState("");
  const [items, setItems] = useState<SellerCase[] | null>(null);
  const [counts, setCounts] = useState<Counts | null>(null);
  const [respondDays, setRespondDays] = useState(3);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    const qs = new URLSearchParams();
    if (tab !== "all") qs.set("status", tab);
    if (q.trim()) qs.set("q", q.trim());
    api<{ items: SellerCase[]; counts: Counts; respondDays: number }>(`/seller/returns?${qs}`)
      .then((r) => {
        setError("");
        setItems(r.items);
        setCounts(r.counts);
        setRespondDays(r.respondDays || 3);
      })
      .catch((e) => setError(e.message));
  }, [tab, q]);

  useEffect(() => {
    const t = setTimeout(load, q ? 250 : 0);
    return () => clearTimeout(t);
  }, [load, q]);

  const tabCounts: Partial<Record<TabKey, number>> = counts
    ? {
        open: counts.open,
        overdue: counts.overdue,
        accepted: counts.accepted,
        refused: counts.refused,
        escalated: counts.escalated,
        resolved: counts.resolved,
        all: counts.all,
      }
    : {};

  return (
    <Page>
      <PageHeader
        title="Returns"
        sub={`Customer return requests for your items. Answer each one within ${respondDays} days.`}
        actions={
          <Link
            href="/returns/guide"
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-mint transition-colors hover:bg-mint-soft"
          >
            <BookOpen className="h-4 w-4" />
            How returns work
          </Link>
        }
      />

      {counts && counts.unread > 0 ? (
        <p className="text-sm text-muted">
          <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-mint" />
          {counts.unread} return{counts.unread === 1 ? "" : "s"} with new activity
        </p>
      ) : null}

      <UnderlineTabs
        tabs={TABS}
        value={tab}
        onChange={setTab}
        counts={tabCounts}
        alert={{ open: "brass", overdue: "danger" }}
      />

      <label className="flex w-full items-center gap-2 rounded-lg border border-border bg-ink px-3 py-2 text-sm text-muted focus-within:border-mint/50 md:w-[380px]">
        <Search className="h-4 w-4 shrink-0" />
        <input
          aria-label="Search returns"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Return, order, customer or product"
          className="w-full bg-transparent text-foreground outline-none placeholder:text-muted"
        />
        {q ? (
          <button type="button" onClick={() => setQ("")} aria-label="Clear search" className="hover:text-foreground">
            <X className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </label>

      {error ? <ErrorNote message={error} onRetry={load} /> : null}

      <Card className="overflow-hidden">
        {!items && !error ? <Loading /> : null}
        {items && items.length === 0 ? (
          <Empty title={q || tab !== "all" ? "No returns here" : "No returns yet"}>
            {tab === "open" && !q
              ? "Nothing is waiting for your answer."
              : q
                ? "Try another search."
                : "When a customer asks to return one of your items, it shows here."}
          </Empty>
        ) : null}
        {items && items.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead className="border-b border-border bg-ink/40 text-xs text-muted">
                <tr>
                  <th className="px-5 py-3 font-medium">Return</th>
                  <th className="px-3 py-3 font-medium">Items</th>
                  <th className="px-3 py-3 font-medium">Customer</th>
                  <th className="px-3 py-3 font-medium">Reason</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-3 py-3 font-medium">Answer by</th>
                  <th className="px-3 py-3 font-medium">Requested</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody>
                {items.map((r) => (
                  <tr
                    key={r.id}
                    onClick={() => router.push(`/returns/${r.id}`)}
                    className="group cursor-pointer border-b border-border transition-colors last:border-0 hover:bg-ink-hover/50"
                  >
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <UnreadDot on={r.unread} label="New activity" />
                        <Link
                          href={`/returns/${r.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className={`text-mint group-hover:underline ${r.unread ? "font-semibold" : "font-medium"}`}
                        >
                          {r.reference}
                        </Link>
                      </div>
                      <p className="font-mono text-[11px] text-muted">{r.orderNumber}</p>
                    </td>
                    <td className="max-w-[260px] px-3 py-3">
                      <p className="truncate font-medium text-foreground" title={itemsSummary(r.items)}>
                        {itemsSummary(r.items)}
                      </p>
                      <p className="text-xs text-muted">{gbp(r.total)}</p>
                    </td>
                    <td className="max-w-[180px] truncate px-3 py-3 text-foreground">{r.customer.name || "—"}</td>
                    <td className="max-w-[200px] truncate px-3 py-3 text-foreground" title={r.reason}>
                      {r.reason || "—"}
                    </td>
                    <td className="px-3 py-3">
                      <Pill tone={STATUS_TONE[r.status]}>{STATUS_LABEL[r.status]}</Pill>
                    </td>
                    <td className="px-3 py-3">
                      {r.status === "open" ? <RespondBy respondBy={r.respondBy} /> : <span className="text-xs text-muted">Answered</span>}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-muted tabular-nums">{shortDate(r.createdAt)}</td>
                    <td className="px-5 py-3 text-right">
                      <ChevronRight className="ml-auto h-4 w-4 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </Card>
    </Page>
  );
}
