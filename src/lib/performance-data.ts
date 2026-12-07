export type Direction = "higher" | "lower";

export type Metric = {
  id: string;
  title: string;
  /** Last 90 days, %. */
  value: number;
  /** Last 30 days, %. */
  recent: number;
  target: number;
  platform: number;
  /** Which way is better. */
  better: Direction;
  /** Visible range of the gauge, %. */
  scale: [number, number];
  means: string;
  improve: string;
  /** Weekly values over the 90 days (13 weeks), oldest first. */
  weekly: number[];
};

export const AS_OF = new Date(2026, 11, 4, 12, 12);
export const ORDERS_90 = 226;
export const ORDERS_30 = 88;

export const dispatch: Metric = {
  id: "dispatch",
  title: "On-time dispatch",
  value: 99.1,
  recent: 98.7,
  target: 95,
  platform: 79.5,
  better: "higher",
  scale: [75, 100],
  means:
    "Orders where tracking was added by the ship-by deadline. Orders placed before 2pm on a working day should ship the same day; later orders ship the next working day.",
  improve:
    "Add tracking as soon as you dispatch. The deadline is the end of the ship-by day, and the clock only counts UK working days.",
  weekly: [100, 100, 99.4, 100, 100, 99.2, 100, 100, 98.9, 100, 98.6, 100, 98.4],
};

export const metrics: Metric[] = [
  {
    id: "returns",
    title: "Return rate",
    value: 4,
    recent: 4.5,
    target: 8,
    platform: 3.5,
    better: "lower",
    scale: [0, 12],
    means:
      "How many of your orders came back as return requests (warranty claims are not included). A return counts with the order it came from, so your newest orders can still add to it.",
    improve: "Accurate listings, honest condition grading and secure packaging prevent most returns before they happen.",
    weekly: [3.2, 3.6, 3.4, 3.9, 3.8, 4.1, 3.7, 4.0, 4.2, 4.4, 4.3, 4.6, 4.5],
  },
  {
    id: "refunds",
    title: "Refunds caused by order issues",
    value: 0,
    recent: 0,
    target: 5,
    platform: 3.2,
    better: "lower",
    scale: [0, 8],
    means:
      "Orders refunded because something went wrong with the order itself: faulty or wrong items, items not as described, late delivery, or orders never dispatched.",
    improve:
      "Double-check the item and its condition before sending, and always dispatch on time. A refund for a never-shipped order counts here too.",
    weekly: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  },
  {
    id: "disputes",
    title: "Payment disputes",
    value: 0.9,
    recent: 1.1,
    target: 1,
    platform: 0.4,
    better: "lower",
    scale: [0, 2],
    means: "Payment disputes (chargebacks and PayPal claims) on your orders that were raised with you as a dispute case.",
    improve:
      "Ship promptly with tracked delivery and resolve buyer problems quickly. Disputes usually start when a buyer feels ignored.",
    weekly: [0.6, 0.6, 0.7, 0.7, 0.8, 0.8, 0.8, 0.9, 0.9, 1.0, 1.0, 1.1, 1.1],
  },
  {
    id: "reviews",
    title: "Negative reviews",
    value: 0,
    recent: 0,
    target: 2,
    platform: 0.5,
    better: "lower",
    scale: [0, 3],
    means:
      "Share of reviews we can confidently link to your orders that were 1 or 2 stars. Only linked reviews count, both ways.",
    improve:
      "Great fulfilment and fast, generous problem-solving keep reviews positive. One saved bad experience moves this number.",
    weekly: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  },
];

export type LateOrder = {
  order: string;
  product: string;
  placed: Date;
  shipBy: Date;
  tracked: Date | null;
  status: "late" | "missed";
};

export const lateOrders: LateOrder[] = [
  {
    order: "SF-202611-004417",
    product: "Apple iPhone 14 Pro 256GB · Purple · Grade B",
    placed: new Date(2026, 10, 27, 15, 42),
    shipBy: new Date(2026, 10, 30, 23, 59),
    tracked: new Date(2026, 11, 1, 9, 18),
    status: "late",
  },
  {
    order: "SF-202611-003862",
    product: "Samsung Galaxy S24 256GB · Onyx · Grade B",
    placed: new Date(2026, 10, 19, 11, 5),
    shipBy: new Date(2026, 10, 19, 23, 59),
    tracked: null,
    status: "missed",
  },
];

export type Status = "good" | "watch" | "risk";

/** Good when within target; "watch" when the last 30 days have drifted past it. */
export function statusOf(m: Metric): Status {
  const ok = (v: number) => (m.better === "higher" ? v >= m.target : v <= m.target);
  if (!ok(m.value)) return "risk";
  return ok(m.recent) ? "good" : "watch";
}

/** -1 worse, 0 steady, 1 better (last 30 vs 90 days). */
export function trendOf(m: Metric): -1 | 0 | 1 {
  if (m.recent === m.value) return 0;
  const up = m.recent > m.value;
  return (m.better === "higher") === up ? 1 : -1;
}
