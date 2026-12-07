export type ListingStatus = "featured" | "held" | "outbid" | "oos";

export type Listing = {
  id: string;
  title: string;
  brand: string;
  grade: "Grade A" | "Grade B" | "Grade C" | "Open box" | "New";
  sku: string;
  ean: string;
  price: number;
  cost: number;
  stock: number;
  visitors: number;
  adBoost: number; // 0–20 %
  adBoostDefault: boolean;
  active: boolean;
  /** Lowest competing price for the same grade. */
  winningPrice: number;
  /** Max price the marketplace will feature this grade at. */
  priceCap: number;
  competitors: number[];
  history: number[]; // your price, last 8 weeks
  shopsNote: string;
};

/** Marketplace fee model: 8% commission + £3.80 per sale. */
export const COMMISSION = 0.08;
export const FIXED_FEE = 3.8;

export function payout(price: number) {
  return Math.max(0, price * (1 - COMMISSION) - FIXED_FEE);
}

export function marginPct(price: number, cost: number) {
  const net = payout(price);
  return net === 0 ? 0 : ((net - cost) / net) * 100;
}

/** Status is derived, never stored, so edits in the drawer move a row live. */
export function statusOf(l: Pick<Listing, "stock" | "price" | "priceCap" | "winningPrice">): ListingStatus {
  if (l.stock <= 0) return "oos";
  if (l.price > l.priceCap) return "held";
  if (l.price > l.winningPrice) return "outbid";
  return "featured";
}

