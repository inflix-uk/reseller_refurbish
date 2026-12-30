"use client";

import { useCallback, useEffect, useState } from "react";
import { BadgePercent, Check, Copy, ExternalLink, Handshake, Info, Mail, Send, Sparkles } from "lucide-react";
import { api } from "@/lib/api";
import { shortDate } from "@/lib/format";
import { Button, Card, Empty, ErrorNote, Loading, Page, PageHeader, Pill, inputCls } from "@/components/ui";

type PartnerOffer = {
  id: string;
  title: string;
  partner: string;
  description: string;
  benefit: string;
  code: string;
  link: string;
  perks: string[];
  terms: string;
  example: boolean;
  request: { id: string; status: "new" | "contacted" | "closed"; at: string } | null;
};

const STEPS = [
  { icon: Send, title: "Request the partnership", body: "We pass your request to the partner and confirm you sell on Refurb Market." },
  { icon: Copy, title: "Quote the code", body: "Where an offer has a code, use it on the partner’s site or when they contact you." },
  { icon: Mail, title: "Use your seller email", body: "Partners check it to confirm you sell on Refurb Market." },
];

export function SellerPartnerships() {
  const [items, setItems] = useState<PartnerOffer[] | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    api<{ items: PartnerOffer[] }>("/seller/partnerships")
      .then((r) => {
        setError("");
        setItems(r.items);
      })
      .catch((e) => setError(e.message));
  }, []);

  useEffect(load, [load]);

  const onRequested = (id: string, request: PartnerOffer["request"]) =>
    setItems((prev) => (prev || []).map((o) => (o.id === id ? { ...o, request } : o)));

  return (
    <Page>
      <PageHeader title="Partnerships" sub="Offers from partners for businesses selling on Refurb Market." />

      {error ? <ErrorNote message={error} onRetry={load} /> : null}

      {items === null && !error ? (
        <Loading label="Loading offers" />
      ) : items && items.length === 0 ? (
        <Card>
          <Empty title="No partner offers right now">New offers from partners will appear here.</Empty>
        </Card>
      ) : (
        (items || []).map((o) => <OfferCard key={o.id} o={o} onRequested={onRequested} />)
      )}

      <section className="grid gap-3 md:grid-cols-3">
        {STEPS.map((s, i) => (
          <div key={s.title} className="flex gap-3 rounded-2xl border border-border bg-ink-raised p-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ink-hover text-muted">
              <s.icon className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-medium text-foreground">
                <span className="mr-1.5 text-muted tabular-nums">{i + 1}.</span>
                {s.title}
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted">{s.body}</p>
            </div>
          </div>
        ))}
      </section>

      <p className="flex items-start gap-1.5 text-xs text-muted">
        <Info className="mt-px h-3.5 w-3.5 shrink-0" />
        Offers are provided by the partners and taken up with them. Refurb Market may receive a referral fee when you take up an offer.
      </p>
    </Page>
  );
}

function OfferCard({ o, onRequested }: { o: PartnerOffer; onRequested: (id: string, r: PartnerOffer["request"]) => void }) {
  const [copied, setCopied] = useState(false);
  const [asking, setAsking] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(t);
  }, [copied]);

  async function request() {
    setBusy(true);
    setError("");
    try {
      const r = await api<{ request: NonNullable<PartnerOffer["request"]> }>(`/seller/partnerships/${o.id}/request`, {
        method: "POST",
        body: { note: note.trim() },
      });
      onRequested(o.id, r.request);
      setAsking(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not send the request.");
    } finally {
      setBusy(false);
    }
  }

  const open = o.request && o.request.status !== "closed";
  const initials = o.partner.replace(/\(.*?\)/g, "").trim().split(/\s+/).map((w) => w[0]).join("").slice(0, 3).toUpperCase();

  return (
    <section className="relative grid overflow-hidden rounded-2xl border border-border bg-ink-raised lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="relative p-6">
        <div className="pointer-events-none absolute -top-24 -left-16 h-56 w-56 rounded-full bg-mint/10 blur-3xl" />
        <div className="relative flex items-start gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-border bg-ink text-sm font-bold tracking-tight text-mint">
            {initials || <Handshake className="h-5 w-5" />}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold text-foreground">{o.title}</h2>
              {o.example ? (
                <Pill tone="brass">Example offer</Pill>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-mint-soft px-2 py-0.5 text-[11px] font-semibold text-mint">
                  <Sparkles className="h-3 w-3" /> For Refurb Market sellers
                </span>
              )}
            </div>
            <p className="text-sm text-muted">{o.partner}</p>
          </div>
        </div>
        {o.description ? <p className="relative mt-4 max-w-3xl text-sm leading-relaxed text-muted">{o.description}</p> : null}
        {o.perks.length ? (
          <ul className="relative mt-4 flex flex-wrap gap-2">
            {o.perks.map((p) => (
              <li key={p} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-ink px-2.5 py-1 text-xs text-foreground">
                <Check className="h-3 w-3 text-mint" /> {p}
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <div className="relative flex flex-col justify-center gap-4 border-t border-dashed border-border bg-ink/60 p-6 lg:border-t-0 lg:border-l">
        <span className="absolute -top-3 -left-3 hidden h-6 w-6 rounded-full border border-border bg-background lg:block" />
        <span className="absolute -bottom-3 -left-3 hidden h-6 w-6 rounded-full border border-border bg-background lg:block" />

        {o.benefit ? (
          <div className="flex items-center gap-2 text-brass">
            <BadgePercent className="h-5 w-5 shrink-0" />
            <span className="text-2xl font-semibold tracking-tight">{o.benefit}</span>
          </div>
        ) : null}

        {o.code ? (
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted">Code</span>
            <code className="min-w-0 flex-1 truncate rounded-lg border border-dashed border-mint/50 bg-mint-soft/40 px-3 py-2 text-center font-mono text-sm font-bold tracking-[0.15em] text-foreground">
              {o.code}
            </code>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(o.code);
                setCopied(true);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-medium transition-colors ${
                copied ? "bg-mint-soft text-mint" : "text-foreground hover:bg-ink-hover"
              }`}
              aria-live="polite"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
        ) : null}

        {open ? (
          <div className="flex items-center gap-2">
            <Pill tone="mint">Requested {shortDate(o.request?.at)}</Pill>
            {o.request?.status === "contacted" ? <Pill>Partner in touch</Pill> : null}
          </div>
        ) : asking ? (
          <div className="space-y-2">
            <label htmlFor={`note-${o.id}`} className="block text-xs font-medium text-muted">
              Note for the partner (optional)
            </label>
            <textarea
              id={`note-${o.id}`}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
              maxLength={1000}
              placeholder="e.g. we ship about 200 phones a month"
              className={inputCls}
            />
            <div className="flex gap-2">
              <Button busy={busy} onClick={request} className="flex-1">
                Send request
              </Button>
              <Button variant="ghost" onClick={() => setAsking(false)} disabled={busy}>
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <Button onClick={() => setAsking(true)}>
            <Send className="h-4 w-4" /> Request this partnership
          </Button>
        )}
        {error ? <p className="text-xs text-danger">{error}</p> : null}

        {o.link ? (
          <a
            href={o.link}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-ink-hover"
          >
            Visit partner <ExternalLink className="h-4 w-4" />
          </a>
        ) : null}
        {o.terms ? <p className="text-xs leading-relaxed text-muted">{o.terms}</p> : null}
      </div>
    </section>
  );
}
