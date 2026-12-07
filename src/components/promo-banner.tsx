"use client";

import { useState } from "react";
import {
  ArrowRight,
  CalendarCheck,
  CalendarDays,
  Check,
  ChevronDown,
  Gift,
  Info,
  Lock,
  MessageCircle,
  Play,
  RotateCcw,
  Sparkles,
  Store,
  TreePine,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import { Checkbox, Modal, btnGhost, btnPrimary } from "@/components/team-shared";
import { promoBanner } from "@/lib/mock-data";

/* The timeline runs 1 Dec → 31 Jan. A gift delivered today normally has 30 days;
   opting in stretches every December return window to 31 Jan. */
const DAY = 86_400_000;
const START = new Date(2026, 11, 1);
const END = new Date(2027, 0, 31);
const TODAY = new Date(2026, 11, 4);
const XMAS = new Date(2026, 11, 25);
const STANDARD_END = new Date(+TODAY + 30 * DAY);
const SPAN = (+END - +START) / DAY;
const at = (d: Date) => `${(((+d - +START) / DAY) / SPAN) * 100}%`;
const EXTRA_DAYS = Math.round((+END - +STANDARD_END) / DAY);
const short = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });

const FLAKES = [6, 14, 23, 31, 38, 47, 55, 63, 71, 79, 86, 94];

export function PromoBanner() {
  const [optedIn, setOptedIn] = useState(false);
  const [asking, setAsking] = useState(false);

  return (
    <section
      className={`xmas-banner group relative isolate overflow-hidden rounded-xl border px-4 py-3 transition-colors duration-500 ${
        optedIn ? "border-mint/40 bg-mint-soft/30" : "border-border bg-ink-raised"
      }`}
    >
      {/* snowfall */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        {FLAKES.map((x, i) => (
          <span
            key={x}
            className="xmas-flake absolute -top-2 rounded-full bg-foreground/25"
            style={{ left: `${x}%`, width: i % 3 ? 3 : 4, height: i % 3 ? 3 : 4, animationDelay: `${(i * 0.73) % 6}s`, animationDuration: `${6 + (i % 4)}s` }}
          />
        ))}
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-6">
        {/* message */}
        <div className="flex min-w-0 items-center gap-3 lg:w-[34%]">
          <span className="xmas-gift relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brass-soft text-brass">
            <Gift className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-foreground">{promoBanner.title}</h2>
            <p className="truncate text-xs text-muted">{promoBanner.body}</p>
          </div>
        </div>

        {/* return-window timeline */}
        <div className="min-w-0 flex-1" aria-label={`Return window: 30 days as standard, extended to ${short(END)} when you opt in`}>
          <div className="relative h-5">
            {/* track */}
            <span className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-ink-hover" />
            {/* standard 30 days */}
            <span
              className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-l-full bg-foreground/30"
              style={{ left: at(TODAY), width: `calc(${at(STANDARD_END)} - ${at(TODAY)})` }}
            />
            {/* the extension */}
            <span
              className={`absolute top-1/2 h-1.5 -translate-y-1/2 rounded-r-full ${optedIn ? "bg-mint" : "xmas-extend"}`}
              style={{ left: at(STANDARD_END), width: `calc(100% - ${at(STANDARD_END)})` }}
            />
            {/* markers */}
            <Marker left={at(TODAY)} className="bg-foreground" />
            <span className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 text-mint" style={{ left: at(XMAS) }} title="Christmas Day">
              <TreePine className="h-4 w-4 drop-shadow-[0_0_6px_var(--mint)]" />
            </span>
            <Marker left={at(STANDARD_END)} className="bg-muted" />
            <Marker left="100%" className={optedIn ? "bg-mint" : "bg-brass"} />
          </div>
          <div className="relative mt-1 h-4 text-[10px] text-muted tabular-nums">
            <span className="absolute -translate-x-1/2" style={{ left: at(TODAY) }}>
              Today
            </span>
            <span className="absolute -translate-x-1/2 font-medium text-mint" style={{ left: at(XMAS) }}>
              25 Dec
            </span>
            <span className="absolute -translate-x-1/2" style={{ left: at(STANDARD_END) }}>
              {short(STANDARD_END)}
            </span>
            <span className={`absolute right-0 font-semibold ${optedIn ? "text-mint" : "text-brass"}`}>{short(END)}</span>
          </div>
        </div>

        {/* actions */}
        <div className="flex shrink-0 items-center gap-2">
          <span
            className={`hidden rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums xl:inline-flex ${
              optedIn ? "bg-mint-soft text-mint" : "bg-brass-soft text-brass"
            }`}
          >
            +{EXTRA_DAYS} days
          </span>
          <button
            type="button"
            onClick={() => setAsking(true)}
            aria-label={promoBanner.watchLabel}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-muted transition-colors hover:bg-ink-hover hover:text-foreground"
          >
            <Play className="h-3 w-3 fill-current" />
            <span className="tabular-nums">{promoBanner.watchLabel.replace("Watch ", "")}</span>
          </button>
          {optedIn ? (
            <span
              className="inline-flex items-center gap-1.5 rounded-lg bg-mint px-3 py-1.5 text-sm font-semibold text-on-accent"
              title="On for the season, until 25 Dec"
            >
              <Check className="h-4 w-4" /> You’re in
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setAsking(true)}
              className="group/cta inline-flex items-center gap-1.5 rounded-lg bg-mint py-1.5 pr-2.5 pl-3 text-sm font-semibold text-on-accent shadow-[0_6px_18px_-8px_var(--mint)] transition-opacity hover:opacity-90"
            >
              {promoBanner.ctaLabel}
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover/cta:translate-x-0.5" />
            </button>
          )}
        </div>
      </div>

      {asking && (
        <OptInModal
          optedIn={optedIn}
          onClose={() => setAsking(false)}
          onConfirm={() => {
            setOptedIn(true);
            setAsking(false);
          }}
        />
      )}
    </section>
  );
}