export const gbp = (n: number) =>
  `£${n.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const listingsSummary = {
  featured: 49,
  held: 9,
  outbid: 14,
  oos: 59,
  hidden: 465,
  fixableByPrice: 9,
  featuredNoBoost: 49,
};

const BASE: Listing[] = [
  {
    id: "L-1001",
    title: "Apple iPhone 17 Pro Max 256GB Cosmic Orange",
    brand: "Apple",
    grade: "Grade A",
    sku: "A1T-9BRY6FSKSZ",
    ean: "195950639025",
    price: 949.98,
    cost: 780,
    stock: 1,
    visitors: 42,
    adBoost: 0,
    adBoostDefault: true,
    active: true,
    winningPrice: 940.48,
    priceCap: 1019,
    competitors: [940.48, 952.0, 965.5, 989.0, 1004.99],
    history: [1019, 999, 989.99, 979, 969.99, 959.99, 949.98, 949.98],
    shopsNote: "No trusted UK shop has had this in stock in the last 3 days.",
  },
  {
    id: "L-1002",
    title: "Apple iPhone 17 Pro 256GB Cosmic Orange",
    brand: "Apple",
    grade: "Open box",
    sku: "A1T-7KQP2WZ8LM",
    ean: "195950638714",
    price: 882.99,
    cost: 720,
    stock: 0,
    visitors: 18,
    adBoost: 0,
    adBoostDefault: true,
    active: true,
    winningPrice: 889.0,
    priceCap: 949,
    competitors: [889.0, 899.99, 915.0],
    history: [929, 919, 909, 899, 899, 889, 882.99, 882.99],
    shopsNote: "2 trusted UK shops sell this new from £999.",
  },
  {
    id: "L-1003",
    title: "Google Pixel 9 128GB Porcelain",
    brand: "Google",
    grade: "Grade A",
    sku: "GP9-128-POR-A",
    ean: "0840244706401",
    price: 389.99,
    cost: 310,
    stock: 1,
    visitors: 27,
    adBoost: 0,
    adBoostDefault: true,
    active: true,
    winningPrice: 394.5,
    priceCap: 429,
    competitors: [394.5, 399.0, 412.0, 419.99],
    history: [429, 419, 409, 399.99, 399.99, 394.99, 389.99, 389.99],
    shopsNote: "Google Store sells this new for £799.",
  },
  {
    id: "L-1004",
    title: "Google Pixel 9 128GB Obsidian",
    brand: "Google",
    grade: "Grade A",
    sku: "GP9-128-OBS-A",
    ean: "0840244706395",
    price: 389.99,
    cost: 305,
    stock: 1,
    visitors: 31,
    adBoost: 0,
    adBoostDefault: true,
    active: true,
    winningPrice: 392.0,
    priceCap: 429,
    competitors: [392.0, 398.5, 405.0],
    history: [419, 415, 409, 399, 395, 392, 389.99, 389.99],
    shopsNote: "Google Store sells this new for £799.",
  },
  {
    id: "L-1005",
    title: "Google Pixel 9 128GB Peony",
    brand: "Google",
    grade: "Grade A",
    sku: "GP9-128-PEO-A",
    ean: "0840244706418",
    price: 389.99,
    cost: 298,
    stock: 3,
    visitors: 12,
    adBoost: 5,
    adBoostDefault: false,
    active: true,
    winningPrice: 399.0,
    priceCap: 429,
    competitors: [399.0, 409.0],
    history: [409, 409, 399, 399, 395, 389.99, 389.99, 389.99],
    shopsNote: "Google Store sells this new for £799.",
  },
  {
    id: "L-1006",
    title: "Google Pixel 9 128GB Wintergreen",
    brand: "Google",
    grade: "Grade B",
    sku: "GP9-128-WIN-B",
    ean: "0840244706425",
    price: 389.99,
    cost: 290,
    stock: 0,
    visitors: 4,
    adBoost: 0,
    adBoostDefault: true,
    active: false,
    winningPrice: 359.0,
    priceCap: 379,
    competitors: [359.0, 365.0, 372.5],
    history: [399, 399, 395, 395, 389.99, 389.99, 389.99, 389.99],
    shopsNote: "No trusted UK shop has had this in stock in the last 3 days.",
  },
  {
    id: "L-1007",
    title: "Samsung Galaxy S25 Ultra 512GB Titanium Black",
    brand: "Samsung",
    grade: "Grade A",
    sku: "SGS25U-512-TB-A",
    ean: "8806095467894",
    price: 1049.0,
    cost: 860,
    stock: 4,
    visitors: 66,
    adBoost: 0,
    adBoostDefault: true,
    active: true,
    winningPrice: 989.0,
    priceCap: 999,
    competitors: [989.0, 995.0, 1010.0, 1035.0],
    history: [1099, 1089, 1079, 1069, 1059, 1049, 1049, 1049],
    shopsNote: "Samsung UK sells this new for £1,449.",
  },
  {
    id: "L-1008",
    title: "Apple iPhone 15 128GB Black",
    brand: "Apple",
    grade: "Grade B",
    sku: "IP15-128-BK-B",
    ean: "194253714624",
    price: 429.0,
    cost: 350,
    stock: 7,
    visitors: 88,
    adBoost: 3,
    adBoostDefault: false,
    active: true,
    winningPrice: 429.0,
    priceCap: 469,
    competitors: [433.0, 439.99, 449.0, 455.0],
    history: [469, 459, 449, 445, 439, 435, 429, 429],
    shopsNote: "3 trusted UK shops sell this refurbished from £449.",
  },
  {
    id: "L-1009",
    title: "Apple iPad Air 11\" M2 128GB Space Grey",
    brand: "Apple",
    grade: "Grade A",
    sku: "IPA11-M2-128-SG",
    ean: "195949236501",
    price: 489.0,
    cost: 410,
    stock: 2,
    visitors: 23,
    adBoost: 0,
    adBoostDefault: true,
    active: true,
    winningPrice: 474.99,
    priceCap: 529,
    competitors: [474.99, 482.0, 499.0],
    history: [519, 509, 499, 499, 495, 489, 489, 489],
    shopsNote: "Apple sells this new for £599.",
  },
  {
    id: "L-1010",
    title: "Samsung Galaxy Z Flip6 256GB Mint",
    brand: "Samsung",
    grade: "Grade C",
    sku: "SZF6-256-MNT-C",
    ean: "8806095426990",
    price: 449.0,
    cost: 360,
    stock: 0,
    visitors: 9,
    adBoost: 0,
    adBoostDefault: true,
    active: true,
    winningPrice: 455.0,
    priceCap: 499,
    competitors: [455.0, 469.0],
    history: [499, 489, 479, 469, 459, 449, 449, 449],
    shopsNote: "No trusted UK shop has had this in stock in the last 3 days.",
  },
];

/* ---------- generated sample listings, so the table has several pages ---------- */

const MODELS: Array<[brand: string, model: string, base: number, eanPrefix: string]> = [
  ["Apple", "iPhone 16 128GB", 589, "1959498"],
  ["Apple", "iPhone 16 Pro 256GB", 829, "1959499"],
  ["Apple", "iPhone 15 128GB", 449, "1959490"],
  ["Apple", "iPhone 15 Pro 128GB", 619, "1959491"],
  ["Apple", "iPhone 14 128GB", 359, "1949533"],
  ["Apple", "iPhone 13 128GB", 279, "1949532"],
  ["Apple", "iPad Air 11\" M2 128GB", 489, "1959492"],
  ["Apple", "iPad 10th Gen 64GB", 289, "1949537"],
  ["Apple", "Watch Series 10 46mm", 339, "1959497"],
  ["Samsung", "Galaxy S25 256GB", 649, "8806095"],
  ["Samsung", "Galaxy S24 128GB", 429, "8806094"],
  ["Samsung", "Galaxy A56 5G 256GB", 299, "8806096"],
  ["Samsung", "Galaxy Z Fold6 512GB", 1149, "8806093"],
  ["Google", "Pixel 9 128GB", 449, "0840244"],
  ["Google", "Pixel 8a 128GB", 299, "0840243"],
  ["Sony", "WH-1000XM5 Headphones", 219, "4548736"],
];
const COLOURS = ["Black", "White", "Blue", "Green", "Pink", "Graphite"];
const GRADES: Listing["grade"][] = ["Grade A", "Grade B", "Grade C", "Open box", "New"];
const GRADE_FACTOR: Record<Listing["grade"], number> = { New: 1.08, "Open box": 1, "Grade A": 0.92, "Grade B": 0.84, "Grade C": 0.76 };
const NOTES = [
  "2 trusted UK shops have this in stock today.",
  "No trusted UK shop has had this in stock in the last 3 days.",
  "Stock is limited across UK shops this week.",
];

/** Deterministic pseudo-random in [0, 1). */
const rnd = (n: number) => {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};
const r2 = (n: number) => Math.round(n * 100) / 100;

function generate(count: number): Listing[] {
  return Array.from({ length: count }, (_, i) => {
    const [brand, model, base, eanPrefix] = MODELS[i % MODELS.length];
    const colour = COLOURS[(i * 5 + 1) % COLOURS.length];
    const grade = GRADES[(i * 3 + Math.floor(i / MODELS.length)) % GRADES.length];
    const fair = r2(base * GRADE_FACTOR[grade]);
    // Mix of states: featured, outbid, held by the price cap, and out of stock.
    const kind = rnd(i + 1);
    const winningPrice = r2(fair * (0.97 + rnd(i + 2) * 0.04));
    const price =
      kind < 0.15 ? r2(fair * 1.22) /* above cap → held */ : kind < 0.38 ? r2(winningPrice + 4 + rnd(i + 3) * 25) /* outbid */ : r2(winningPrice - rnd(i + 4) * 6);
    const priceCap = r2(fair * 1.12);
    const stock = rnd(i + 5) < 0.22 ? 0 : 1 + Math.floor(rnd(i + 6) * 14);
    const boosted = rnd(i + 7) < 0.3;
    const competitors = Array.from({ length: 2 + (i % 4) }, (_, k) => r2(winningPrice + k * (6 + rnd(i + k) * 14)));
    const history = Array.from({ length: 8 }, (_, k) => r2(price * (1 + (7 - k) * 0.012 * rnd(i + 9))));
    const code = `${brand.slice(0, 2).toUpperCase()}${model.replace(/[^A-Z0-9]/gi, "").slice(0, 6).toUpperCase()}`;
    return {
      id: `L-${1011 + i}`,
      title: `${brand} ${model} ${colour}`,
      brand,
      grade,
      sku: `${code}-${colour.slice(0, 3).toUpperCase()}-${grade === "New" ? "N" : grade === "Open box" ? "OB" : grade.slice(-1)}${i}`,
      ean: `${eanPrefix}${String(100000 + Math.floor(rnd(i + 8) * 899999))}`.slice(0, 13),
      price,
      cost: r2(fair * 0.74),
      stock,
      visitors: Math.round(2 + rnd(i + 10) * 60),
      adBoost: boosted ? [3, 5, 8, 10][i % 4] : 0,
      adBoostDefault: !boosted,
      active: rnd(i + 11) > 0.08,
      winningPrice,
      priceCap,
      competitors,
      history,
      shopsNote: NOTES[i % NOTES.length],
    };
  });
}

export const listings: Listing[] = [...BASE, ...generate(62)];
