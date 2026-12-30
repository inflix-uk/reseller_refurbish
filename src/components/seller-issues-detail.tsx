"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, CircleCheck } from "lucide-react";
import { api } from "@/lib/api";
import { dateTime } from "@/lib/format";
import { Card, ErrorNote, Loading, Page, Pill } from "@/components/ui";
import { Composer, Conversation, type SellerCase } from "@/components/seller-inbox-chat";
import { ISSUE_CATEGORY_LABEL, ISSUE_STATUS } from "@/components/seller-issues";

export function SellerIssueDetail({ id }: { id: string }) {
  const [c, setC] = useState<SellerCase | null>(null);
  const [error, setError] = useState("");
  const sent = useSearchParams().has("sent");

  const load = useCallback(() => {
    api<{ case: SellerCase }>(`/seller/issues/${encodeURIComponent(id)}`)
      .then((r) => {
        setError("");
        setC(r.case);
      })
      .catch((e) => setError(e.message));
  }, [id]);

  useEffect(load, [load]);

  async function send(body: string) {
    const r = await api<{ case: SellerCase }>(`/seller/issues/${encodeURIComponent(id)}/messages`, { method: "POST", body: { body } });
    setC(r.case);
  }

  return (
    <Page>
      <Link href="/report-issues" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Report issues
      </Link>

      {sent ? (
        <p className="inline-flex items-center gap-2 rounded-xl border border-mint/40 bg-mint-soft px-4 py-3 text-sm text-mint">
          <CircleCheck className="h-4 w-4" /> Sent. Refurb Market will reply here.
        </p>
      ) : null}

      {error ? <ErrorNote message={error} onRetry={load} /> : null}
      {!c && !error ? <Loading /> : null}

      {c ? (
        <>
          <header>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-3xl font-semibold tracking-tight text-foreground">{c.subject || "Issue"}</h1>
              <Pill tone={ISSUE_STATUS[c.status].tone}>{ISSUE_STATUS[c.status].label}</Pill>
            </div>
            <p className="mt-1 text-sm text-muted">
              {c.reference} · {ISSUE_CATEGORY_LABEL[c.category] || c.category}
              {c.orderId ? (
                <>
                  {" · "}
                  <Link href={`/orders/${c.orderId}`} className="text-mint hover:underline">
                    Order {c.orderNumber}
                  </Link>
                </>
              ) : null}
              {" · reported "}
              {dateTime(c.createdAt)}
            </p>
          </header>

          <Card className="overflow-hidden">
            <Conversation messages={c.messages || []} />
            {c.status === "closed" ? (
              <p className="border-t border-border px-5 py-4 text-sm text-muted">This issue is closed. Report a new one if you still need help.</p>
            ) : (
              <Composer
                onSend={send}
                placeholder="Add more detail or reply"
                note={c.status === "resolved" ? <span className="text-brass">Replying reopens this issue.</span> : "Refurb Market sees this."}
              />
            )}
          </Card>
        </>
      ) : null}
    </Page>
  );
}
