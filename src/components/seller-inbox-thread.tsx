"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Archive, ArrowLeft } from "lucide-react";
import { api } from "@/lib/api";
import { dateTime } from "@/lib/format";
import { Button, Card, ErrorNote, Loading, Page, Pill } from "@/components/ui";
import { Composer, Conversation, type SellerThread } from "@/components/seller-inbox-chat";

export function SellerInboxThread({ id }: { id: string }) {
  const [t, setT] = useState<SellerThread | null>(null);
  const [error, setError] = useState("");
  const [closing, setClosing] = useState(false);
  const [closeError, setCloseError] = useState("");

  const load = useCallback(() => {
    api<{ thread: SellerThread }>(`/seller/inbox/${encodeURIComponent(id)}`)
      .then((r) => {
        setError("");
        setT(r.thread);
      })
      .catch((e) => setError(e.message));
  }, [id]);

  useEffect(load, [load]);

  async function send(body: string) {
    const r = await api<{ thread: SellerThread }>(`/seller/inbox/${encodeURIComponent(id)}/messages`, { method: "POST", body: { body } });
    setT(r.thread);
  }

  async function close() {
    setCloseError("");
    setClosing(true);
    try {
      const r = await api<{ thread: SellerThread }>(`/seller/inbox/${encodeURIComponent(id)}/close`, { method: "POST" });
      setT(r.thread);
    } catch (err) {
      setCloseError(err instanceof Error ? err.message : "Could not close.");
    } finally {
      setClosing(false);
    }
  }

  return (
    <Page>
      <Link href="/inbox" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Inbox
      </Link>

      {error ? <ErrorNote message={error} onRetry={load} /> : null}
      {!t && !error ? <Loading /> : null}

      {t ? (
        <>
          <header className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-3xl font-semibold tracking-tight text-foreground">{t.subject || "Conversation"}</h1>
                <Pill tone={t.status === "open" ? "mint" : "muted"}>{t.status === "open" ? "Open" : "Closed"}</Pill>
              </div>
              <p className="mt-1 text-sm text-muted">
                {t.customer.name || "Customer"}
                {t.orderId ? (
                  <>
                    {" · "}
                    <Link href={`/orders/${t.orderId}`} className="text-mint hover:underline">
                      Order {t.orderNumber}
                    </Link>
                  </>
                ) : null}
                {" · started "}
                {dateTime(t.createdAt)}
              </p>
            </div>
            {t.status === "open" ? (
              <Button variant="ghost" onClick={close} busy={closing}>
                <Archive className="h-4 w-4" />
                Close conversation
              </Button>
            ) : null}
          </header>

          {closeError ? <ErrorNote message={closeError} /> : null}

          <Card className="overflow-hidden">
            <Conversation messages={t.messages || []} />
            <Composer
              onSend={send}
              placeholder="Reply to the customer"
              note={t.status === "closed" ? <span className="text-brass">Sending reopens this conversation.</span> : "The customer sees this. Refurb Market can read it too."}
            />
          </Card>
        </>
      ) : null}
    </Page>
  );
}
