"use client";

import { useSyncExternalStore } from "react";

export type SubmissionStatus =
  | "Waiting for stock"
  | "Waiting for review"
  | "Approved"
  | "Declined"
  | "Already on A1";

export type Submission = {
  id: string;
  ean: string;
  title: string;
  brand: string;
  category: string;
  status: SubmissionStatus;
  addedAt: string; // ISO
  note?: string;
};

export type CatalogueProduct = {
  ean: string;
  title: string;
  brand: string;
  category: string;
  offers: number;
  from: number;
};

/** Products already on A1 (mock lookup). */
export const CATALOGUE: CatalogueProduct[] = [
  { ean: "195950639025", title: "Apple iPhone 17 Pro Max 256GB Cosmic Orange", brand: "Apple", category: "Smartphones", offers: 6, from: 940.48 },
  { ean: "194253401234", title: "Apple iPhone 14 5G Smartphone 128GB", brand: "Apple", category: "Smartphones", offers: 11, from: 279.0 },
  { ean: "0840244706401", title: "Google Pixel 9 128GB Porcelain", brand: "Google", category: "Smartphones", offers: 4, from: 389.99 },
  { ean: "8806095467894", title: "Samsung Galaxy S25 Ultra 512GB Titanium Black", brand: "Samsung", category: "Smartphones", offers: 5, from: 989.0 },
  { ean: "5060123456789", title: "USB-C Hub 7-in-1 Aluminium", brand: "Generic", category: "Accessories", offers: 3, from: 29.99 },
];

export const CATEGORIES = ["Smartphones", "Tablets", "Laptops", "Smartwatches", "Headphones", "Accessories", "Gaming"];

/** GS1 mod-10 check for GTIN-8/12/13/14. */
export function gtinValid(code: string) {
  if (!/^\d{8}$|^\d{12,14}$/.test(code)) return false;
  const digits = code.split("").map(Number);
  const check = digits.pop()!;
  const sum = digits
    .reverse()
    .reduce((acc, d, i) => acc + d * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === check;
}

export const findInCatalogue = (ean: string) =>
  CATALOGUE.find((p) => p.ean === ean || p.ean.replace(/^0+/, "") === ean.replace(/^0+/, ""));

/* ---------- tiny persisted store ---------- */

const KEY = "a1.myProducts";
const EMPTY: Submission[] = [];
let cache: Submission[] | null = null;
const listeners = new Set<() => void>();

function read(): Submission[] {
  if (cache) return cache;
  try {
    cache = JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    cache = [];
  }
  return cache!;
}

function write(next: Submission[]) {
  cache = next;
  localStorage.setItem(KEY, JSON.stringify(next));
  listeners.forEach((l) => l());
}

export function addSubmission(s: Omit<Submission, "id" | "addedAt">) {
  const item: Submission = { ...s, id: `P-${Date.now().toString(36).toUpperCase()}`, addedAt: new Date().toISOString() };
  write([item, ...read().filter((x) => x.ean !== s.ean)]);
  return item;
}

export function removeSubmission(id: string) {
  write(read().filter((x) => x.id !== id));
}

export function useSubmissions() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      const onStorage = (e: StorageEvent) => {
        if (e.key === KEY) {
          cache = null;
          cb();
        }
      };
      window.addEventListener("storage", onStorage);
      return () => {
        listeners.delete(cb);
        window.removeEventListener("storage", onStorage);
      };
    },
    read,
    () => EMPTY,
  );
}
