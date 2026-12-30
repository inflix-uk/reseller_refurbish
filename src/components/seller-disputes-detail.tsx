"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, Scale } from "lucide-react";
import { api } from "@/lib/api";
import { dateTime } from "@/lib/format";
import { Button, Card, ErrorNote, Field, Loading, Page, Pill, inputCls } from "@/components/ui";
import { Conversation, RespondBy, STATUS_LABEL, STATUS_TONE, type SellerCase } from "@/components/seller-inbox-chat";
import { CaseItemsCard, ResolutionSummary } from "@/components/seller-returns-detail";

function Reply({ id, onDone }: { id: string; onDone: (c: SellerCase) => void }) {
  const [body, setBody] = useState("");
  const [evidence, setEvidence] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!body.trim() && !evidence.trim()) return setError("Write your reply first.");
    setBusy(true);
    try {
      const r = await api<{ case: SellerCase }>(`/seller/disputes/${encodeURIComponent(id)}/messages`, {
        method: "POST",
        body: { body: body.trim(), evidence: evidence.trim() },
      });
      setBody("");
      setEvidence("");
      onDone(r.case);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3 border-t border-border p-4" noValidate>
      <Field label="Your reply" htmlFor="reply">
        <textarea id="reply" rows={4} value={body} onChange={(e) => setBody(e.target.value)} maxLength={4000} className={inputCls} placeholder="Explain what happened" />
      </Field>
      <Field label="Evidence (optional)" htmlFor="evidence" hint="Dispatch tracking, IMEI, photos you can share by link, test reports.">
        <textarea id="evidence" rows={3} value={evidence} onChange={(e) => setEvidence(e.target.value)} maxLength={4000} className={inputCls} />
      </Field>
      {error ? <p className="text-sm text-danger">{error}</p> : null}
      <div className="flex items-center gap-3">
        <p className="text-xs text-muted">The customer and Refurb Market see this.</p>
        <Button type="submit" busy={busy} className="ml-auto">
          Send reply
        </Button>
      </div>
    </form>
  );
}

export function SellerDisputeDetail({ id }: { id: string }) {
  const [c, setC] = useState<SellerCase | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    api<{ case: SellerCase }>(`/seller/disputes/${encodeURIComponent(id)}`)
      .then((r) => {
        setError("");
        setC(r.case);
      })
      .catch((e) => setError(e.message));
  }, [id]);

  useEffect(load, [load]);

  const finished = c ? c.status === "resolved" || c.status === "closed" : false;

  return (
    <Page>
      <Link href="/disputes" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Disputes
      </Link>

      {error ? <ErrorNote message={error} onRetry={load} /> : null}
      {!c && !error ? <Loading /> : null}

      {c ? (
        <>
          <header className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-semibold tracking-tight text-foreground">Dispute {c.reference}</h1>
            <Pill tone={finished ? STATUS_TONE[c.status] : "danger"}>{STATUS_LABEL[c.status]}</Pill>
            {c.awaitingSeller ? <RespondBy respondBy={c.respondBy} /> : null}
            <span className="text-sm text-muted">Opened {dateTime(c.createdAt)}</span>
          </header>

          <div className="flex items-start gap-3 rounded-xl border border-border bg-ink-raised px-5 py-4 text-sm">
            <Scale className="mt-0.5 h-4 w-4 shrink-0 text-brass" />
            <p className="text-muted">
              Refurb Market decides the outcome. Reply with your side and any evidence
              {c.awaitingSeller ? " before the time runs out" : ""}. Refunds decided here come out of your balance.
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
            <Card className="overflow-hidden">
              <h2 className="border-b border-border px-5 py-3 text-sm font-semibold text-foreground">Conversation</h2>
              <Conversation messages={c.messages || []} />
              {finished ? (
                <p className="border-t border-border px-5 py-4 text-sm text-muted">This dispute is finished.</p>
              ) : (
                <Reply id={c.id} onDone={setC} />
              )}
            </Card>

            <div className="space-y-6">
              {c.resolution && finished ? (
                <Card className="p-5">
                  <h2 className="text-sm font-semibold text-foreground">Outcome</h2>
                  <div className="mt-3">
                    <ResolutionSummary r={c.resolution} />
                  </div>
                </Card>
              ) : null}

              <Card className="p-5">
                <h2 className="text-sm font-semibold text-foreground">Why the customer escalated</h2>
                <p className="mt-2 text-sm whitespace-pre-wrap text-foreground">{c.details || c.reason || "—"}</p>
              </Card>

              <CaseItemsCard items={c.items} total={c.total} />

              <Card className="space-y-2 p-5 text-sm">
                <h2 className="font-semibold text-foreground">Linked</h2>
                {c.parent ? (
                  <p>
                    <Link href={`/returns/${c.parent.id}`} className="text-mint hover:underline">
                      Return {c.parent.reference}
                    </Link>{" "}
                    <span className="text-muted">· {STATUS_LABEL[c.parent.status]}</span>
                  </p>
                ) : null}
                {c.orderId ? (
                  <p>
                    <Link href={`/orders/${c.orderId}`} className="text-mint hover:underline">
                      Order {c.orderNumber}
                    </Link>
                  </p>
                ) : null}
                <p className="text-muted">Customer: {c.customer.name || "—"}</p>
              </Card>
            </div>
          </div>
        </>
      ) : null}
    </Page>
  );
}
