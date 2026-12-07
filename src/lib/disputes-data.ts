export type DisputeStatus = "needs_response" | "under_review" | "closed";
export type Outcome = "won" | "lost";
export type Reason = "Item not received" | "Payment dispute" | "Not as described" | "Faulty item";
export const REASONS: Reason[] = ["Item not received", "Payment dispute", "Not as described", "Faulty item"];

export type Buyer = { name: string; email: string; phone?: string; city: string; postcode: string };
export type TimelineEvent = { label: string; at: Date; by: string };
export type DisputeMessage = { from: "You" | "A1"; text: string; at: Date };

export type Dispute = {
  id: string; // order number
  reason: Reason;
  status: DisputeStatus;
  outcome?: Outcome;
  orderedAt: Date;
  openedAt: Date;
  deadline?: Date;
  closedAt?: Date;
  amount: number;
  /** Money held from your balance while the case is open. */
  held: number;
  /** Buyer details are withheld while a case is under bank review. */
  buyer: Buyer | null;
  items: Array<{ qty: number; title: string }>;
  timeline: TimelineEvent[];
  messages: DisputeMessage[];
};

const d = (m: number, day: number, h = 0, min = 0) => new Date(2026, m, day, h, min);

export const disputes: Dispute[] = [
  {
    id: "SF-202609-008999",
    reason: "Item not received",
    status: "under_review",
    orderedAt: d(8, 14),
    openedAt: d(10, 15, 2, 38),
    amount: 289.99,
    held: 289.99,
    buyer: null,
    items: [{ qty: 1, title: "Samsung Galaxy A56 5G 256GB 8GB RAM - Awesome Light Grey" }],
    timeline: [
      { label: "Case opened", at: d(10, 15, 2, 38), by: "A1 Support" },
      { label: "Evidence added", at: d(10, 17, 12, 18), by: "You" },
      { label: "Evidence added", at: d(10, 17, 16, 55), by: "You" },
      { label: "You submitted evidence", at: d(10, 17, 16, 55), by: "You" },
      { label: "Evidence added", at: d(10, 17, 16, 55), by: "You" },
    ],
    messages: [],
  },
  {
    id: "SF-202607-019117",
    reason: "Payment dispute",
    status: "closed",
    outcome: "lost",
    orderedAt: d(6, 29),
    openedAt: d(9, 27, 9, 12),
    closedAt: d(9, 27, 14, 36),
    amount: 109.99,
    held: 0,
    buyer: { name: "Abdul Khadar Rahim", email: "a.rahim@example.com", phone: "+44 7700 900123", city: "Colchester", postcode: "CO1 2SQ" },
    items: [{ qty: 1, title: "Apple 10.2-inch iPad (2019) Wi-Fi + Cellular 128GB - Space Grey" }],
    timeline: [{ label: "Case closed", at: d(9, 27, 14, 36), by: "A1 Support" }],
    messages: [],
  },
  {
    id: "SF-202608-011402",
    reason: "Not as described",
    status: "closed",
    outcome: "won",
    orderedAt: d(7, 6),
    openedAt: d(7, 21, 10, 4),
    closedAt: d(8, 2, 11, 20),
    amount: 249.99,
    held: 0,
    buyer: { name: "Priya Desai", email: "p.desai@example.com", city: "Leicester", postcode: "LE2 7QD" },
    items: [{ qty: 1, title: "Google Pixel 8 128GB - Hazel - Grade A" }],
    timeline: [
      { label: "Case opened", at: d(7, 21, 10, 4), by: "A1 Support" },
      { label: "Evidence added", at: d(7, 22, 9, 41), by: "You" },
      { label: "You submitted evidence", at: d(7, 22, 9, 47), by: "You" },
      { label: "Case closed in your favour", at: d(8, 2, 11, 20), by: "A1 Support" },
    ],
    messages: [
      { from: "A1", text: "The customer says the battery health is lower than listed. Please send a photo of the battery health screen taken before dispatch.", at: d(7, 21, 10, 6) },
      { from: "You", text: "Attached: battery health 91% photographed on 5 Aug, plus our grading report.", at: d(7, 22, 9, 47) },
      { from: "A1", text: "Thanks, the evidence matches the listing. We’ve closed the case in your favour and released the held funds.", at: d(8, 2, 11, 20) },
    ],
  },
  {
    id: "SF-202606-007731",
    reason: "Item not received",
    status: "closed",
    outcome: "won",
    orderedAt: d(5, 18),
    openedAt: d(6, 2, 15, 30),
    closedAt: d(6, 9, 13, 2),
    amount: 329.49,
    held: 0,
    buyer: { name: "Tom Whitfield", email: "t.whitfield@example.com", city: "Bristol", postcode: "BS3 4LE" },
    items: [{ qty: 1, title: "Apple iPhone 14 128GB - Midnight - Grade B" }],
    timeline: [
      { label: "Case opened", at: d(6, 2, 15, 30), by: "A1 Support" },
      { label: "You submitted evidence", at: d(6, 3, 8, 15), by: "You" },
      { label: "Case closed in your favour", at: d(6, 9, 13, 2), by: "A1 Support" },
    ],
    messages: [],
  },
];

export const getDispute = (id: string) => disputes.find((x) => x.id.toLowerCase() === id.toLowerCase());

/** Whole months between the order and the dispute, as shown on cases. */
export function monthsAfter(x: Dispute) {
  const m = Math.max(1, Math.round((+x.openedAt - +x.orderedAt) / (30.44 * 86400000)));
  return `${m} month${m === 1 ? "" : "s"} after the order`;
}
