"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, CircleCheck, PackageCheck, Scale, Truck } from "lucide-react";
import { api } from "@/lib/api";
import { dateTime, gbp } from "@/lib/format";
import { Button, Card, ErrorNote, Field, Loading, Page, Pill, inputCls } from "@/components/ui";
import {
  Composer,
  Conversation,
  OUTCOME_LABEL,
  RespondBy,
  STATUS_LABEL,
  STATUS_TONE,
  type CaseItem,
  type Resolution,
  type SellerCase,
} from "@/components/seller-inbox-chat";

/** Items a case is about, with the total. */
export function CaseItemsCard({ items, total, title = "Items" }: { items: CaseItem[]; total: number; title?: string }) {
  return (
    <Card className="overflow-hidden">
      <h2 className="border-b border-border px-5 py-3 text-sm font-semibold text-foreground">{title}</h2>
      <ul>
        {items.map((i, n) => (
          <li key={`${i.variantId}-${n}`} className="flex items-center gap-4 border-b border-border px-5 py-3.5 last:border-0">
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-foreground">{i.productName || "Item"}</p>
              <p className="truncate text-xs text-muted">{i.variantName}</p>
            </div>
            <div className="text-right text-sm">
              <p className="text-foreground">
                {i.qty} × {gbp(i.unitPrice)}
              </p>
              <p className="text-xs text-muted">{gbp(i.total)}</p>
            </div>
          </li>
        ))}
      </ul>
      <div className="flex justify-between border-t border-border px-5 py-3 text-sm font-semibold text-foreground">
        <span>Total</span>
        <span>{gbp(total)}</span>
      </div>
    </Card>
  );
}

/** What was decided on a case. */
export function ResolutionSummary({ r }: { r: Resolution }) {
  const refund = r.outcome === "refund" || r.outcome === "partial_refund";
  return (
    <dl className="space-y-1.5 text-sm">
      <div className="flex justify-between gap-3">
        <dt className="text-muted">Outcome</dt>
        <dd className="text-foreground">{r.outcome ? OUTCOME_LABEL[r.outcome] : "—"}</dd>
      </div>
      {refund ? (
        <div className="flex justify-between gap-3">
          <dt className="text-muted">Refund</dt>
          <dd className="font-medium text-foreground">{gbp(r.refundAmount)}</dd>
        </div>
      ) : null}
      <div className="flex justify-between gap-3">
        <dt className="text-muted">Decided by</dt>
        <dd className="text-foreground">{r.decidedBy === "admin" ? "Refurb Market" : r.decidedBy === "seller" ? "You" : "—"}</dd>
      </div>
      {r.at ? (
        <div className="flex justify-between gap-3">
          <dt className="text-muted">On</dt>
          <dd className="text-foreground">{dateTime(r.at)}</dd>
        </div>
      ) : null}
      {r.note ? <p className="rounded-lg bg-ink px-3 py-2 text-muted">“{r.note}”</p> : null}
    </dl>
  );
}

const OUTCOMES = [
  { key: "refund", label: "Refund" },
  { key: "replacement", label: "Replacement" },
  { key: "repair", label: "Repair" },
] as const;