/* ---------------------------------------------------------------- */

const TERMS: Array<{ icon: LucideIcon; title: string; body: string }> = [
  {
    icon: CalendarDays,
    title: "Orders 1 Nov to 25 Dec",
    body: "Returnable until 31 Jan 2027, or 30 days from delivery if later. Includes orders already placed.",
  },
  { icon: Store, title: "All your offers", body: "Product pages show “Christmas returns until 31 Jan”." },
  { icon: RotateCcw, title: "Your usual returns", body: "Same conditions, prepaid labels and refunds." },
  {
    icon: Lock,
    title: "On for the season",
    body: "Once you opt in, it stays on until 25 Dec so every gift buyer sees the same promise.",
  },
];

const WHY: Array<{ icon: LucideIcon; title: string; tip: string }> = [
  { icon: MessageCircle, title: "Gift buyers are asking", tip: "“Can it be returned after Christmas?” is the most common pre-sale question in December." },
  { icon: TrendingUp, title: "Helps buyers say yes", tip: "A visible Christmas returns promise removes the main reason gift buyers hesitate." },
  { icon: CalendarCheck, title: "Refund rate held steady", tip: "Sellers who offered it last year saw a similar refund rate; returns arrive later, not more often." },
  { icon: Store, title: "Big retailers do it", tip: "Most large UK retailers extend returns over Christmas, so buyers expect it." },
];

