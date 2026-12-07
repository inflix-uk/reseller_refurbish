"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowLeft,
  Check,
  ChevronRight,
  CircleDot,
  FileCheck2,
  Flag,
  Gavel,
  Hourglass,
  Lock,
  MessageSquare,
  MessageSquarePlus,
  TriangleAlert,
  User,
  type LucideIcon,
} from "lucide-react";
import { AskA1Modal } from "@/components/ask-a1-modal";
import { dayFmt, gbp, ItemIcon, STATUS_META, statusKey } from "@/components/disputes-page";
import { monthsAfter, type Dispute } from "@/lib/disputes-data";
import { addThread, lastMessage, useThreads } from "@/lib/inbox-data";

const stamp = (d: Date) =>
  `${dayFmt(d)}, ${d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;
const shortDay = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });

function headline(x: Dispute) {
  const what =
    x.reason === "Payment dispute"
      ? "The customer has disputed this payment"
      : x.reason === "Item not received"
        ? "The customer says the item was not received"
        : x.reason === "Not as described"
          ? "The customer says the item is not as described"
          : "The customer says the item is faulty";
  return `${what} on Order ${x.id}.`;
}

function explanation(x: Dispute) {
  if (x.status === "needs_response") return "Add your evidence before the deadline. A1 reviews it and handles the customer and the bank for you.";
  if (x.status === "under_review") return "Your evidence is with A1 for review. You’ll be told the outcome here and by email.";
  return x.outcome === "lost"
    ? "Resolved for the customer. Up to the assigned amount has been deducted from your balance. That’s only what you still held on this order; your ledger shows the exact figure."
    : "Resolved in your favour. Any money held for this case has been released to your balance.";
}

export function DisputeDetailView({ x }: { x: Dispute }) {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const threads = useThreads().filter((t) => t.ref === x.id);
  const meta = STATUS_META[statusKey(x)];
  const closed = x.status === "closed";

  const stage = x.status === "needs_response" ? 1 : x.status === "under_review" ? 2 : 3;
  const steps: Array<{ icon: LucideIcon; label: string; sub: string }> = [
    { icon: Flag, label: "Case opened", sub: shortDay(x.openedAt) },
    {
      icon: FileCheck2,
      label: "Your evidence",
      sub: x.timeline.find((e) => e.label === "You submitted evidence")
        ? `Sent ${shortDay(x.timeline.find((e) => e.label === "You submitted evidence")!.at)}`
        : stage === 1
          ? "Waiting on you"
          : "Not needed",
    },
    { icon: Gavel, label: "A1 review", sub: stage === 2 ? "In progress" : stage > 2 ? "Done" : "Next" },
    {
      icon: closed ? (x.outcome === "won" ? Check : TriangleAlert) : Hourglass,
      label: closed ? (x.outcome === "won" ? "Won" : "Lost") : "Outcome",
      sub: closed ? shortDay(x.closedAt!) : "Pending",
    },
  ];

  return (
    <div className="animate-fade-up w-full space-y-6 px-6 py-8 lg:px-10">
      <div>
        <Link href="/disputes" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back to disputes
        </Link>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Dispute <span className="text-muted">·</span> Order <span className="font-mono">{x.id}</span>
            </h1>
            <p className="mt-1 text-sm text-muted">
              Opened {dayFmt(x.openedAt)} · {monthsAfter(x)} · {x.reason}
            </p>
          </div>
          <span className={`inline-flex items-center gap-1.5 self-start rounded-full px-3 py-1 text-sm font-semibold ${meta.chip}`}>
            <span className="h-1.5 w-1.5 rounded-full bg-current" />
            {meta.label}
          </span>
        </div>
      </div>

      {/* Progress */}
      <ol className="grid grid-cols-2 gap-2 rounded-2xl border border-border bg-ink-raised p-2 md:grid-cols-4">
        {steps.map((s, i) => {
          const done = i < stage || (closed && i === 3);
          const current = i === stage && !closed;
          const bad = closed && i === 3 && x.outcome === "lost";
          return (
            <li
              key={s.label}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 ${current ? "bg-mint-soft" : bad ? "bg-danger-soft" : ""}`}
            >
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                  bad ? "bg-danger text-on-accent" : done ? "bg-mint text-on-accent" : current ? "bg-mint/20 text-mint" : "bg-ink-hover text-muted"
                }`}
              >
                <s.icon className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className={`truncate text-sm font-medium ${bad ? "text-danger" : done || current ? "text-foreground" : "text-muted"}`}>{s.label}</p>
                <p className="truncate text-xs text-muted">{s.sub}</p>
              </div>
            </li>
          );
        })}
      </ol>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="space-y-5">
          <section className="rounded-2xl border border-border bg-ink-raised p-5">
            <p className="text-sm font-semibold text-foreground">
              {headline(x)} Your share under review: <span className="tabular-nums">{gbp(x.amount)}</span>.
            </p>
            <p className="mt-2 text-sm leading-relaxed text-muted">{explanation(x)}</p>
          </section>

          {x.held > 0 && (
            <div className="flex items-start gap-3 rounded-2xl border border-brass/40 bg-brass-soft px-5 py-3.5 text-sm text-brass">
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <p>
                {gbp(x.held)} of your balance is held while this case is open. It is released if the case is resolved in your favour.{" "}
                <Link href="/payouts" className="font-semibold underline-offset-2 hover:underline">
                  View balance
                </Link>
              </p>
            </div>
          )}

          <section className="rounded-2xl border border-border bg-ink-raised p-5">
            <h2 className="text-base font-semibold text-foreground">Timeline</h2>
            <ol className="mt-4">
              {[...x.timeline].reverse().map((e, i, arr) => (
                <li key={`${e.label}-${i}`} className="relative flex gap-3 pb-5 last:pb-0">
                  {i < arr.length - 1 && <span className="absolute top-5 bottom-0 left-[9px] w-px bg-border" />}
                  <span
                    className={`relative z-10 mt-0.5 flex h-[19px] w-[19px] shrink-0 items-center justify-center rounded-full ${
                      i === 0 ? "bg-mint text-on-accent" : "border border-border bg-ink text-muted"
                    }`}
                  >
                    {e.by === "You" ? <User className="h-2.5 w-2.5" /> : <CircleDot className="h-2.5 w-2.5" />}
                  </span>
                  <div className="text-sm">
                    <span className="font-medium text-foreground">{e.label}</span>
                    <p className="text-xs text-muted">
                      {stamp(e.at)} · {e.by}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section className="rounded-2xl border border-border bg-ink-raised p-5">
            <h2 className="text-base font-semibold text-foreground">Messages</h2>
            {x.messages.length === 0 ? (
              <p className="mt-3 text-sm text-muted">No messages yet.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {x.messages.map((m, i) => {
                  const mine = m.from === "You";
                  return (
                    <li key={i} className={`flex ${mine ? "justify-end" : ""}`}>
                      <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${mine ? "rounded-br-md bg-mint-soft text-foreground" : "rounded-bl-md bg-ink text-foreground"}`}>
                        <p className="mb-0.5 text-[11px] font-semibold text-muted">{mine ? "You" : "A1 Support"} · {stamp(m.at)}</p>
                        {m.text}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="mt-4 flex items-center gap-2 border-t border-border pt-4 text-sm text-muted">
              {closed ? (
                <>
                  <Lock className="h-3.5 w-3.5" /> This case is closed. No further messages can be sent.
                </>
              ) : (
                <>
                  <MessageSquare className="h-3.5 w-3.5" /> To write to A1 about this dispute, use
                  <button type="button" onClick={() => setAsking(true)} className="font-semibold text-mint hover:underline">
                    Ask A1 about this dispute
                  </button>
                </>
              )}
            </p>
          </section>
        </div>

        <aside className="space-y-5">
          <section className="rounded-2xl border border-border bg-ink-raised p-5">
            <p className="text-xs font-medium tracking-wide text-muted uppercase">Amount in dispute</p>
            <p className="mt-1 text-3xl font-semibold text-foreground tabular-nums">{gbp(x.amount)}</p>
            <dl className="mt-4 space-y-2 text-sm">
              <Row k="Held from balance" v={x.held ? gbp(x.held) : "Nothing held"} tone={x.held ? "text-brass" : undefined} />
              <Row
                k="Result"
                v={closed ? (x.outcome === "won" ? "Released to you" : `Up to ${gbp(x.amount)} deducted`) : "Pending"}
                tone={closed ? (x.outcome === "won" ? "text-mint" : "text-danger") : undefined}
              />
              <Row k="Reason" v={x.reason} />
            </dl>
          </section>

          <section className="rounded-2xl border border-border bg-ink-raised p-5">
            <p className="text-xs font-medium tracking-wide text-muted uppercase">Buyer</p>
            {x.buyer ? (
              <div className="mt-2 space-y-0.5 text-sm">
                <p className="font-medium text-foreground">{x.buyer.name}</p>
                <p className="text-muted">{x.buyer.email}</p>
                {x.buyer.phone && <p className="text-muted">{x.buyer.phone}</p>}
                <p className="text-muted">
                  {x.buyer.city}, {x.buyer.postcode}
                </p>
              </div>
            ) : (
              <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-muted">
                <Lock className="h-3.5 w-3.5" /> Hidden while the case is reviewed
              </p>
            )}
            <p className="mt-3 text-xs text-muted">Ordered {dayFmt(x.orderedAt)}</p>

            <p className="mt-5 text-xs font-medium tracking-wide text-muted uppercase">Item(s) in dispute</p>
            <ul className="mt-2 space-y-2">
              {x.items.map((i) => (
                <li key={i.title} className="flex items-center gap-3 text-sm">
                  <ItemIcon title={i.title} />
                  <span className="text-foreground">
                    <span className="text-mint">{i.qty}×</span> {i.title}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border border-border bg-ink-raised p-5">
            <h2 className="text-base font-semibold text-foreground">Questions with A1</h2>
            <p className="text-xs text-muted">About this dispute</p>
            {threads.length === 0 ? (
              <p className="mt-3 text-sm text-muted">No questions about this dispute yet.</p>
            ) : (
              <ul className="mt-3 divide-y divide-border">
                {threads.map((t) => {
                  const last = lastMessage(t);
                  return (
                    <li key={t.id}>
                      <Link href={`/inbox/${t.id}`} className="group flex items-start gap-3 py-2.5">
                        <div className="min-w-0 flex-1 text-sm">
                          <p className="line-clamp-2 text-foreground">“{t.messages[0].text}”</p>
                          <p className="mt-0.5 text-xs text-muted">
                            {t.closed
                              ? `Closed by ${t.closed.by} · ${shortDay(t.closed.at)}`
                              : last.from === "A1"
                                ? `Answered by A1 · ${shortDay(last.at)}`
                                : `Waiting on A1 · sent ${shortDay(last.at)}`}
                          </p>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-medium text-mint group-hover:underline">
                          Open <ChevronRight className="h-3.5 w-3.5" />
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
            <button
              type="button"
              onClick={() => setAsking(true)}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-ink-hover"
            >
              <MessageSquarePlus className="h-4 w-4 text-mint" /> Ask A1 about this dispute
            </button>
          </section>
        </aside>
      </div>

      {asking && (
        <AskA1Modal
          defaultTopic="Order inquiry"
          defaultRef={x.id}
          onClose={() => setAsking(false)}
          onSend={(p) => {
            const id = addThread({
              topic: p.topic,
              origin: "you",
              ref: p.ref,
              state: "with_a1",
              messages: [{ from: "You", text: p.question, at: new Date(), files: p.files }],
            });
            setAsking(false);
            router.push(`/inbox/${id}?sent=1`);
          }}
        />
      )}
    </div>
  );
}

function Row({ k, v, tone }: { k: string; v: string; tone?: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-muted">{k}</dt>
      <dd className={`text-right font-medium tabular-nums ${tone ?? "text-foreground"}`}>{v}</dd>
    </div>
  );
}
