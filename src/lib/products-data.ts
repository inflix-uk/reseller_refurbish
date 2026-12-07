export type CatalogueItem = {
  id: string;
  title: string;
  brand: string;
  ean: string;
  sellers: number;
  kind: "phone" | "tablet" | "watch" | "camera";
  /** Device finish, used to tint the illustration. */
  colour: string;
  /** Your price when you already have a listing. */
  yourPrice?: number;
  /** Best offer on A1 right now. */
  bestPrice: number;
};

export const CATALOGUE_TOTAL = 161284;

export const products: CatalogueItem[] = [
  { id: "c1", title: "Apple iPhone 17 256GB White", brand: "Apple", ean: "195950643718", sellers: 4, kind: "phone", colour: "#ecebe6", yourPrice: 749.99, bestPrice: 739.0 },
  { id: "c2", title: "Apple iPhone 17 256GB Black", brand: "Apple", ean: "195950643510", sellers: 1, kind: "phone", colour: "#2a2b2e", yourPrice: 759.99, bestPrice: 759.99 },
  { id: "c3", title: "Samsung Galaxy A17 5G 128GB - Black", brand: "Samsung", ean: "8806097642671", sellers: 9, kind: "phone", colour: "#1f2124", yourPrice: 194.99, bestPrice: 189.0 },
  { id: "c4", title: "Apple iPhone 17e 256GB - Black", brand: "Apple", ean: "195951030531", sellers: 3, kind: "phone", colour: "#24262a", bestPrice: 579.0 },
  { id: "c5", title: "Apple iPhone 17 256GB Sage", brand: "Apple", ean: "195950644319", sellers: 5, kind: "phone", colour: "#a9b8a0", yourPrice: 759.99, bestPrice: 749.0 },
  { id: "c6", title: "Apple iPhone 17 256GB Mist Blue", brand: "Apple", ean: "195950643916", sellers: 4, kind: "phone", colour: "#a8bcd1", yourPrice: 749.99, bestPrice: 749.99 },
  { id: "c7", title: "Apple iPhone 16 128GB Black", brand: "Apple", ean: "195949821905", sellers: 3, kind: "phone", colour: "#2b2c30", yourPrice: 200.0, bestPrice: 200.0 },
  { id: "c8", title: "Samsung Galaxy Fit3 Fitness Tracker Grey", brand: "Samsung", ean: "8806095362175", sellers: 2, kind: "watch", colour: "#8d9196", bestPrice: 39.99 },
  { id: "c9", title: "Apple iPhone 17 Pro 256GB Cosmic Orange", brand: "Apple", ean: "195950638714", sellers: 7, kind: "phone", colour: "#e07a3f", yourPrice: 882.99, bestPrice: 889.0 },
  { id: "c10", title: "Google Pixel 9 128GB Porcelain", brand: "Google", ean: "0840244706401", sellers: 4, kind: "phone", colour: "#ece4d6", yourPrice: 389.99, bestPrice: 394.5 },
  { id: "c11", title: "Apple iPad Air 11\" M2 128GB Space Grey", brand: "Apple", ean: "195949236501", sellers: 6, kind: "tablet", colour: "#6e7177", yourPrice: 489.0, bestPrice: 474.99 },
  { id: "c12", title: "KODAK CHARMERA Millennium Keychain Digital Camera 1.6MP Blind Box", brand: "Kodak", ean: "0819624020411", sellers: 2, kind: "camera", colour: "#f2c94c", bestPrice: 29.99 },
  { id: "c13", title: "Samsung Galaxy S25 Ultra 512GB Titanium Black", brand: "Samsung", ean: "8806095467894", sellers: 5, kind: "phone", colour: "#3a3c40", yourPrice: 1049.0, bestPrice: 989.0 },
  { id: "c14", title: "Apple iPhone 17 Pro Max 256GB Deep Blue", brand: "Apple", ean: "195950640021", sellers: 8, kind: "phone", colour: "#2f3e5c", bestPrice: 1099.0 },
  { id: "c15", title: "Google Pixel 9 Pro 256GB Hazel", brand: "Google", ean: "0840244707125", sellers: 3, kind: "phone", colour: "#9a9586", bestPrice: 599.99 },
  { id: "c16", title: "Apple Watch Series 10 46mm Jet Black", brand: "Apple", ean: "195949744112", sellers: 5, kind: "watch", colour: "#1d1e20", bestPrice: 379.0 },
];

export const bestThisWeek = ["c1", "c2", "c3", "c4", "c5", "c6", "c7", "c9", "c10"];
export const bestThisMonth = ["c8", "c2", "c1", "c4", "c3", "c5", "c12", "c13", "c14", "c11"];
export const newThisWeek = ["c14", "c15", "c16", "c12", "c4", "c9"];