function OptInModal({ optedIn, onClose, onConfirm }: { optedIn: boolean; onClose: () => void; onConfirm: () => void }) {
  const [agreed, setAgreed] = useState(false);
  const [whyOpen, setWhyOpen] = useState(true);
  const [playing, setPlaying] = useState(false);

  return (
    <Modal
      title="Offer Christmas returns?"
      subtitle="Gift buyers can send back orders until 31 January."
      onClose={onClose}
      width="max-w-lg"
      footer={
        optedIn ? (
          <>
            <span className="mr-auto inline-flex items-center gap-1.5 text-sm text-mint">
              <Check className="h-4 w-4" /> You’re opted in until 25 Dec
            </span>
            <button type="button" onClick={onClose} className={btnGhost}>
              Close
            </button>
          </>
        ) : (
          <>
            <button type="button" onClick={onClose} className={btnGhost}>
              Cancel
            </button>
            <button type="button" disabled={!agreed} onClick={onConfirm} className={btnPrimary}>
              <Gift className="h-4 w-4" /> Opt in
            </button>
          </>
        )
      }
    >
      <div className="space-y-4 pb-4">
        {/* video */}
        <button
          type="button"
          onClick={() => setPlaying((v) => !v)}
          className="group relative flex w-full items-center justify-center gap-3 overflow-hidden rounded-xl border border-border bg-ink py-5 transition-colors hover:bg-ink-hover"
        >
          <span className="pointer-events-none absolute -top-10 -left-10 h-32 w-32 rounded-full bg-mint/10 blur-2xl" />
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-mint-soft text-mint transition-transform group-hover:scale-105">
            <Play className="h-4 w-4 fill-current" />
          </span>
          <span className="text-left">
            <span className="block text-sm font-semibold text-foreground">How it works</span>
            <span className="block text-xs text-muted">{playing ? "Video coming soon" : "Video · 1:00"}</span>
          </span>
        </button>

        {/* terms */}
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
          {TERMS.map((t) => (
            <li key={t.title} className="flex gap-3 px-4 py-3">
              <t.icon className="mt-0.5 h-4 w-4 shrink-0 text-mint" />
              <div>
                <p className="text-sm font-semibold text-foreground">{t.title}</p>
                <p className="text-sm leading-relaxed text-muted">{t.body}</p>
              </div>
            </li>
          ))}
        </ul>

        {/* why */}
        <div>
          <button
            type="button"
            onClick={() => setWhyOpen((v) => !v)}
            aria-expanded={whyOpen}
            className="flex w-full items-center gap-2 rounded-lg bg-ink-hover px-3 py-2.5 text-sm font-semibold text-foreground"
          >
            <Sparkles className="h-4 w-4 text-brass" /> Why opt in
            <ChevronDown className={`ml-auto h-4 w-4 text-muted transition-transform ${whyOpen ? "rotate-180" : ""}`} />
          </button>
          {whyOpen && (
            <ul className="menu-pop mt-2 space-y-1 px-1">
              {WHY.map((w) => (
                <li key={w.title} className="flex items-center gap-2.5 py-1 text-sm text-foreground">
                  <w.icon className="h-4 w-4 shrink-0 text-muted" />
                  {w.title}
                  <span className="group/tip relative">
                    <Info className="h-3.5 w-3.5 cursor-help text-muted" aria-label={w.tip} tabIndex={0} />
                    <span
                      role="tooltip"
                      className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1.5 w-60 -translate-x-1/2 rounded-lg border border-border bg-ink-raised p-2.5 text-xs leading-relaxed font-normal text-muted opacity-0 shadow-lg transition-opacity group-hover/tip:opacity-100 group-focus-within/tip:opacity-100"
                    >
                      {w.tip}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* agreement */}
        {!optedIn && (
          <button
            type="button"
            role="checkbox"
            aria-checked={agreed}
            onClick={() => setAgreed((v) => !v)}
            className={`flex w-full items-start gap-3 rounded-xl px-3 py-3 text-left text-sm transition-colors ${
              agreed ? "bg-mint-soft text-foreground" : "text-foreground hover:bg-ink-hover"
            }`}
          >
            <span className="mt-0.5">
              <Checkbox checked={agreed} />
            </span>
            I’ll accept returns of these orders until 31 Jan 2027, and I understand this can’t be switched off.
          </button>
        )}
      </div>
    </Modal>
  );
}

function Marker({ left, className }: { left: string; className: string }) {
  return <span className={`absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ink-raised ${className}`} style={{ left }} />;
}