function Decision({ c, onDone }: { c: SellerCase; onDone: (c: SellerCase) => void }) {
  const max = c.maxRefund ?? c.total;
  const [mode, setMode] = useState<"accept" | "refuse">("accept");
  const [outcome, setOutcome] = useState<(typeof OUTCOMES)[number]["key"]>("refund");
  const [amount, setAmount] = useState(max.toFixed(2));
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    let body: Record<string, unknown>;
    if (mode === "accept") {
      body = { outcome, note: note.trim() };
      if (outcome === "refund") {
        const n = Number(amount);
        if (!Number.isFinite(n) || n <= 0) return setError("Enter the refund amount.");
        if (n > max) return setError(`The refund can't be more than ${gbp(max)}.`);
        body.refundAmount = Math.round(n * 100) / 100;
      }
    } else {
      if (!note.trim()) return setError("Tell the customer why you are refusing.");
      body = { note: note.trim() };
    }
    setBusy(true);
    try {
      const r = await api<{ case: SellerCase }>(`/seller/returns/${encodeURIComponent(c.id)}/${mode}`, { method: "POST", body });
      onDone(r.case);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-foreground">Your answer</h2>
        <RespondBy respondBy={c.respondBy} />
      </div>
      <div className="mt-3 grid grid-cols-2 rounded-lg border border-border bg-ink p-0.5" role="tablist">
        {(["accept", "refuse"] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => {
              setMode(m);
              setError("");
            }}
            className={`rounded-md py-1.5 text-sm transition-colors ${
              mode === m ? "bg-ink-hover font-medium text-foreground shadow-sm" : "text-muted hover:text-foreground"
            }`}
          >
            {m === "accept" ? "Accept" : "Refuse"}
          </button>
        ))}
      </div>
      <form onSubmit={submit} className="mt-4 space-y-3" noValidate>
        {mode === "accept" ? (
          <>
            <Field label="What will you offer?" htmlFor="outcome">
              <select id="outcome" value={outcome} onChange={(e) => setOutcome(e.target.value as typeof outcome)} className={inputCls}>
                {OUTCOMES.map((o) => (
                  <option key={o.key} value={o.key}>
                    {o.label}
                  </option>
                ))}
              </select>
            </Field>
            {outcome === "refund" ? (
              <Field label="Refund amount (£)" htmlFor="amount" hint={`Up to ${gbp(max)}. Refunds come out of your balance.`}>
                <input
                  id="amount"
                  type="number"
                  inputMode="decimal"
                  min={0.01}
                  max={max}
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className={inputCls}
                />
              </Field>
            ) : null}
            <Field label="Note to the customer (optional)" htmlFor="note">
              <textarea id="note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} className={inputCls} placeholder="e.g. Please use the prepaid label." />
            </Field>
          </>
        ) : (
          <Field label="Why are you refusing?" htmlFor="note" hint="The customer sees this and can ask Refurb Market to step in.">
            <textarea id="note" rows={4} value={note} onChange={(e) => setNote(e.target.value)} className={inputCls} />
          </Field>
        )}
        {error ? <p className="text-sm text-danger">{error}</p> : null}
        <Button type="submit" busy={busy} variant={mode === "refuse" ? "danger" : "primary"} className="w-full">
          {mode === "accept" ? "Accept return" : "Refuse return"}
        </Button>
      </form>
    </Card>
  );
}

