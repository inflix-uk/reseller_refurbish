"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronRight, Search, X } from "lucide-react";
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

type TabKey = "open" | "resolved" | "closed" | "all";
const TABS: ReadonlyArray<{ key: TabKey; label: string }> = [
  { key: "open", label: "Open" },
  { key: "resolved", label: "Resolved" },
  { key: "closed", label: "Closed" },
  { key: "all", label: "All" },
];

type Counts = { all: number; open: number; resolved: number; closed: number; unread: number; overdue: number; awaiting: number };

export function SellerDisputes() {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("open");
  const [q, setQ] = useState("");
  const [items, setItems] = useState<SellerCase[] | null>(null);
  const [counts, setCounts] = useState<Counts | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    const qs = new URLSearchParams();
    if (tab !== "all") qs.set("status", tab);
    if (q.trim()) qs.set("q", q.trim());
    api<{ items: SellerCase[]; counts: Counts }>(`/seller/disputes?${qs}`)
      .then((r) => {
        setError("");
        setItems(r.items);
        setCounts(r.counts);
      })
      .catch((e) => setError(e.message));
  }, [tab, q]);

  useEffect(() => {
    const t = setTimeout(load, q ? 250 : 0);
    return () => clearTimeout(t);
  }, [load, q]);

  return (
    <Page>
      <PageHeader title="Disputes" sub="Returns a customer escalated to Refurb Market. Add your side; Refurb Market decides the outcome." />

      {counts && (counts.awaiting > 0 || counts.unread > 0) ? (
        <div className="flex flex-wrap gap-2 text-sm">
          {counts.awaiting > 0 ? <Pill tone="brass">{counts.awaiting} need your reply</Pill> : null}
          {counts.overdue > 0 ? <Pill tone="danger">{counts.overdue} overdue</Pill> : null}
          {counts.unread > 0 ? <Pill tone="mint">{counts.unread} with new messages</Pill> : null}
        </div>
      ) : null}

      <UnderlineTabs
        tabs={TABS}
        value={tab}
        onChange={setTab}
        counts={counts ? { open: counts.open, resolved: counts.resolved, closed: counts.closed, all: counts.all } : {}}
        alert={counts && counts.awaiting > 0 ? { open: "brass" } : undefined}
      />

      <label className="flex w-full items-center gap-2 rounded-lg border border-border bg-ink px-3 py-2 text-sm text-muted focus-within:border-mint/50 md:w-[380px]">
        <Search className="h-4 w-4 shrink-0" />
        <input
          aria-label="Search disputes"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Dispute, order, customer or product"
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
          <Empty title={q ? "No disputes match" : tab === "open" ? "No open disputes" : "No disputes here"}>
            {q ? "Try another search." : "If a customer escalates a return, it shows here."}
          </Empty>
        ) : null}
        {items && items.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="border-b border-border bg-ink/40 text-xs text-muted">
                <tr>
                  <th className="px-5 py-3 font-medium">Dispute</th>
                  <th className="px-3 py-3 font-medium">Items</th>
                  <th className="px-3 py-3 font-medium">Customer</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-3 py-3 font-medium">Your reply</th>
                  <th className="px-3 py-3 font-medium">Opened</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody>
                {items.map((d) => (
                  <tr
                    key={d.id}
                    onClick={() => router.push(`/disputes/${d.id}`)}
                    className="group cursor-pointer border-b border-border transition-colors last:border-0 hover:bg-ink-hover/50"
                  >
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <UnreadDot on={d.unread} label="New message" />
                        <Link
                          href={`/disputes/${d.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className={`text-mint group-hover:underline ${d.unread ? "font-semibold" : "font-medium"}`}
                        >
                          {d.reference}
                        </Link>
                      </div>
                      <p className="font-mono text-[11px] text-muted">{d.orderNumber}</p>
                    </td>
                    <td className="max-w-[260px] px-3 py-3">
                      <p className="truncate font-medium text-foreground">{itemsSummary(d.items)}</p>
                      <p className="text-xs text-muted">{gbp(d.total)}</p>
                    </td>
                    <td className="max-w-[180px] truncate px-3 py-3 text-foreground">{d.customer.name || "—"}</td>
                    <td className="px-3 py-3">
                      <Pill tone={d.status === "open" || d.status === "escalated" ? "danger" : STATUS_TONE[d.status]}>{STATUS_LABEL[d.status]}</Pill>
                    </td>
                    <td className="px-3 py-3">
                      {d.awaitingSeller ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Pill tone="brass">Needs your reply</Pill>
                          <RespondBy respondBy={d.respondBy} />
                        </div>
                      ) : (
                        <span className="text-xs text-muted">{d.status === "open" ? "With Refurb Market" : "—"}</span>
                      )}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-muted tabular-nums">{shortDate(d.createdAt)}</td>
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
