"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useSyncExternalStore } from "react";
import { Archive, Check, ChevronRight, CircleAlert, Hourglass, Inbox, MessageSquarePlus, Search, X } from "lucide-react";
import { AskA1Modal } from "@/components/ask-a1-modal";
import { addThread, lastMessage, useThreads, type Thread } from "@/lib/inbox-data";

type Tab = "open" | "closed";

export const fmtTime = (d: Date) => d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
export const fmtDay = (d: Date) => d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

/** `today` is null during prerender, so dates show in full until the browser knows the real day. */
const when = (d: Date, today: string | null) =>
  d.toDateString() === today ? fmtTime(d) : `${d.getDate()} ${d.toLocaleDateString("en-GB", { month: "short" })}, ${fmtTime(d)}`;

const noopSubscribe = () => () => {};
/** Today's date, read only in the browser (never during prerender). */
export function useToday() {
  return useSyncExternalStore(noopSubscribe, () => new Date().toDateString(), () => null);
}

export function InboxPageView() {
  const threads = useThreads();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("open");
  const [query, setQuery] = useState("");
  const [asking, setAsking] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return threads.filter(
      (t) => !q || [t.ref ?? "", t.topic, t.context?.customer ?? "", ...t.messages.map((m) => m.text)].some((v) => v.toLowerCase().includes(q)),
    );
  }, [threads, query]);

  const action = filtered.filter((t) => t.state === "action").sort((a, b) => +(a.dueAt ?? 0) - +(b.dueAt ?? 0));
  const withA1 = filtered.filter((t) => t.state === "with_a1");
  const closed = filtered.filter((t) => t.state === "closed");
  const openCount = threads.filter((t) => t.state !== "closed").length;
  const closedCount = threads.length - openCount;

  return (
    <div className="animate-fade-up w-full space-y-5 px-6 py-8 lg:px-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">Inbox</h1>
          <p className="mt-1 text-sm text-muted">Questions and messages between you and A1 about your orders and returns.</p>
        </div>
        <button
          type="button"
          onClick={() => setAsking(true)}
          className="inline-flex items-center gap-2 self-start rounded-lg bg-mint px-3.5 py-2 text-sm font-semibold text-on-accent shadow-[0_8px_20px_-8px_var(--mint)] transition-opacity hover:opacity-90"
        >
          <MessageSquarePlus className="h-4 w-4" />
          Ask A1 a question
        </button>
      </header>

      <label className="flex w-full items-center gap-2 rounded-lg border border-border bg-ink px-3 py-2 text-sm text-muted focus-within:border-mint/50 md:w-[440px]">
        <Search className="h-4 w-4 shrink-0" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Order, return or tracking number" className="w-full bg-transparent text-foreground outline-none placeholder:text-muted" />
        {query && (
          <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="hover:text-foreground">
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </label>

      <div className="grid grid-cols-2 rounded-xl border border-border bg-ink-raised p-1" role="tablist">
        {(
          [
            ["open", "Open", openCount],
            ["closed", "Closed", closedCount],
          ] as const
        ).map(([k, label, n]) => {
          const on = tab === k;
          return (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setTab(k)}
              className={`inline-flex items-center justify-center gap-2 rounded-lg py-2 text-sm transition-colors ${on ? "bg-ink-hover font-medium text-foreground shadow-sm" : "text-muted hover:text-foreground"}`}
            >
              {label}
              <span className={`rounded-full px-1.5 text-[11px] tabular-nums ${on ? "bg-mint text-on-accent" : "bg-ink-hover text-muted"}`}>{n}</span>
            </button>
          );
        })}
      </div>

      {tab === "open" ? (
        <>
          <Group title="Needs your action" sub={`${action.length} item${action.length === 1 ? "" : "s"} · urgent first, then soonest deadline`} tone="brass">
            {action.length === 0 ? (
              <EmptyRow icon={Check} title="Nothing needs you right now" body="When A1 needs a reply or a decision from you, it shows up here." />
            ) : (
              action.map((t) => <ThreadRow key={t.id} t={t} />)
            )}
          </Group>
          <Group title="With A1" sub="Waiting on A1" tone="mint">
            {withA1.length === 0 ? (
              <EmptyRow icon={Inbox} title="No open questions" body="Ask A1 anything about payouts, listings, returns or orders." />
            ) : (
              withA1.map((t) => <ThreadRow key={t.id} t={t} />)
            )}
          </Group>
        </>
      ) : (
        <Group title="Closed" sub="Resolved conversations, kept for your records">
          {closed.length === 0 ? (
            <EmptyRow icon={Archive} title="Nothing closed yet" body="Resolved conversations land here." />
          ) : (
            closed.map((t) => <ThreadRow key={t.id} t={t} />)
          )}
        </Group>
      )}

      {asking && (
        <AskA1Modal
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

/* ---------------------------------------------------------------- */

function Group({ title, sub, tone, children }: { title: string; sub: string; tone?: "brass" | "mint"; children: React.ReactNode }) {
  return (
    <section className="overflow-hidden rounded-xl border border-border bg-ink-raised">
      <div className="flex items-center gap-3 border-b border-border px-5 py-4">
        {tone && <span className={`h-2 w-2 rounded-full ${tone === "brass" ? "bg-brass" : "bg-mint"}`} />}
        <div>
          <h2 className="text-base font-semibold text-foreground">{title}</h2>
          <p className="text-xs text-muted">{sub}</p>
        </div>
      </div>
      <div className="divide-y divide-border">{children}</div>
    </section>
  );
}

function EmptyRow({ icon: Icon, title, body }: { icon: typeof Inbox; title: string; body: string }) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink-hover text-muted">
        <Icon className="h-5 w-5" />
      </span>
      <p className="mt-3 text-sm font-medium text-foreground">{title}</p>
      <p className="mt-0.5 text-sm text-muted">{body}</p>
    </div>
  );
}

function ThreadRow({ t }: { t: Thread }) {
  const today = useToday();
  const first = t.messages[0];
  const last = lastMessage(t);
  const answered = last.from === "A1";
  const unread = answered && t.state !== "closed";
  return (
    <Link href={`/inbox/${t.id}`} className="group flex w-full items-center gap-4 px-5 py-3.5 transition-colors hover:bg-ink-hover/50">
      <span className={`h-2 w-2 shrink-0 rounded-full ${unread ? "bg-mint" : "bg-transparent"}`} aria-label={unread ? "New reply" : undefined} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm text-foreground">
          <span className="font-semibold">{t.topic}</span>
          <span className="text-muted"> · </span>
          {t.origin === "a1" && <span className="text-muted">A1 asked: </span>}
          <span className={unread ? "font-medium" : ""}>“{first.text}”</span>
        </p>
        <p className="mt-0.5 truncate text-xs text-muted">
          {t.ref ? <span className="font-mono">{t.ref}</span> : "Your account"}
          {t.context && ` · ${t.context.customer}`} ·{" "}
          {t.closed?.note ? `Closed: ${t.closed.note}` : answered && t.origin === "you" ? `A1: ${last.text}` : t.origin === "a1" ? "A1’s question" : "your question"}
        </p>
      </div>
      <div className="shrink-0 text-right">
        {t.state === "action" && t.dueAt ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-brass-soft px-2 py-0.5 text-[11px] font-semibold text-brass">
            <CircleAlert className="h-3 w-3" /> Reply by {fmtDay(t.dueAt)}
          </span>
        ) : t.closed ? (
          <span className="inline-flex items-center gap-1.5 text-xs text-muted">
            <Archive className="h-3.5 w-3.5" />
            Closed by {t.closed.by} · {when(t.closed.at, today)}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-xs text-muted">
            {answered ? <Check className="h-3.5 w-3.5 text-mint" /> : <Hourglass className="h-3.5 w-3.5" />}
            {answered ? "Answered by A1" : "Sent"} · {when(last.at, today)}
          </span>
        )}
      </div>
      <ChevronRight className="h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
    </Link>
  );
}
