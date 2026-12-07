"use client";

import { useSyncExternalStore } from "react";

export const ISSUE_STATUSES = ["open", "in_progress", "resolved", "wont_fix"] as const;
export type IssueStatus = (typeof ISSUE_STATUSES)[number];

export const STATUS_LABEL: Record<IssueStatus, string> = {
  open: "Open",
  in_progress: "In progress",
  resolved: "Resolved",
  wont_fix: "Won’t fix",
};

export const ISSUE_TYPES = [
  "Wrong specifications",
  "Wrong or missing images",
  "Wrong title or description",
  "Duplicate product",
  "Wrong category",
  "Other",
] as const;
export type IssueType = (typeof ISSUE_TYPES)[number];

export type Issue = {
  id: string;
  productId: string;
  type: IssueType;
  details: string;
  reportedAt: Date;
  status: IssueStatus;
  updatedAt: Date;
  /** A1's latest note on the issue. */
  reply?: string;
};

const d = (m: number, day: number, h: number, min: number) => new Date(2026, m, day, h, min);

const SEED: Issue[] = [
  {
    id: "ISS-2208",
    productId: "c5",
    type: "Wrong or missing images",
    details: "The second and third gallery images show the Mist Blue colour, not Sage. Customers have asked us which colour they’ll receive.",
    reportedAt: d(11, 2, 9, 40),
    status: "in_progress",
    updatedAt: d(11, 3, 15, 12),
    reply: "Thanks, we’ve confirmed the mix-up and requested new images from the manufacturer feed. We expect to update the gallery within 3 working days.",
  },
  {
    id: "ISS-2191",
    productId: "c11",
    type: "Wrong specifications",
    details: "Specifications list the chip as M1. This GTIN is the M2 model (2024). The title is correct, but the spec table isn’t.",
    reportedAt: d(10, 28, 14, 5),
    status: "open",
    updatedAt: d(10, 28, 14, 5),
  },
  {
    id: "ISS-2154",
    productId: "c3",
    type: "Duplicate product",
    details: "There are two pages for the Galaxy A17 5G 128GB Black with different GTINs (8806097642671 and 8806097642688). Both are the UK model.",
    reportedAt: d(10, 19, 11, 30),
    status: "resolved",
    updatedAt: d(10, 22, 10, 2),
    reply: "Merged into a single product page. Your listing has been moved over automatically, with no action needed.",
  },
  {
    id: "ISS-2120",
    productId: "c12",
    type: "Wrong category",
    details: "This keychain camera is listed under Digital Cameras > DSLR. It should be under Compact & Novelty cameras.",
    reportedAt: d(10, 11, 16, 48),
    status: "resolved",
    updatedAt: d(10, 13, 9, 15),
    reply: "Category updated to Compact & Novelty cameras.",
  },
  {
    id: "ISS-2087",
    productId: "c10",
    type: "Wrong title or description",
    details: "Could the title include “Unlocked”? Buyers keep asking whether it’s network locked.",
    reportedAt: d(10, 4, 10, 10),
    status: "wont_fix",
    updatedAt: d(10, 6, 12, 40),
    reply: "All phones on A1 Tech Deals must be unlocked, so we don’t add it to titles. It’s stated on every product page under Network.",
  },
];

/* ---------- shared in-memory store ---------- */

let issues: Issue[] = SEED;
const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};

export function useIssues() {
  return useSyncExternalStore(subscribe, () => issues, () => SEED);
}

export function addIssue(i: Pick<Issue, "productId" | "type" | "details">) {
  const now = new Date();
  const id = `ISS-${2209 + issues.length - SEED.length}`;
  issues = [{ ...i, id, reportedAt: now, updatedAt: now, status: "open" }, ...issues];
  listeners.forEach((l) => l());
  return id;
}
