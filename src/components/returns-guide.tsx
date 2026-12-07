"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Hourglass,
  PackageCheck,
  Plus,
  RefreshCcw,
  RotateCcw,
  ShieldQuestion,
  Truck,
  Wrench,
  type LucideIcon,
} from "lucide-react";

type Actor = "Customer" | "A1 support" | "You";

const JOURNEY: Array<{ actor: Actor; title: string; body: string; status?: string; handoff?: string }> = [
  { actor: "Customer", title: "Requests a return", body: "Reason + photos on a1techdeals.com.", status: "Pending review", handoff: "handed to A1" },
  { actor: "A1 support", title: "Reviews & decides", body: "Rejected with a reason, or approved." },
  { actor: "A1 support", title: "Buys the return label", body: "Tracked Royal Mail to your returns address. You get a heads-up email.", status: "Approved", handoff: "handed to the customer" },
  { actor: "Customer", title: "Posts it back", body: "Live tracking on the return’s page here.", status: "Shipped back", handoff: "handed to you" },
  { actor: "You", title: "Refund it or raise it", body: "All good? Refund in one tap. Problem? Send photos to A1. Within 2 business days.", status: "Received", handoff: "issues go to A1" },
  { actor: "A1 support", title: "Closes raised issues", body: "Decides the refund from your photos. All-good returns are already done.", status: "Completed" },
];

const ACTOR_STYLE: Record<Actor, { chip: string; bar: string }> = {
  Customer: { chip: "bg-ink-hover text-foreground", bar: "bg-muted" },
  "A1 support": { chip: "bg-mint-soft text-mint", bar: "bg-mint" },
  You: { chip: "bg-brass text-on-accent", bar: "bg-brass" },
};

const STEPS = [
  {
    title: "The customer requests a return",
    body: "They pick the items and reason on a1techdeals.com and add photos of the problem. The request appears here immediately under Pending review. You can open it, see the photos and comment straight away.",
  },
  {
    title: "A1 support reviews and decides",
    body: "Support checks the request (and sometimes speaks to the customer). If it’s rejected you’ll see the reason on the return. If it’s approved, we buy a tracked Royal Mail label addressed to your returns address and email it to the customer.",
  },
  {
    title: "The customer posts it back",
    body: "The parcel travels to your returns address. Follow the live tracking on the return’s page here. You’ll see every scan, right up to delivery.",
  },
  {
    title: "It arrives: refund it or raise it",
    yours: true,
    body: "This is your step, and our terms give it 2 business days. Open the return and choose: if the item is all good, tap “Refund now” and the customer is refunded straight from the portal. Return closed, done. If something’s wrong (damaged, used, wrong item, parts missing), pick the issue, add photos and send it to A1.",
  },
  {
    title: "A1 closes the loop on raised issues",
    body: "For returns you raise, support reviews your photos and makes the refund decision, so you won’t be out of pocket unfairly. Every step, photo and decision stays on the return’s record.",
  },
];

const TODO = [
  <>Keep your returns address up to date in <Link key="s" href="/settings/general#selling" className="font-medium text-mint hover:underline">Settings</Link>. Approved labels are printed with it.</>,
  <>Glance at the <Link key="p" href="/returns" className="font-medium text-mint hover:underline">Pending review</Link> tab so you know what’s heading back to you.</>,
  <>Acknowledge every return within 2 business days of the tracking showing Delivered. Refund it if it’s all good, raise it if it’s not.</>,
  <>Photograph anything that isn’t as you sold it: damage, wear, wrong item, missing parts. Photos are your protection.</>,
];

const WARRANTY: Array<{ icon: LucideIcon; title: string; body: string }> = [
  { icon: Wrench, title: "Repaired it", body: "Fix the fault and ship it home. Enter the courier and tracking number; the customer is emailed automatically." },
  { icon: RefreshCcw, title: "Sending a replacement", body: "A fresh unit goes out instead, with the same outbound tracking panel." },
  { icon: RotateCcw, title: "Can’t repair or replace", body: "Refund the customer in full for the claimed items, with a reason (parts unavailable, uneconomical, no stock)." },
  { icon: ShieldQuestion, title: "Not covered?", body: "No fault found, accidental damage or misuse: raise it to A1 with photos. We make the final call; you never reject a claim directly." },
];