export function SellerReturnDetail({ id }: { id: string }) {
  const [c, setC] = useState<SellerCase | null>(null);
  const [error, setError] = useState("");
  const [receiving, setReceiving] = useState(false);
  const [actionError, setActionError] = useState("");

  const load = useCallback(() => {
    api<{ case: SellerCase }>(`/seller/returns/${encodeURIComponent(id)}`)
      .then((r) => {
        setError("");
        setC(r.case);
      })
      .catch((e) => setError(e.message));
  }, [id]);

  useEffect(load, [load]);

  async function received() {
    setActionError("");
    setReceiving(true);
    try {
      const r = await api<{ case: SellerCase }>(`/seller/returns/${encodeURIComponent(id)}/received`, { method: "POST" });
      setC(r.case);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setReceiving(false);
    }
  }

  async function send(body: string) {
    const r = await api<{ case: SellerCase }>(`/seller/returns/${encodeURIComponent(id)}/messages`, { method: "POST", body: { body } });
    setC(r.case);
  }

  return (
    <Page>
      <Link href="/returns" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Returns
      </Link>

      {error ? <ErrorNote message={error} onRetry={load} /> : null}
      {!c && !error ? <Loading /> : null}

      {c ? (
        <>
          <header className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-semibold tracking-tight text-foreground">Return {c.reference}</h1>
            <Pill tone={STATUS_TONE[c.status]}>{STATUS_LABEL[c.status]}</Pill>
            {c.status === "open" ? <RespondBy respondBy={c.respondBy} /> : null}
            <span className="text-sm text-muted">Requested {dateTime(c.createdAt)}</span>
          </header>

          {c.status === "open" && c.overdue ? (
            <ErrorNote message="This return is past its answer time. Answer now, or Refurb Market may decide for you." />
          ) : null}

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
            <div className="space-y-6">
              <CaseItemsCard items={c.items} total={c.total} title="Items to return" />

              <Card className="p-5">
                <h2 className="text-sm font-semibold text-foreground">Reason</h2>
                <p className="mt-2 text-sm text-foreground">{c.reason || "—"}</p>
                {c.details ? <p className="mt-2 text-sm whitespace-pre-wrap text-muted">{c.details}</p> : null}
              </Card>

              <Card className="overflow-hidden">
                <h2 className="border-b border-border px-5 py-3 text-sm font-semibold text-foreground">Conversation</h2>
                <Conversation messages={c.messages || []} />
                {c.status === "closed" ? (
                  <p className="border-t border-border px-5 py-4 text-sm text-muted">This return is closed.</p>
                ) : (
                  <Composer onSend={send} placeholder="Message the customer" note="The customer sees this." />
                )}
              </Card>
            </div>

            <div className="space-y-6">
              {c.status === "open" ? <Decision c={c} onDone={setC} /> : null}

              {c.status !== "open" && c.resolution ? (
                <Card className="p-5">
                  <h2 className="text-sm font-semibold text-foreground">Decision</h2>
                  <div className="mt-3">
                    <ResolutionSummary r={c.resolution} />
                  </div>
                </Card>
              ) : null}

              {c.status === "accepted" || c.status === "resolved" ? (
                <Card className="p-5">
                  <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <Truck className="h-4 w-4 text-mint" /> Item coming back
                  </h2>
                  {c.returnTracking ? (
                    <dl className="mt-3 space-y-1 text-sm">
                      <div className="flex justify-between">
                        <dt className="text-muted">Carrier</dt>
                        <dd className="text-foreground">{c.returnTracking.carrier || "—"}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-muted">Tracking</dt>
                        <dd className="font-mono text-foreground">{c.returnTracking.number}</dd>
                      </div>
                      {c.returnTracking.at ? (
                        <div className="flex justify-between">
                          <dt className="text-muted">Sent</dt>
                          <dd className="text-foreground">{dateTime(c.returnTracking.at)}</dd>
                        </div>
                      ) : null}
                    </dl>
                  ) : (
                    <p className="mt-2 text-sm text-muted">The customer hasn&apos;t added tracking yet.</p>
                  )}
                  {c.status === "accepted" ? (
                    <>
                      {actionError ? <p className="mt-3 text-sm text-danger">{actionError}</p> : null}
                      <Button onClick={received} busy={receiving} className="mt-4 w-full">
                        <PackageCheck className="h-4 w-4" />
                        Mark item received
                      </Button>
                    </>
                  ) : (
                    <p className="mt-3 inline-flex items-center gap-1.5 text-sm text-mint">
                      <CircleCheck className="h-4 w-4" /> Return finished
                    </p>
                  )}
                </Card>
              ) : null}

              {c.dispute ? (
                <Card className="p-5">
                  <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <Scale className="h-4 w-4 text-danger" /> Dispute
                  </h2>
                  <p className="mt-2 text-sm text-muted">The customer asked Refurb Market to step in.</p>
                  <Link href={`/disputes/${c.dispute.id}`} className="mt-3 inline-flex text-sm font-medium text-mint hover:underline">
                    Open dispute {c.dispute.reference}
                  </Link>
                </Card>
              ) : null}

              <Card className="p-5">
                <h2 className="text-sm font-semibold text-foreground">Customer</h2>
                <p className="mt-2 text-sm text-foreground">{c.customer.name || "—"}</p>
                {c.orderId ? (
                  <Link href={`/orders/${c.orderId}`} className="mt-1 inline-flex text-sm text-mint hover:underline">
                    Order {c.orderNumber}
                  </Link>
                ) : (
                  <p className="mt-1 text-sm text-muted">Order {c.orderNumber || "—"}</p>
                )}
              </Card>
            </div>
          </div>
        </>
      ) : null}
    </Page>
  );
}
