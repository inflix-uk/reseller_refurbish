export type ReturnStatus =
  | "Pending review"
  | "Approved"
  | "Shipped back"
  | "Received"
  | "Completed"
  | "Rejected";

export type TrackingState = "Pending" | "In Transit" | "Delivered";

export type ReturnItem = {
  id: string;
  order: string;
  product: string;
  customer: string;
  reason: string;
  type: "Return" | "Warranty";
  status: ReturnStatus;
  refunded: boolean;
  refundAmount: number;
  tracking: TrackingState;
  trackingNo: string;
  date: Date;
};

const PRODUCTS = [
  "Apple iPhone 15 128GB Black",
  "Apple iPhone 13 128GB Midnight",
  "Samsung Galaxy S24 FE 128GB Graphite",
  "Google Pixel 8a 5G 128GB Porcelain",
  "Apple iPhone 14 128GB Purple",
  "Apple iPad 10.2-inch 32GB Space Grey",
  "Samsung Galaxy A55 5G 128GB Navy",
  "Apple iPhone 12 64GB - Black",
  "Google Pixel 9 128GB Obsidian",
  "Apple iPhone 16 128GB Black",
];
const NAMES = ["j.morgan", "kelly.ash", "tomwrightuk", "rachel.k", "danny.b84", "s.okafor", "lucy.hale", "markp", "aimee.r", "craig.t", "nadia.s", "olly.w", "beth.c", "harvey22", "zoe.m"];
const DOMAINS = ["gmail.com", "hotmail.co.uk", "outlook.com", "icloud.com", "yahoo.co.uk"];
const REASONS = ["Changed mind", "Faulty", "Not as described", "Other", "Wrong item", "Battery issue", "Damaged in transit"];

const at = (d: number, m: number) => new Date(2026, m, d);

const head: ReturnItem[] = [
  { id: "RTN-7612", order: "SF-202611-022565", product: "Apple iPhone 17 512GB Lavender", customer: "babypotter_quins@hotmail.co.uk", reason: "Other", type: "Return", status: "Shipped back", refunded: false, refundAmount: 949.0, tracking: "In Transit", trackingNo: "YD095767722GB", date: at(2, 11) },
  { id: "RTN-7591", order: "SF-202611-022654", product: "Apple iPhone 17 256GB Black", customer: "andymw1@hotmail.co.uk", reason: "Other", type: "Return", status: "Shipped back", refunded: false, refundAmount: 759.99, tracking: "In Transit", trackingNo: "YD100975787GB", date: at(1, 11) },
  { id: "RTN-7430", order: "SF-202607-006668", product: "Apple iPhone 17 256GB Physical Dual SIM", customer: "sian.james72@icloud.com", reason: "Other", type: "Warranty", status: "Shipped back", refunded: false, refundAmount: 789.0, tracking: "In Transit", trackingNo: "YD064563450GB", date: at(27, 10) },
  { id: "RTN-7151", order: "SF-202607-001337", product: "Apple iPhone 15 128GB Black", customer: "sharonbeard01@gmail.com", reason: "Other", type: "Warranty", status: "Approved", refunded: false, refundAmount: 429.0, tracking: "Pending", trackingNo: "YD023024257GB", date: at(20, 10) },
  { id: "RTN-7018", order: "SF-202611-010100", product: "Apple iPhone 12 64GB - Black", customer: "paulmatts72@gmail.com", reason: "Changed mind", type: "Return", status: "Completed", refunded: true, refundAmount: 179.99, tracking: "Delivered", trackingNo: "VU991864391GB", date: at(17, 10) },
  { id: "RTN-6381", order: "SF-202608-001846", product: "Samsung Galaxy A57 5G 8GB RAM 256GB", customer: "carlajones2.cj@gmail.com", reason: "Intermittent fault", type: "Warranty", status: "Rejected", refunded: false, refundAmount: 319.0, tracking: "Pending", trackingNo: "VU922725235GB", date: at(2, 10) },
];

// 30 more: 25 completed+refunded, 5 rejected → totals match the tabs.
const tail: ReturnItem[] = Array.from({ length: 30 }, (_, i) => {
  const rejected = i % 6 === 5;
  const completed = !rejected;
  const day = new Date(2026, 9, 30 - Math.floor(i * 1.6));
  const isWarranty = i % 5 === 2;
  const price = [429, 249.99, 289.99, 208.99, 329.99, 124.99, 219.99, 179.99, 389.99, 499][i % 10];
  return {
    id: `RTN-${6300 - i * 37}`,
    order: `SF-2026${String(day.getMonth() + 1).padStart(2, "0")}-${String(4120 + i * 311).padStart(6, "0")}`,
    product: PRODUCTS[i % PRODUCTS.length],
    customer: `${NAMES[i % NAMES.length]}@${DOMAINS[i % DOMAINS.length]}`,
    reason: REASONS[(i * 3) % REASONS.length],
    type: isWarranty ? "Warranty" : "Return",
    status: rejected ? "Rejected" : "Completed",
    // 25 refunds: every completed except one warranty repair.
    refunded: completed && i !== 2,
    refundAmount: price,
    tracking: rejected ? "Pending" : "Delivered",
    trackingNo: `${i % 2 ? "VU" : "YD"}${String(900000000 - i * 7654321).slice(0, 9)}GB`,
    date: day,
  };
});

