"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowLeft,
  Ban,
  Camera,
  Check,
  CircleAlert,
  CircleCheck,
  Copy,
  ExternalLink,
  Hourglass,
  ImageIcon,
  Info,
  MapPin,
  MessageSquarePlus,
  Package,
  Send,
  Truck,
  X,
} from "lucide-react";
import type { ReturnDetail, ReturnStatus } from "@/lib/returns-data";
import { RETURN_STATUS_STYLE } from "@/components/returns-page";

const gbp = (n: number) => `£${n.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const fmt = (d: Date) =>
  `${d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}, ${d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;

const BANNER: Record<ReturnStatus, { tone: string; icon: typeof Info; text: (r: ReturnDetail) => string }> = {
  "Pending review": { tone: "border-border bg-ink-raised text-foreground", icon: Hourglass, text: () => "A1 support is reviewing this request. Nothing for you to do yet." },
  Approved: { tone: "border-mint/30 bg-mint-soft text-foreground", icon: Info, text: () => "Approved. The customer has a tracked label and will post it to your returns address." },
  "Shipped back": { tone: "border-mint/30 bg-mint-soft text-foreground", icon: Truck, text: () => "The item is on its way back. Check the tracking below." },
  Received: { tone: "border-brass/40 bg-brass-soft text-foreground", icon: CircleAlert, text: () => "It’s arrived. Refund it or raise it within 2 business days." },
  Completed: { tone: "border-mint/30 bg-mint-soft text-foreground", icon: CircleCheck, text: (r) => (r.refunded ? `Closed. The customer was refunded ${gbp(r.refundAmount)}.` : "Closed. The item was repaired and sent home.") },
  Rejected: { tone: "border-danger/30 bg-danger-soft text-foreground", icon: Ban, text: (r) => `A1 rejected this request. ${r.rejectReason ?? ""}` },
};

const STAGES = ["Requested", "Approved", "In the post", "With you", "Closed"];
const stageOf = (s: ReturnStatus) => ({ "Pending review": 0, Approved: 1, "Shipped back": 2, Received: 3, Completed: 4, Rejected: 1 })[s];

type Msg = { who: "You" | "A1 support"; text: string; at: Date };

export function ReturnDetailView({ r }: { r: ReturnDetail }) {
  const num = r.id.replace("RTN-", "");
  const banner = BANNER[r.status];
  const stage = stageOf(r.status);
  const [comments, setComments] = useState<Msg[]>([]);
  const [questions, setQuestions] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [asking, setAsking] = useState(false);
  const [question, setQuestion] = useState("");
  const [showScans, setShowScans] = useState(false);
  const [copied, setCopied] = useState(false);

  return (
    <div className="animate-fade-up w-full space-y-5 px-6 py-8 lg:px-10">
      {/* Header */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link href="/returns" className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-foreground">
            <ArrowLeft className="h-4 w-4" />
            Back to returns
          </Link>
          <h1 className="mt-3 flex flex-wrap items-center gap-3 text-3xl font-semibold tracking-tight text-foreground">
            Return #{num}
            {r.type === "Warranty" && <span className="rounded-full bg-brass-soft px-2.5 py-0.5 text-sm font-medium text-brass">Warranty</span>}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {r.id} · Order <span className="font-mono">{r.order}</span>
          </p>
        </div>
        <span className={`self-start rounded-full px-3 py-1 text-sm font-semibold ${RETURN_STATUS_STYLE[r.status]}`}>{r.status}</span>
      </header>

      {/* Progress */}
      <section className="rounded-xl border border-border bg-ink-raised px-5 py-4">
        <ol className="flex items-center">
          {STAGES.map((s, i) => {
            const rejected = r.status === "Rejected" && i === 1;
            const done = i < stage || (i === stage && (r.status === "Completed" || rejected));
            const current = i === stage && !done;
            return (
              <li key={s} className={`flex items-center ${i < STAGES.length - 1 ? "flex-1" : ""}`}>
                <div className="flex flex-col items-center gap-1.5">
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                      rejected ? "bg-danger text-white" : done ? "bg-mint text-on-accent" : current ? (i === 3 ? "bg-brass text-on-accent ring-4 ring-brass/20" : "bg-mint-soft text-mint ring-4 ring-mint/15") : "bg-ink-hover text-muted"
                    }`}
                  >
                    {rejected ? <X className="h-3.5 w-3.5" /> : done ? <Check className="h-3.5 w-3.5" /> : i + 1}
                  </span>
                  <span className={`whitespace-nowrap text-[11px] ${done || current ? "font-medium text-foreground" : "text-muted"}`}>
                    {rejected ? "Rejected" : s}
                    {i === 3 && <span className="ml-1 text-brass">· you</span>}
                  </span>
                </div>
                {i < STAGES.length - 1 && (
                  <span className={`mx-2 mb-5 h-0.5 flex-1 rounded-full ${i < stage && r.status !== "Rejected" ? "bg-mint" : "bg-ink-hover"}`} />
                )}
              </li>
            );
          })}
        </ol>
      </section>

      <div className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${banner.tone}`}>
        <banner.icon className="mt-0.5 h-4 w-4 shrink-0" />
        <p>{banner.text(r)}</p>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        {/* Main */}
        <div className="min-w-0 space-y-5">
          {r.status === "Received" && <DecisionPanel r={r} />}

          <Card title="Return items">
            <div className="-mx-5 overflow-x-auto">
              <table className="w-full min-w-[620px] text-left text-sm">
                <thead className="border-y border-border bg-ink/40 text-xs text-muted">
                  <tr>
                    <th className="px-5 py-2.5 font-medium">Item</th>
                    <th className="px-3 py-2.5 font-medium">Qty</th>
                    <th className="px-3 py-2.5 font-medium">Reason</th>
                    <th className="px-5 py-2.5 font-medium">Customer’s note</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-ink text-muted">
                          <Package className="h-4 w-4" />
                        </span>
                        <div>
                          <p className="font-medium text-foreground">{r.product}</p>
                          <p className="font-mono text-[11px] text-muted">{r.sku} · {gbp(r.refundAmount)}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3.5 tabular-nums text-foreground">1</td>
                    <td className="px-3 py-3.5">
                      <span className="rounded-full bg-ink-hover px-2 py-0.5 text-xs font-medium text-foreground">{r.reason}</span>
                    </td>
                    <td className="px-5 py-3.5 text-muted">
                      <span className="italic">“{r.notes}”</span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Card>

          <Card title="Customer’s photos" aside={<span className="text-xs text-muted">{r.photos} photo{r.photos === 1 ? "" : "s"}</span>}>
            <div className="flex flex-wrap gap-3">
              {Array.from({ length: r.photos }, (_, i) => (
                <button
                  key={i}
                  type="button"
                  className="group relative flex h-32 w-32 flex-col items-center justify-center gap-1.5 overflow-hidden rounded-xl border border-border bg-gradient-to-br from-ink-hover to-ink text-muted transition-all hover:-translate-y-0.5 hover:border-mint/40 hover:text-foreground"
                  title="Open photo"
                >
                  <ImageIcon className="h-6 w-6" />
                  <span className="text-[11px]">Photo {i + 1}</span>
                  <ExternalLink className="absolute right-2 top-2 h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
                </button>
              ))}
            </div>
          </Card>

          <Card title="Comments" aside={<span className="text-xs text-muted">Visible to A1 support</span>}>
            {comments.length === 0 ? (
              <p className="text-sm text-muted">No comments yet.</p>
            ) : (
              <ul className="space-y-3">
                {comments.map((c, i) => (
                  <Bubble key={i} m={c} />
                ))}
              </ul>
            )}
            <form
              className="mt-4 border-t border-border pt-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (!draft.trim()) return;
                setComments((c) => [...c, { who: "You", text: draft.trim(), at: new Date() }]);
                setDraft("");
              }}
            >
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) e.currentTarget.form?.requestSubmit();
                }}
                rows={3}
                placeholder="Add a comment…"
                className="w-full resize-y rounded-lg border border-border bg-ink px-3 py-2.5 text-sm text-foreground outline-none placeholder:text-muted focus:border-mint/60"
              />
              <div className="mt-2 flex items-center justify-between">
                <span className="text-xs text-muted">Ctrl + Enter to post</span>
                <button type="submit" disabled={!draft.trim()} className="inline-flex items-center gap-1.5 rounded-lg bg-mint px-3.5 py-2 text-sm font-semibold text-on-accent transition-opacity hover:opacity-90 disabled:opacity-35">
                  <Send className="h-3.5 w-3.5" />
                  Add comment
                </button>
              </div>
            </form>
          </Card>
        </div>

        {/* Right rail */}
        <aside className="space-y-5">
          <Card title="Summary">
            <dl className="space-y-3 text-sm">
              <Row label="Seller" value="ZEXTONS LIMITED" />
              <Row label="Customer" value={r.customerName} sub={r.customer} />
              <Row label="Submitted" value={fmt(r.submittedAt)} />
              <Row label="Items" value="1" />
              <Row label="Value" value={gbp(r.refundAmount)} />
            </dl>
            <p className="mb-3 mt-5 text-[11px] font-medium uppercase tracking-wider text-muted">Timeline</p>
            <ol className="space-y-3">
              {r.timeline.map((t, i) => (
                <li key={t.label} className="relative flex gap-3">
                  {i < r.timeline.length - 1 && <span className="absolute left-[4px] top-4 h-[calc(100%-2px)] w-px bg-border" aria-hidden />}
                  <span
                    className={`relative mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                      t.tone === "danger" ? "bg-danger" : t.tone === "brass" ? "bg-brass" : i === r.timeline.length - 1 ? "bg-mint ring-4 ring-mint/20" : "bg-mint"
                    }`}
                  />
                  <div>
                    <p className="text-sm font-medium text-foreground">{t.label}</p>
                    <p className="text-xs text-muted">{fmt(t.at)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Card>

          <Card
            title="Return shipment"
            aside={
              <span className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${r.tracking === "Delivered" ? "bg-mint-soft text-mint" : r.tracking === "In Transit" ? "bg-brass-soft text-brass" : "bg-ink-hover text-muted"}`}>
                {r.tracking}
              </span>
            }
          >
            <p className="text-xs text-muted">Royal Mail Tracked 48</p>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(r.trackingNo);
                setCopied(true);
                setTimeout(() => setCopied(false), 1200);
              }}
              className="mt-1 inline-flex items-center gap-1.5 font-mono text-sm font-semibold text-mint hover:underline"
            >
              {r.trackingNo}
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            </button>

            {r.scans.length > 0 ? (
              <>
                <button type="button" onClick={() => setShowScans((v) => !v)} className="mt-3 block text-sm font-medium text-mint hover:underline">
                  {showScans ? "Hide" : "Show"} tracking history ({r.scans.length})
                </button>
                {showScans && (
                  <ol className="mt-3 space-y-3 border-l border-border pl-4">
                    {r.scans.map((s, i) => (
                      <li key={s.label} className="relative">
                        <span className={`absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full ${i === 0 ? "bg-mint" : "bg-ink-hover ring-1 ring-border"}`} />
                        <p className="text-sm font-medium text-foreground">{s.label}</p>
                        <p className="inline-flex items-center gap-1 text-xs text-muted">
                          <MapPin className="h-3 w-3" />
                          {s.place} · {fmt(s.at)}
                        </p>
                      </li>
                    ))}
                  </ol>
                )}
              </>
            ) : (
              <p className="mt-3 text-sm text-muted">No scans yet. The label hasn’t been used.</p>
            )}
          </Card>

          <Card title="Questions with A1" aside={<span className="text-xs text-muted">About this return</span>}>
            {questions.length === 0 && !asking && <p className="text-sm text-muted">No questions about this return yet.</p>}
            {questions.length > 0 && (
              <ul className="mb-3 space-y-3">
                {questions.map((q, i) => (
                  <Bubble key={i} m={q} />
                ))}
              </ul>
            )}
            {asking ? (
              <form
                className="mt-2 space-y-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!question.trim()) return;
                  const now = new Date();
                  setQuestions((q) => [...q, { who: "You", text: question.trim(), at: now }, { who: "A1 support", text: "Thanks, we’ve got your question and will reply here, usually within a working day.", at: now }]);
                  setQuestion("");
                  setAsking(false);
                }}
              >
                <textarea autoFocus value={question} onChange={(e) => setQuestion(e.target.value)} rows={3} placeholder="What would you like to ask?" className="w-full resize-y rounded-lg border border-border bg-ink px-3 py-2.5 text-sm text-foreground outline-none placeholder:text-muted focus:border-mint/60" />
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setAsking(false)} className="rounded-lg px-3 py-1.5 text-sm text-muted hover:bg-ink-hover hover:text-foreground">Cancel</button>
                  <button type="submit" disabled={!question.trim()} className="rounded-lg bg-mint px-3 py-1.5 text-sm font-semibold text-on-accent disabled:opacity-35">Send</button>
                </div>
              </form>
            ) : (
              <button type="button" onClick={() => setAsking(true)} className="mt-3 inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-ink-hover">
                <MessageSquarePlus className="h-4 w-4 text-mint" />
                Ask A1 about this return
              </button>
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- */

function DecisionPanel({ r }: { r: ReturnDetail }) {
  const [mode, setMode] = useState<"idle" | "raise" | "refunded" | "raised">("idle");
  const [issue, setIssue] = useState("");
  const ISSUES = ["Damaged", "Used", "Wrong item", "Parts missing", "Not received"];

  if (mode === "refunded" || mode === "raised") {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-mint/30 bg-mint-soft p-4 text-sm text-foreground">
        <CircleCheck className="h-5 w-5 text-mint" />
        {mode === "refunded" ? `Refunded ${gbp(r.refundAmount)}. The return is closed.` : `Sent to A1 as “${issue}”. Support will review your photos.`}
      </div>
    );
  }

  return (
    <section className="rounded-xl border border-brass/40 bg-ink-raised p-5">
      <p className="text-sm font-semibold text-foreground">Your decision</p>
      <p className="mt-0.5 text-sm text-muted">Check the item, then refund it or raise it with A1.</p>
      {mode === "idle" ? (
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={() => setMode("refunded")} className="inline-flex items-center gap-2 rounded-lg bg-mint px-4 py-2 text-sm font-semibold text-on-accent hover:opacity-90">
            <CircleCheck className="h-4 w-4" /> Refund now · {gbp(r.refundAmount)}
          </button>
          <button type="button" onClick={() => setMode("raise")} className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-ink-hover">
            <CircleAlert className="h-4 w-4 text-brass" /> Raise an issue
          </button>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {ISSUES.map((i) => (
              <button key={i} type="button" onClick={() => setIssue(i)} aria-pressed={issue === i} className={`rounded-full px-3 py-1 text-sm transition-colors ${issue === i ? "bg-brass font-medium text-on-accent" : "bg-ink-hover text-muted hover:text-foreground"}`}>
                {i}
              </button>
            ))}
          </div>
          <button type="button" className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-border py-4 text-sm text-muted hover:border-mint/40 hover:text-foreground">
            <Camera className="h-4 w-4" /> Add photos
          </button>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setMode("idle")} className="rounded-lg px-3 py-1.5 text-sm text-muted hover:bg-ink-hover">Back</button>
            <button type="button" disabled={!issue} onClick={() => setMode("raised")} className="rounded-lg bg-brass px-3.5 py-1.5 text-sm font-semibold text-on-accent disabled:opacity-35">Send to A1</button>
          </div>
        </div>
      )}
    </section>
  );
}

function Card({ title, aside, children }: { title: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-border bg-ink-raised p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-foreground">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

function Row({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd className="min-w-0 text-right">
        <p className="font-medium text-foreground">{value}</p>
        {sub && <p className="truncate text-xs text-muted">{sub}</p>}
      </dd>
    </div>
  );
}

function Bubble({ m }: { m: Msg }) {
  const mine = m.who === "You";
  return (
    <li className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
      <div className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm ${mine ? "rounded-br-sm bg-mint-soft text-foreground" : "rounded-bl-sm bg-ink-hover text-foreground"}`}>{m.text}</div>
      <span className="mt-1 text-[11px] text-muted">
        {m.who} · {m.at.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
      </span>
    </li>
  );
}
