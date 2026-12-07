"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import {
  Archive,
  ArrowLeft,
  ArrowUpRight,
  Check,
  CircleAlert,
  CircleCheck,
  FileText,
  MessageSquareText,
  Paperclip,
  RotateCcw,
  Send,
  X,
} from "lucide-react";
import { updateThread, useThreads, type Message, type Thread } from "@/lib/inbox-data";
import { fmtDay, fmtTime } from "@/components/inbox-page";

const gbp = (n: number) => `£${n.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const stamp = (d: Date) => `${fmtDay(d)}, ${fmtTime(d)}`;

type Item = { kind: "msg"; m: Message; i: number } | { kind: "closed"; at: Date; by: string; note?: string };

const STATUS: Record<Thread["state"], { label: string; cls: string }> = {
  action: { label: "Needs your reply", cls: "text-brass" },
  with_a1: { label: "Waiting on A1", cls: "text-mint" },
  closed: { label: "Question closed", cls: "text-foreground" },
};

export function ConversationView({ id }: { id: string }) {
  const threads = useThreads();
  const t = threads.find((x) => x.id === id);
  const params = useSearchParams();
  const [sentBanner, setSentBanner] = useState(params.get("sent") === "1");

  if (!t) {
    return (
      <div className="w-full px-6 py-8 lg:px-10">
        <BackLink />
        <div className="mt-6 rounded-xl border border-dashed border-border px-6 py-16 text-center">
          <MessageSquareText className="mx-auto h-6 w-6 text-muted" />
          <p className="mt-3 font-medium text-foreground">Conversation not found</p>
          <p className="mt-1 text-sm text-muted">It may have been removed, or the link is wrong.</p>
        </div>
      </div>
    );
  }

  const items: Item[] = [
    ...t.messages.map((m, i) => ({ kind: "msg" as const, m, i })),
    ...(t.closed ? [{ kind: "closed" as const, at: t.closed.at, by: t.closed.by, note: t.closed.note }] : []),
  ].sort((a, b) => +(a.kind === "msg" ? a.m.at : a.at) - +(b.kind === "msg" ? b.m.at : b.at));

  const status = STATUS[t.state];
  const ctx = t.context;

  return (
    <div className="animate-fade-up w-full space-y-5 px-6 py-8 lg:px-10">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <BackLink />
          <h1 className="mt-3 flex flex-wrap items-center gap-3 text-3xl font-semibold tracking-tight text-foreground">
            Conversation
            <span className="rounded-full bg-ink-hover px-2.5 py-0.5 text-sm font-medium text-muted">{t.topic}</span>
          </h1>
        </div>
        {t.state !== "closed" ? (
          <button
            type="button"
            onClick={() => updateThread(t.id, (x) => ({ ...x, state: "closed", closed: { by: "You", at: new Date() } }))}
            className="inline-flex items-center gap-1.5 self-start rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-ink-hover sm:self-auto"
          >
            <Check className="h-4 w-4 text-mint" />
            Mark resolved
          </button>
        ) : (
          <button
            type="button"
            onClick={() => updateThread(t.id, (x) => ({ ...x, state: "with_a1" }))}
            className="inline-flex items-center gap-1.5 self-start rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-ink-hover sm:self-auto"
          >
            <RotateCcw className="h-4 w-4 text-muted" />
            Reopen
          </button>
        )}
      </header>

      {sentBanner && (
        <div className="animate-fade-up flex items-center gap-3 rounded-xl border border-mint/30 bg-mint-soft px-4 py-3 text-sm text-foreground">
          <CircleCheck className="h-4 w-4 shrink-0 text-mint" />
          Question sent. A1 usually answers within 1 working day, and you’ll see the reply here.
          <button type="button" onClick={() => setSentBanner(false)} aria-label="Dismiss" className="ml-auto rounded p-1 text-muted hover:text-foreground">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Context */}
      <section className="grid gap-4 rounded-xl border border-border bg-ink-raised p-5 md:grid-cols-[1fr_1fr_auto] md:items-center">
        <div>
          {ctx ? (
            <>
              <p className="text-base font-semibold text-foreground">
                {ctx.kind === "order" ? "Order" : "Return"} <span className="font-mono">#{ctx.number}</span>
              </p>
              <p className="mt-0.5 text-sm text-muted">
                {ctx.items} item{ctx.items === 1 ? "" : "s"} · {gbp(ctx.total)}
              </p>
            </>
          ) : (
            <>
              <p className="text-base font-semibold text-foreground">Your account</p>
              <p className="mt-0.5 text-sm text-muted">
                {t.topic}
                {t.ref && <span className="font-mono"> · {t.ref}</span>}
              </p>
            </>
          )}
        </div>
        <div>
          {ctx && (
            <>
              <p className="text-xs text-muted">Customer</p>
              <p className="mt-0.5 text-sm font-medium text-foreground">
                {ctx.customer} · <span className="font-mono">{ctx.postcode}</span>
              </p>
            </>
          )}
        </div>
        <div className="md:text-right">
          <p className="text-xs text-muted">Status</p>
          <p className={`mt-0.5 inline-flex items-center gap-1.5 text-sm font-semibold ${status.cls}`}>
            <span className={`h-2 w-2 rounded-full ${t.state === "closed" ? "bg-muted" : t.state === "action" ? "bg-brass" : "bg-mint"}`} />
            {status.label}
          </p>
          {ctx && (
            <Link href={ctx.href} className="mt-1 flex items-center gap-1 text-sm font-medium text-mint hover:underline md:justify-end">
              Open the {ctx.kind} page <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </section>

      {/* Stream */}
      <ol className="space-y-4">
        {items.map((it, idx) => {
          const at = it.kind === "msg" ? it.m.at : it.at;
          const prev = idx > 0 ? items[idx - 1] : null;
          const prevAt = prev ? (prev.kind === "msg" ? prev.m.at : prev.at) : null;
          const newDay = !prevAt || prevAt.toDateString() !== at.toDateString();
          return (
            <li key={idx}>
              {newDay && (
                <p className="mb-4 flex items-center gap-3 text-xs text-muted">
                  <span className="h-px flex-1 bg-border" />
                  {fmtDay(at)}
                  <span className="h-px flex-1 bg-border" />
                </p>
              )}
              {it.kind === "closed" ? (
                <ClosedEvent by={it.by} at={it.at} note={it.note} />
              ) : it.i === 0 && t.origin === "a1" ? (
                <A1Request t={t} m={it.m} />
              ) : (
                <Bubble m={it.m} />
              )}
            </li>
          );
        })}
      </ol>

      <Composer t={t} />
    </div>
  );
}

/* ---------------------------------------------------------------- */

function BackLink() {
  return (
    <Link href="/inbox" className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-foreground">
      <ArrowLeft className="h-4 w-4" />
      Inbox
    </Link>
  );
}

function A1Request({ t, m }: { t: Thread; m: Message }) {
  const closed = t.state === "closed";
  return (
    <article className={`overflow-hidden rounded-xl border ${closed ? "border-border" : "border-brass/40"} bg-ink-raised`}>
      <div className={`flex flex-wrap items-center gap-2 px-5 py-2.5 text-xs font-semibold ${closed ? "bg-ink-hover text-muted" : "bg-brass-soft text-brass"}`}>
        <CircleAlert className="h-3.5 w-3.5" />
        A1 asked you
        {t.dueAt && <span className="font-normal">· reply by {fmtDay(t.dueAt)}</span>}
        <span className={`ml-auto rounded-full px-2 py-0.5 text-[11px] ${closed ? "bg-ink text-foreground" : "bg-brass text-on-accent"}`}>{closed ? "Closed" : "Open"}</span>
      </div>
      <div className="flex gap-3 p-5">
        <Avatar a1 initials={m.agent} />
        <div className="min-w-0">
          <p className="text-[15px] font-medium leading-relaxed text-foreground">“{m.text}”</p>
          <p className="mt-2 text-xs text-muted">
            A1{m.agent && ` · ${m.agent}`} · {stamp(m.at)}
          </p>
        </div>
      </div>
    </article>
  );
}

function ClosedEvent({ by, at, note }: { by: string; at: Date; note?: string }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-dashed border-border px-5 py-3.5">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink-hover text-muted">
        <Archive className="h-3.5 w-3.5" />
      </span>
      <div className="text-sm">
        <p className="font-medium text-foreground">
          Closed by {by} <span className="font-normal text-muted">· {stamp(at)}</span>
        </p>
        {note && <p className="mt-0.5 text-muted">“{note}”</p>}
      </div>
    </div>
  );
}

function Avatar({ a1, initials }: { a1?: boolean; initials?: string }) {
  return (
    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${a1 ? "bg-mint text-on-accent" : "bg-ink-hover text-foreground"}`}>
      {a1 ? initials ?? "A1" : "MA"}
    </span>
  );
}