export const returns: ReturnItem[] = [...head, ...tail];

export const RETURNS_START = new Date(Math.min(...returns.map((r) => +r.date)));
export const RETURNS_END = new Date(Math.max(...returns.map((r) => +r.date)));

export const returnsInsights = {
  returnRate: 3.4, // % of units sold, last 90 days
  benchmark: 4.1,
  avgAckHours: 19,
  refundedValue: returns.filter((r) => r.refunded).reduce((a, r) => a + r.refundAmount, 0),
};

/* ---------- detail ---------- */

export type TimelineEvent = { label: string; at: Date; tone?: "mint" | "brass" | "danger" };
export type ScanEvent = { label: string; place: string; at: Date };

export type ReturnDetail = ReturnItem & {
  customerName: string;
  submittedAt: Date;
  sku: string;
  notes: string;
  photos: number;
  timeline: TimelineEvent[];
  scans: ScanEvent[];
  rejectReason?: string;
};

const NAMES_BY_ID: Record<string, string> = { "RTN-7612": "Gareth Potter", "RTN-7591": "Andy Mwangi", "RTN-7430": "Sian James", "RTN-7151": "Sharon Beard", "RTN-7018": "Paul Matts", "RTN-6381": "Carla Jones" };
const NOTES_BY_ID: Record<string, string> = {
  "RTN-7612": "Did not realise it was a refurb. Wanted new as it will be a gift for partner",
  "RTN-6381": "Screen flickers on and off, mostly when the phone is warm.",
};

const plusH = (d: Date, h: number) => new Date(d.getTime() + h * 3_600_000);

function nameFrom(email: string) {
  return email
    .split("@")[0]
    .replace(/[\d_]+/g, " ")
    .split(/[.\s]+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
}

export function getReturnDetail(num: string): ReturnDetail | null {
  const r = returns.find((x) => x.id === `RTN-${num}`);
  if (!r) return null;
  const submitted = new Date(r.date.getFullYear(), r.date.getMonth(), r.date.getDate(), 13, 47);
  const order = ["Pending review", "Approved", "Shipped back", "Received", "Completed"];
  const reached = r.status === "Rejected" ? 0 : order.indexOf(r.status);

  const timeline: TimelineEvent[] = [{ label: "Submitted", at: submitted }];
  if (r.status === "Rejected") timeline.push({ label: "Rejected", at: plusH(submitted, 22), tone: "danger" });
  if (reached >= 1) timeline.push({ label: "Approved", at: plusH(submitted, 5.05) });
  if (reached >= 2) timeline.push({ label: "Shipped back", at: plusH(submitted, 19.37) });
  if (reached >= 3) timeline.push({ label: "Delivered to you", at: plusH(submitted, 46), tone: "brass" });
  if (reached >= 4) timeline.push({ label: r.refunded ? `Refunded £${r.refundAmount.toFixed(2)}` : "Completed", at: plusH(submitted, 52), tone: "mint" });

  const shipped = plusH(submitted, 19.37);
  const scans: ScanEvent[] =
    r.tracking === "Pending"
      ? []
      : [
          { label: "Item received", place: "Post Office, St Helens", at: shipped },
          { label: "In transit", place: "Warrington Mail Centre", at: plusH(shipped, 9) },
          ...(r.tracking === "Delivered" ? [{ label: "Delivered", place: "WA10 1AX · signed by ZEXTONS", at: plusH(shipped, 26) }] : []),
        ].reverse();

  return {
    ...r,
    customerName: NAMES_BY_ID[r.id] ?? nameFrom(r.customer),
    submittedAt: submitted,
    sku: `A1T-${r.order.slice(-6).replace(/-/g, "")}${r.id.slice(-2)}`,
    notes: NOTES_BY_ID[r.id] ?? (r.type === "Warranty" ? "Fault started after a few weeks of normal use." : "Item not as expected."),
    photos: r.id === "RTN-7612" ? 2 : r.type === "Warranty" ? 3 : 1,
    timeline,
    scans,
    rejectReason: r.status === "Rejected" ? "Outside the 30-day return window and no fault was found in the photos provided." : undefined,
  };
}
