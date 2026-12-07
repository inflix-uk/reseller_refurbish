/** Daily views/sales, 4 Nov – 3 Dec 2026. */
const totals = [65, 58, 48, 75, 77, 85, 80, 85, 70, 63, 75, 95, 58, 115, 105, 98, 103, 97, 90, 132, 110, 105, 113, 152, 106, 110, 130, 100, 90, 89];
const yours = [22, 22, 18, 22, 22, 10, 25, 14, 30, 18, 15, 15, 13, 38, 28, 35, 45, 45, 28, 40, 38, 28, 38, 58, 40, 55, 57, 45, 48, 38];
const sold = [0, 0, 1, 0, 0, 9, 0, 4, 1, 0, 1, 1, 3, 2, 1, 3, 1, 4, 4, 3, 0, 3, 1, 8, 4, 7, 11, 5, 3, 7];
const missed = [0, 1, 8, 1, 0, 2, 2, 3, 1, 1, 0, 1, 0, 2, 2, 2, 1, 1, 0, 3, 0, 3, 4, 5, 2, 3, 1, 2, 1, 2];

export type DayPoint = {
  at: Date;
  date: string;
  yours: number;
  others: number;
  sold: number;
  missed: number;
};

export const daily: DayPoint[] = totals.map((t, i) => {
  const at = new Date(2026, 10, 4 + i);
  return {
    at,
    date: at.toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
    yours: yours[i],
    others: t - yours[i],
    sold: sold[i],
    missed: missed[i],
  };
});

export const DATA_START = daily[0].at;
export const DATA_END = daily[daily.length - 1].at;

export type Opportunity = {
  id: string;
  title: string;
  price: number;
  salesMissed: number;
  viewsMissed: number;
  /** £ cut needed to become the featured offer. */
  cut: number;
  /** Boost % that would get it featured; null when boost can't win. */
  boost: number | null;
};

/** Buyer price includes 20% VAT; commission 8.4% of net. */
export const cutNet = (cut: number) => (cut / 1.2) * 0.916;
/** Boost is charged on the sale price; VAT on the fee is reclaimable. */
export const boostNet = (price: number, pct: number) => (price * pct) / 100;

export function bestMove(o: Opportunity): "boost" | "cut" {
  if (o.boost == null) return "cut";
  return boostNet(o.price, o.boost) / 1.2 < cutNet(o.cut) ? "boost" : "cut";
}

export const opportunities: Opportunity[] = [
  { id: "o1", title: "Apple iPhone 13 128GB Midnight", price: 249.99, salesMissed: 7, viewsMissed: 127, cut: 34.74, boost: 11 },
  { id: "o2", title: "Apple iPad 10.2-inch (8th Generation, 2020) Wi-Fi 32GB - Space Grey", price: 124.99, salesMissed: 7, viewsMissed: 77, cut: 1.25, boost: 5 },
  { id: "o3", title: "Apple iPhone 12 64GB - Black", price: 179.99, salesMissed: 5, viewsMissed: 54, cut: 15.76, boost: 7 },
  { id: "o4", title: "Samsung Galaxy S25 Ultra 5G 256GB - Titanium Silver Blue", price: 639.99, salesMissed: 1, viewsMissed: 45, cut: 21.0, boost: 5 },
  { id: "o5", title: "Apple iPhone 13 128GB Starlight", price: 249.99, salesMissed: 1, viewsMissed: 37, cut: 5.9, boost: 5 },
  { id: "o6", title: "Google Pixel 8a 5G 128GB Porcelain", price: 208.99, salesMissed: 1, viewsMissed: 20, cut: 2.09, boost: 5 },
  { id: "o7", title: "Samsung Galaxy A17 5G 128GB - Black", price: 194.99, salesMissed: 0, viewsMissed: 70, cut: 52.85, boost: null },
  { id: "o8", title: "Google Pixel 10 5G 128GB - Obsidian", price: 474.99, salesMissed: 0, viewsMissed: 65, cut: 103.36, boost: 17 },
  { id: "o9", title: "Samsung Galaxy S24 FE 128GB Graphite", price: 289.99, salesMissed: 0, viewsMissed: 33, cut: 2.9, boost: 5 },
  { id: "o10", title: "Samsung Galaxy S26 Ultra S948 5G Dual SIM Smartphone 12GB RAM 512GB - Black", price: 919.99, salesMissed: 0, viewsMissed: 33, cut: 32.23, boost: 5 },
  { id: "o11", title: "Apple iPhone 14 128GB - Purple", price: 329.99, salesMissed: 0, viewsMissed: 31, cut: 41.2, boost: 9 },
  { id: "o12", title: "Apple iPhone 15 Pro 128GB - Natural Titanium", price: 649.99, salesMissed: 0, viewsMissed: 29, cut: 12.5, boost: 5 },
  { id: "o13", title: "Samsung Galaxy S23 128GB - Phantom Black", price: 279.99, salesMissed: 0, viewsMissed: 27, cut: 3.49, boost: 5 },
  { id: "o14", title: "Google Pixel 9 Pro 256GB - Hazel", price: 599.99, salesMissed: 0, viewsMissed: 24, cut: 18.0, boost: 5 },
  { id: "o15", title: "Apple iPad Air 11\" M2 128GB - Blue", price: 489.0, salesMissed: 0, viewsMissed: 22, cut: 9.99, boost: 5 },
  { id: "o16", title: "Samsung Galaxy Z Fold6 256GB - Silver Shadow", price: 949.0, salesMissed: 0, viewsMissed: 19, cut: 120.0, boost: 15 },
  { id: "o17", title: "Apple iPhone SE (3rd Gen) 64GB - Midnight", price: 149.99, salesMissed: 0, viewsMissed: 17, cut: 4.0, boost: 5 },
  { id: "o18", title: "Google Pixel 7a 128GB - Charcoal", price: 189.99, salesMissed: 0, viewsMissed: 15, cut: 7.5, boost: 6 },
  { id: "o19", title: "Samsung Galaxy A55 5G 128GB - Awesome Navy", price: 219.99, salesMissed: 0, viewsMissed: 14, cut: 1.99, boost: 5 },
  { id: "o20", title: "Apple Watch Series 9 45mm GPS - Midnight", price: 249.0, salesMissed: 0, viewsMissed: 12, cut: 15.0, boost: 8 },
  { id: "o21", title: "Apple AirPods Pro (2nd Gen) USB-C", price: 159.0, salesMissed: 0, viewsMissed: 11, cut: 6.0, boost: null },
  { id: "o22", title: "Samsung Galaxy Tab S9 FE 128GB - Gray", price: 299.0, salesMissed: 0, viewsMissed: 9, cut: 22.0, boost: 7 },
  { id: "o23", title: "Google Pixel 8 128GB - Hazel", price: 289.0, salesMissed: 0, viewsMissed: 8, cut: 3.1, boost: 5 },
];
