"use client";

import { useEffect, useState } from "react";

type Line = { kind: "sale" | "payout" | "boost" | "review"; text: string; amount?: string };

const FEED: Line[] = [
  { kind: "sale", text: "iPhone 17 256GB White", amount: "+£749.99" },
  { kind: "sale", text: "Galaxy A17 5G Black", amount: "+£194.99" },
  { kind: "review", text: "★★★★★ “Arrived next day, mint condition”" },
  { kind: "sale", text: "Pixel 9 128GB Porcelain", amount: "+£389.99" },
  { kind: "payout", text: "Payout to ••••9211", amount: "£1,384.52" },
  { kind: "boost", text: "AdBoost won the buy box · iPhone 17 Pro" },
  { kind: "sale", text: "iPad Air 11\" M2 Space Grey", amount: "+£489.00" },
  { kind: "sale", text: "Apple Watch S10 46mm", amount: "+£379.00" },
  { kind: "review", text: "★★★★★ “Great seller, would buy again”" },
  { kind: "sale", text: "Galaxy S25 Ultra 512GB", amount: "+£1,049.00" },
];

const TAG: Record<Line["kind"], string> = { sale: "SALE", payout: "PAID", boost: "BOOST", review: "REVIEW" };
const VISIBLE = 7;
/** Deterministic clock so the server and browser render the same receipt. */
const time = (n: number) => {
  const m = 9 * 60 + 12 + n * 3;
  return `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};

/** A till-roll printer that keeps printing the day's sales. */
export function ReceiptPrinter() {
  const [count, setCount] = useState(VISIBLE);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setCount((c) => c + 1), 1900);
    return () => clearInterval(id);
  }, []);

  // Newest first, just under the slot; older lines are pushed down the roll.
  const lines = Array.from({ length: VISIBLE }, (_, i) => count - 1 - i).filter((n) => n >= 0);
  const total = lines.reduce((sum, n) => {
    const a = FEED[n % FEED.length].amount;
    return FEED[n % FEED.length].kind === "sale" && a ? sum + Number(a.replace(/[^0-9.]/g, "")) : sum;
  }, 0);

  return (
    <div className="relative mx-auto w-full max-w-sm">
      {/* printer body */}
      <div className="relative z-10 rounded-2xl border border-border bg-ink-raised px-5 pt-4 pb-3 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.6)]">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-xs font-medium text-muted">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-mint opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-mint" />
            </span>
            Live from your shop
          </span>
          <span className="font-mono text-[10px] tracking-widest text-muted">A1·TD</span>
        </div>
        {/* paper slot */}
        <div className="mt-3 h-2 rounded-full bg-background shadow-[inset_0_2px_4px_rgba(0,0,0,0.6)]" />
      </div>

      {/* the roll */}
      <div className="receipt-paper relative -mt-2 mx-4 overflow-hidden rounded-b-sm px-5 pt-5 pb-8 font-mono text-[12px] text-[#2b2a26]">
        <p className="text-center text-[10px] tracking-[0.3em] text-[#2b2a26]/60">— TODAY —</p>
        <ul className="mt-2">
          {lines.map((n, i) => {
            const l = FEED[n % FEED.length];
            return (
              <li key={n} className={`${i === 0 ? "receipt-line-in" : ""} border-b border-dashed border-[#2b2a26]/15 py-1.5`}>
                <div className="flex items-baseline gap-2">
                  <span className="text-[10px] text-[#2b2a26]/50 tabular-nums">{time(n)}</span>
                  <span
                    className={`rounded-sm px-1 text-[9px] font-bold tracking-wider ${
                      l.kind === "sale"
                        ? "bg-[#2b2a26] text-[#f6f3ea]"
                        : l.kind === "payout"
                          ? "bg-[#1f7a5a] text-white"
                          : l.kind === "boost"
                            ? "bg-[#b88a1b] text-white"
                            : "border border-[#2b2a26]/40"
                    }`}
                  >
                    {TAG[l.kind]}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{l.text}</span>
                  {l.amount && <span className="font-semibold tabular-nums">{l.amount}</span>}
                </div>
              </li>
            );
          })}
        </ul>
        <div className="mt-2 flex justify-between border-t-2 border-[#2b2a26]/70 pt-1.5 text-[12px] font-bold">
          <span>ON THIS ROLL</span>
          <span className="tabular-nums">£{total.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
        </div>
      </div>
    </div>
  );
}