const FAQ: Array<[string, string]> = [
  ["Who refunds the customer?", "You do, from the portal, when you tap “Refund now” on a received return. For returns you raise, A1 decides and processes the refund after reviewing your photos."],
  ["What happens if I miss the 2-business-day deadline?", "The return is marked overdue and turns red in your list. If it stays unacknowledged, A1 may refund the customer and recover the amount from your next payout."],
  ["What if the item comes back damaged or used?", "Raise it. Pick “Damaged” or “Used”, add clear photos of the item and packaging, and A1 support will decide a full, partial or no refund."],
  ["What if the customer returned the wrong item?", "Raise it as “Wrong item” with photos of what arrived, including serial numbers or IMEI. Keep the item until A1 tells you what to do with it."],
  ["Tracking says delivered, but nothing arrived — what do I do?", "Raise it as “Not received” within 2 business days. A1 opens a claim with Royal Mail and you won’t be asked to refund until it’s resolved."],
  ["What do the statuses mean?", "Pending review: A1 is checking the request. Approved: a label has been sent. Shipped back: it’s in the post. Received: it’s your turn. Completed: closed. Rejected: A1 declined it, with a reason."],
  ["What happens after I choose?", "Refund now closes the return immediately and the customer is emailed. Raising it sends it to A1 support, and you’ll see their decision on the return’s record."],
  ["How is the refund charged to me?", "The refund is deducted from your next payout and shown as its own line on your statement, with the return number."],
  ["Can I change where returns are posted?", "Yes. Update your returns address in Settings. Labels already sent keep the old address, so watch those in Shipped back."],
  ["I need to discuss a specific return — where?", "Open the return and leave a comment. Support sees it on the record, so there’s no need for a separate chat thread."],
];

