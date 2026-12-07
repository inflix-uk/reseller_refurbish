"use client";

import { useSyncExternalStore } from "react";

export const TOPICS = [
  "Payouts",
  "Listings",
  "Feature requests",
  "Policy",
  "Returns",
  "Order inquiry",
  "Integrations",
  "Something else",
] as const;
export type Topic = (typeof TOPICS)[number];

export type Message = {
  from: "You" | "A1";
  /** Initials of the A1 agent who wrote it. */
  agent?: string;
  text: string;
  at: Date;
  files?: string[];
};

export type OrderContext = {
  kind: "order" | "return";
  number: string;
  items: number;
  total: number;
  customer: string;
  postcode: string;
  href: string;
};

export type Thread = {
  id: string;
  topic: Topic;
  /** Who started it: you asked A1, or A1 asked you. */
  origin: "you" | "a1";
  ref?: string;
  context?: OrderContext;
  state: "action" | "with_a1" | "closed";
  dueAt?: Date;
  closed?: { by: "You" | "A1"; at: Date; note?: string };
  messages: Message[];
};

const d = (month: number, day: number, h: number, m: number) => new Date(2026, month, day, h, m);

const SEED: Thread[] = [
  {
    id: "1042",
    topic: "Integrations",
    origin: "you",
    state: "with_a1",
    messages: [
      { from: "You", text: "can you please add (add note) option on the orders page so we can leave notes for our warehouse team?", at: d(11, 3, 11, 20) },
      { from: "A1", agent: "SR", text: "Thanks for the suggestion! We’ve passed it to the product team. Order notes are on the roadmap. We’ll update you here when there’s news.", at: d(11, 3, 14, 48) },
    ],
  },
  {
    id: "1031",
    topic: "Payouts",
    origin: "you",
    state: "closed",
    closed: { by: "You", at: d(11, 1, 10, 41) },
    messages: [
      { from: "You", text: "Why was Monday’s payout £42.10 lower than my statement?", at: d(11, 1, 9, 5) },
      { from: "A1", agent: "LM", text: "A refund for RTN-7018 (£179.99) was deducted, offset by two new sales. The line is on your statement under ‘Refunds’.", at: d(11, 1, 10, 31) },
      { from: "You", text: "Got it, thanks.", at: d(11, 1, 10, 40) },
    ],
  },
  {
    id: "1019",
    topic: "Returns",
    origin: "you",
    ref: "RTN-6381",
    context: { kind: "return", number: "RTN-6381", items: 1, total: 319, customer: "Carla Jones", postcode: "M14 5RT", href: "/returns/6381" },
    state: "closed",
    closed: { by: "A1", at: d(11, 2, 17, 20), note: "No fault found. Claim rejected." },
    messages: [
      { from: "You", text: "Customer says the screen flickers, but we tested it for an hour with no fault. What should we do?", at: d(11, 2, 15, 2) },
      { from: "A1", agent: "KJ", text: "We reviewed your photos and video. The claim was rejected as no fault found, and the customer has been informed.", at: d(11, 2, 17, 14) },
    ],
  },
  {
    id: "1012",
    topic: "Order inquiry",
    origin: "you",
    ref: "SF-202607-019117",
    context: { kind: "order", number: "SF-202607-019117", items: 1, total: 109.99, customer: "Abdul Khadar Rahim", postcode: "CO1 2SQ", href: "/disputes/SF-202607-019117" },
    state: "closed",
    closed: { by: "A1", at: d(10, 14, 16, 5) },
    messages: [
      { from: "You", text: "Hello, Can you please let me know why I lost this order?", at: d(10, 13, 10, 22) },
      {
        from: "A1",
        agent: "LM",
        text: "The card issuer decided the chargeback in the customer’s favour: the tracking showed delivery to a neighbour without a signature, which the bank didn’t accept as proof. Using signed-for delivery on orders over £100 protects you in cases like this.",
        at: d(10, 14, 16, 2),
      },
    ],
  },
  {
    id: "1007",
    topic: "Order inquiry",
    origin: "a1",
    ref: "SF-202611-016557",
    context: { kind: "order", number: "SF-202611-016557", items: 1, total: 194.99, customer: "Mark Patman", postcode: "CB6 2PY", href: "/orders" },
    state: "closed",
    dueAt: d(10, 30, 23, 59),
    closed: { by: "A1", at: d(11, 2, 9, 30), note: "Customer was able to retrieve the parcel" },
    messages: [
      {
        from: "A1",
        agent: "KJ",
        text: "Hello team, The customer has advised us that they did not receive this order and that the signature on the proof of delivery is not theirs. Additionally, the proof of delivery appears to be non-compliant. We recommend filing a claim with Royal Mail. Please let us know once the claim has been filed, no later than 30 November 2026. Thank you.",
        at: d(10, 27, 14, 45),
      },
    ],
  },
];

export const lastMessage = (t: Thread) => t.messages[t.messages.length - 1];

/* ---------- shared in-memory store (survives client navigation) ---------- */

let threads: Thread[] = SEED;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};

export function useThreads() {
  return useSyncExternalStore(subscribe, () => threads, () => SEED);
}

export function addThread(t: Omit<Thread, "id">) {
  const id = String(1043 + threads.length);
  threads = [{ ...t, id }, ...threads];
  emit();
  return id;
}

export function updateThread(id: string, fn: (t: Thread) => Thread) {
  threads = threads.map((t) => (t.id === id ? fn(t) : t));
  emit();
}