function Bubble({ m }: { m: Message }) {
  const mine = m.from === "You";
  return (
    <div className={`flex gap-3 ${mine ? "flex-row-reverse" : ""}`}>
      <Avatar a1={!mine} initials={m.agent} />
      <div className={`flex max-w-[75%] flex-col ${mine ? "items-end" : "items-start"}`}>
        <div className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed text-foreground ${mine ? "rounded-tr-sm bg-mint-soft" : "rounded-tl-sm bg-ink-raised ring-1 ring-border"}`}>
          {m.text}
          {m.files && m.files.length > 0 && (
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {m.files.map((f) => (
                <li key={f} className="inline-flex items-center gap-1 rounded-md bg-ink/60 px-2 py-0.5 text-[11px] text-muted">
                  <FileText className="h-3 w-3" />
                  {f}
                </li>
              ))}
            </ul>
          )}
        </div>
        <span className="mt-1 text-[11px] text-muted">
          {mine ? "You" : `A1${m.agent ? ` · ${m.agent}` : ""}`} · {fmtTime(m.at)}
        </span>
      </div>
    </div>
  );
}

function Composer({ t }: { t: Thread }) {
  const [draft, setDraft] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const about = t.context ? `this ${t.context.kind}` : "this question";
  const closed = t.state === "closed";

  const send = () => {
    if (!draft.trim()) return;
    updateThread(t.id, (x) => ({
      ...x,
      state: "with_a1",
      messages: [...x.messages, { from: "You", text: draft.trim(), at: new Date(), files: files.map((f) => f.name) }],
    }));
    setDraft("");
    setFiles([]);
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        send();
      }}
      className="rounded-xl border border-border bg-ink-raised p-4"
    >
      <p className="mb-2 text-xs text-muted">
        A1 will see this.{" "}
        {closed ? <span className="text-brass">Sending reopens this conversation.</span> : "Need a separate answer? Use Ask A1 a question in your Inbox."}
      </p>
      <textarea
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            send();
          }
        }}
        rows={3}
        placeholder={`Message A1 about ${about}`}
        className="w-full resize-y rounded-lg border border-border bg-ink px-3 py-2.5 text-sm text-foreground outline-none placeholder:text-muted focus:border-mint/60"
      />
      {files.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-2">
          {files.map((f, i) => (
            <li key={f.name + i} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-ink py-1 pl-2 pr-1 text-xs text-foreground">
              <FileText className="h-3.5 w-3.5 text-muted" />
              <span className="max-w-[180px] truncate">{f.name}</span>
              <button type="button" onClick={() => setFiles((fs) => fs.filter((_, j) => j !== i))} aria-label={`Remove ${f.name}`} className="rounded p-0.5 text-muted hover:bg-ink-hover hover:text-foreground">
                <X className="h-3 w-3" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-2 flex items-center gap-2">
        <input
          ref={fileRef}
          type="file"
          multiple
          accept="image/*,video/*,application/pdf"
          className="hidden"
          onChange={(e) => {
            const list = Array.from(e.target.files ?? []);
            setFiles((fs) => [...fs, ...list].slice(0, 5));
            e.target.value = "";
          }}
        />
        <button type="button" onClick={() => fileRef.current?.click()} aria-label="Attach files" title="Attach photos, videos or PDFs" className="rounded-lg border border-border p-2 text-muted transition-colors hover:bg-ink-hover hover:text-foreground">
          <Paperclip className="h-4 w-4" />
        </button>
        <span className="text-[11px] text-muted">Ctrl + Enter to send</span>
        <button type="submit" disabled={!draft.trim()} className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-mint px-4 py-2 text-sm font-semibold text-on-accent transition-opacity hover:opacity-90 disabled:opacity-35">
          <Send className="h-4 w-4" />
          Send
        </button>
      </div>
    </form>
  );
}