export function ReturnsGuideView() {
  const [lit, setLit] = useState(JOURNEY.length);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const [done, setDone] = useState<boolean[]>(TODO.map(() => false));
  const [open, setOpen] = useState<number | null>(0);

  const replay = () => {
    if (timer.current) clearInterval(timer.current);
    setLit(0);
    timer.current = setInterval(() => {
      setLit((n) => {
        if (n >= JOURNEY.length) {
          if (timer.current) clearInterval(timer.current);
          return n;
        }
        return n + 1;
      });
    }, 550);
  };
  useEffect(() => () => {
    if (timer.current) clearInterval(timer.current);
  }, []);

  return (
    <div className="animate-fade-up w-full space-y-6 px-6 py-8 lg:px-10">
      <header>
        <Link href="/returns" className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-foreground">
          <ArrowLeft className="h-4 w-4" />
          Back to returns
        </Link>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-foreground">How returns work on A1 Tech Deals</h1>
        <p className="mt-1 text-sm text-muted">Five steps, one of them yours. Everything happens here in the portal, with no chat threads needed.</p>
      </header>

      {/* Journey */}
      <section className="rounded-xl border border-border bg-ink-raised p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-foreground">The journey at a glance</h2>
          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-3 text-xs text-muted md:flex">
              {(["Customer", "A1 support", "You"] as Actor[]).map((a) => (
                <span key={a} className="inline-flex items-center gap-1.5">
                  <span className={`h-2 w-2 rounded-full ${ACTOR_STYLE[a].bar}`} />
                  {a}
                </span>
              ))}
            </div>
            <button type="button" onClick={replay} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-ink-hover">
              <RotateCcw className="h-3.5 w-3.5" />
              Replay
            </button>
          </div>
        </div>

        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
          {JOURNEY.map((s, i) => {
            const on = i < lit;
            const you = s.actor === "You";
            const st = ACTOR_STYLE[s.actor];
            return (
              <li
                key={s.title}
                className={`relative flex flex-col overflow-hidden rounded-xl border p-4 transition-all duration-500 ${
                  you ? "border-brass/60 bg-brass-soft/40 shadow-[0_0_0_1px_var(--brass)_inset]" : "border-border bg-ink"
                } ${on ? "opacity-100" : "translate-y-1 opacity-30"}`}
              >
                <span className="absolute inset-x-0 top-0 h-1 bg-ink-hover">
                  <span className={`block h-full transition-[width] duration-500 ${st.bar}`} style={{ width: on ? "100%" : "0%" }} />
                </span>
                <div className="flex items-center justify-between">
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${st.chip}`}>{s.actor}</span>
                  <span className="text-[11px] font-semibold tabular-nums text-muted">{String(i + 1).padStart(2, "0")}</span>
                </div>
                <p className="mt-3 text-sm font-semibold text-foreground">{s.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-muted">{s.body}</p>
                <div className="mt-auto space-y-1.5 pt-3">
                  {s.status && <span className="inline-flex rounded-full bg-ink-hover px-2 py-0.5 text-[11px] font-medium text-foreground">{s.status}</span>}
                  {s.handoff && (
                    <p className="inline-flex items-center gap-1 text-[11px] text-muted">
                      <ArrowRight className="h-3 w-3" />
                      {s.handoff}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Steps + checklist */}
      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <section className="rounded-xl border border-border bg-ink-raised p-5 sm:p-6">
          <h2 className="mb-5 text-base font-semibold text-foreground">Step by step</h2>
          <ol className="space-y-6">
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative flex gap-4">
                {i < STEPS.length - 1 && <span className="absolute left-[13px] top-8 h-[calc(100%-4px)] w-px bg-border" aria-hidden />}
                <span
                  className={`relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    s.yours ? "bg-brass text-on-accent" : "bg-mint-soft text-mint"
                  }`}
                >
                  {i + 1}
                </span>
                <div>
                  <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-foreground">
                    {s.title}
                    {s.yours && <span className="rounded-full bg-brass-soft px-2 py-0.5 text-[11px] font-semibold text-brass">Your step</span>}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="h-fit rounded-xl border border-border bg-ink-raised p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-foreground">What you need to do</h2>
            <span className="text-xs tabular-nums text-muted">
              {done.filter(Boolean).length}/{TODO.length}
            </span>
          </div>
          <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-ink-hover">
            <div className="h-full rounded-full bg-mint transition-[width] duration-300" style={{ width: `${(done.filter(Boolean).length / TODO.length) * 100}%` }} />
          </div>
          <ul className="space-y-2">
            {TODO.map((t, i) => (
              <li key={i}>
                <label className={`flex cursor-pointer gap-3 rounded-lg p-2.5 text-sm leading-relaxed transition-colors hover:bg-ink-hover ${done[i] ? "text-muted" : "text-foreground"}`}>
                  <input type="checkbox" checked={done[i]} onChange={() => setDone((d) => d.map((v, j) => (j === i ? !v : v)))} className="sr-only" />
                  <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${done[i] ? "border-mint bg-mint" : "border-border"}`}>
                    {done[i] && <Check className="h-3 w-3 text-on-accent" />}
                  </span>
                  <span>{t}</span>
                </label>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Warranty */}
      <section className="rounded-xl border border-border bg-ink-raised p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-base font-semibold text-foreground">
          Warranty claims are different
          <span className="rounded-full bg-brass-soft px-2 py-0.5 text-xs font-medium text-brass">Warranty</span>
        </h2>
        <p className="mt-2 max-w-4xl text-sm leading-relaxed text-muted">
          Every product carries a 12-month warranty. When a customer’s item develops a fault, the claim arrives in this same returns list wearing the
          amber <b className="text-foreground">Warranty</b> tag, but the outcome is a <b className="text-foreground">repair or replacement, not a refund</b>.
          The journey back to you is identical (A1 reviews, the customer posts it with a tracked label); what changes is your decision when it arrives:
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {WARRANTY.map((w) => (
            <div key={w.title} className="rounded-xl border border-border bg-ink p-4">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brass-soft text-brass">
                <w.icon className="h-4 w-4" />
              </span>
              <p className="mt-3 text-sm font-semibold text-foreground">{w.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-muted">{w.body}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 flex gap-3 rounded-xl border border-brass/30 bg-brass-soft/50 p-4">
          <Hourglass className="mt-0.5 h-4 w-4 shrink-0 text-brass" />
          <p className="text-sm leading-relaxed text-foreground/90">
            <b>The clock:</b> our seller terms give you <b>7 business days from delivery</b> to resolve a warranty claim (returns keep their
            2-business-day acknowledgement). Overdue claims turn red in your list, and past the deadline A1 may refund the customer and recover the
            cost from you, so if you’re stuck, comment on the claim early.
          </p>
        </div>
      </section>

      {/* FAQ */}
      <section className="rounded-xl border border-border bg-ink-raised p-5 sm:p-6">
        <h2 className="mb-3 text-base font-semibold text-foreground">Frequently asked questions</h2>
        <div className="grid gap-x-8 xl:grid-cols-2">
          {[FAQ.slice(0, 5), FAQ.slice(5)].map((col, c) => (
            <div key={c} className="divide-y divide-border">
              {col.map(([q, a], j) => {
                const i = c * 5 + j;
                const isOpen = open === i;
                return (
                  <div key={q}>
                    <button
                      type="button"
                      onClick={() => setOpen(isOpen ? null : i)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center gap-3 py-3.5 text-left text-sm font-medium text-foreground transition-colors hover:text-mint"
                    >
                      {q}
                      <Plus className={`ml-auto h-4 w-4 shrink-0 text-muted transition-transform duration-200 ${isOpen ? "rotate-45 text-mint" : ""}`} />
                    </button>
                    <div className={`grid transition-[grid-template-rows] duration-300 ${isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                      <p className="overflow-hidden pb-0 text-sm leading-relaxed text-muted">
                        <span className="block pb-4">{a}</span>
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap gap-3">
        <Link href="/returns" className="inline-flex items-center gap-2 rounded-lg bg-mint px-4 py-2.5 text-sm font-semibold text-on-accent transition-opacity hover:opacity-90">
          <PackageCheck className="h-4 w-4" />
          Go to returns
        </Link>
        <Link href="/settings/general#selling" className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-ink-hover">
          <Truck className="h-4 w-4 text-muted" />
          Check returns address
        </Link>
      </div>
    </div>
  );
}
