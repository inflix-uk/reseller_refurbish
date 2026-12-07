export type EntryType = "Sale" | "Referral fee" | "Refund" | "AdBoost fee" | "Payout" | "Adjustment";

export type LedgerEntry = {
  id: string;
  date: Date;
  type: EntryType;
  order?: string;
  /** Orders paid out in this payout. */
  orders?: string[];
  description: string;
  net: number;
  vat: number;
  gross: number;
  balance: number;
};

export const balanceSummary = {
  total: 5112.09,
  available: 0,
  pending: 4822.1,
  held: 289.99,
  bank: "••••9211",
  schedule: "Daily",
  nextPayout: new Date(2026, 11, 7),
  /** When pending money clears. */
  clearing: [
    { date: new Date(2026, 11, 7), amount: 1384.52 },
    { date: new Date(2026, 11, 8), amount: 1926.4 },
    { date: new Date(2026, 11, 9), amount: 1511.18 },
  ],
};

const FEE = 0.07; // referral fee, % of sale
const round = (n: number) => Math.round(n * 100) / 100;
const PRICES = [149.99, 389.99, 339.99, 249.99, 194.99, 289.99, 299.99, 329.49, 429, 179.99, 749.99, 208.99];

function build(): LedgerEntry[] {
  const out: Omit<LedgerEntry, "balance">[] = [];
  let seq = 1;
  let orderNo = 120;
  const unpaid: Array<{ order: string; amount: number; day: number }> = [];

  for (let day = 0; day < 31; day++) {
    const date = new Date(2026, 10, 4 + day); // 4 Nov → 4 Dec
    const monthTag = `2026${String(date.getMonth() + 1).padStart(2, "0")}`;

    // Morning payout: everything that has cleared (sales 3+ days old).
    const cleared = unpaid.filter((u) => u.day <= day - 3);
    if (cleared.length) {
      const amount = round(cleared.reduce((a, u) => a + u.amount, 0));
      out.push({
        id: `L${seq++}`,
        date,
        type: "Payout",
        orders: cleared.map((c) => c.order),
        description: "Payout to your bank account",
        net: -amount,
        vat: 0,
        gross: -amount,
      });
      cleared.forEach((c) => unpaid.splice(unpaid.indexOf(c), 1));
    }

    const sales = 3 + ((day * 7) % 5);
    for (let s = 0; s < sales; s++) {
      const price = PRICES[(day * 3 + s * 5) % PRICES.length];
      const order = `SF-${monthTag}-${String((orderNo += 37 + ((s * 13) % 41))).padStart(6, "0")}`;
      const feeNet = round(price * FEE);
      const feeVat = round(feeNet * 0.2);
      out.push({ id: `L${seq++}`, date, type: "Sale", order, description: `Sale: Order #${order}`, net: price, vat: 0, gross: price });
      out.push({ id: `L${seq++}`, date, type: "Referral fee", order, description: `Referral fee: Order #${order}`, net: -feeNet, vat: -feeVat, gross: -round(feeNet + feeVat) });
      let earned = price - feeNet - feeVat;
      if ((day + s) % 9 === 4) {
        const boost = round(price * 0.05);
        out.push({ id: `L${seq++}`, date, type: "AdBoost fee", order, description: `AdBoost 5%: Order #${order}`, net: -boost, vat: -round(boost * 0.2), gross: -round(boost * 1.2) });
        earned -= boost * 1.2;
      }
      unpaid.push({ order, amount: round(earned), day });
    }

    if (day % 6 === 3) {
      const price = PRICES[day % PRICES.length];
      const order = `SF-${monthTag}-${String(orderNo - 300).padStart(6, "0")}`;
      out.push({ id: `L${seq++}`, date, type: "Refund", order, description: `Refund: Order #${order}`, net: -price, vat: 0, gross: -price });
      out.push({ id: `L${seq++}`, date, type: "Referral fee", order, description: `Referral fee refunded: Order #${order}`, net: round(price * FEE), vat: round(price * FEE * 0.2), gross: round(price * FEE * 1.2) });
    }
    if (day === 17) {
      out.push({ id: `L${seq++}`, date, type: "Adjustment", description: "Courier claim credit: Royal Mail ref RM-88412", net: 42.1, vat: 0, gross: 42.1 });
    }
  }

  // Running balance, shifted so today’s closing balance matches the summary.
  let running = 0;
  const withBal = out.map((e) => ({ ...e, balance: (running = round(running + e.gross)) }));
  const shift = round(balanceSummary.total - running);
  return withBal.map((e) => ({ ...e, balance: round(e.balance + shift) })).reverse();
}

export const ledger: LedgerEntry[] = build();
export const LEDGER_START = ledger[ledger.length - 1].date;
export const LEDGER_END = ledger[0].date;

/* ---------------- Pending clearance, by release date ---------------- */

export type PendingOrder = { order: string; product: string; shipped: Date; amount: number };
export type PendingRelease = { date: Date; orders: PendingOrder[]; amount: number; projected: number };

const PRODUCTS = [
  "Apple iPhone 15 128GB · Black · Grade A",
  "Samsung Galaxy S24 256GB · Onyx · Grade B",
  "Apple iPad Air 5 64GB · Blue · Excellent",
  "Google Pixel 8 128GB · Hazel · Grade A",
  "Apple iPhone 14 Pro 256GB · Purple · Grade B",
  "Apple AirPods Pro 2 · White · New",
  "Samsung Galaxy Z Flip5 256GB · Mint · Grade A",
  "Apple Watch Series 9 45mm · Midnight · Grade A",
];

/** Splits `total` into `n` order amounts that add up to it exactly. */
function workingDaysBefore(d: Date, n: number) {
  const out = new Date(d);
  while (n > 0) {
    out.setDate(out.getDate() - 1);
    if (out.getDay() !== 0 && out.getDay() !== 6) n--;
  }
  return out;
}

function split(total: number, n: number, seed: number, release: Date): PendingOrder[] {
  const shipped = workingDaysBefore(release, 3);
  const weights = Array.from({ length: n }, (_, i) => 0.6 + (((seed + i * 7) * 37) % 100) / 100);
  const sum = weights.reduce((a, w) => a + w, 0);
  let left = total;
  return weights.map((w, i) => {
    const amount = i === n - 1 ? round(left) : round((total * w) / sum);
    left = round(left - amount);
    return {
      order: `SF-202612-${String(4100 + seed * 31 + i * 17).padStart(6, "0")}`,
      product: PRODUCTS[(seed + i * 3) % PRODUCTS.length],
      shipped,
      amount,
    };
  });
}

export const pendingReleases: PendingRelease[] = (() => {
  let running = balanceSummary.available;
  return balanceSummary.clearing.map((c, idx) => {
    running = round(running + c.amount);
    const n = [6, 8, 7][idx] ?? 5;
    return { date: c.date, orders: split(c.amount, n, idx + 1, c.date), amount: c.amount, projected: running };
  });
})();

export const vatInvoices = [
  { id: "INV-2026-11", period: "November 2026", fees: 1284.62, vat: 256.92 },
  { id: "INV-2026-10", period: "October 2026", fees: 1102.15, vat: 220.43 },
  { id: "INV-2026-09", period: "September 2026", fees: 968.4, vat: 193.68 },
  { id: "INV-2026-08", period: "August 2026", fees: 1045.07, vat: 209.01 },
];
