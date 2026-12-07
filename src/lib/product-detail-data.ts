import { products, type CatalogueItem } from "@/lib/products-data";

export type ProductListing = {
  grade: "New" | "Open box" | "Grade A" | "Grade B" | "Grade C";
  price: number;
  stock: number;
  active: boolean;
};

export type ProductDetail = CatalogueItem & {
  sku: string;
  category: string;
  description: string[];
  highlights: Array<{ label: string; value: string }>;
  info: { manufacturer: string; brand: string; model: string; colour: string };
  /** "Group - Label" → value; " - " separated values render as lists. */
  specs: Array<[string, string]>;
  myListings: ProductListing[];
  featuredIsYours: boolean;
};

const IPHONE_17_WHITE: Omit<ProductDetail, keyof CatalogueItem> = {
  sku: "A1T-BDCDBQC3W9",
  category: "Apple iPhones",
  description: [
    "Apple iPhone 17 in White with 256GB of storage. It has a 6.3-inch Super Retina XDR OLED display (2622 × 1206 pixels at 460 ppi) with ProMotion adaptive refresh rates up to 120Hz, an Always-On display, Dynamic Island and up to 3,000 nits peak brightness outdoors. The front is protected by Ceramic Shield 2 in an aluminium design, and the phone is rated IP68 for splash, water and dust resistance (maximum depth of 6 metres for up to 30 minutes under IEC 60529).",
    "Performance comes from the A19 chip, with a 6-core CPU (2 performance and 4 efficiency cores), a 5-core GPU with Neural Accelerators and a 16-core Neural Engine, and it is built for Apple Intelligence. It runs iOS 26.",
    "On the back is the 48MP Dual Fusion camera system: a 48MP Fusion Main camera that also gives a 12MP optical-quality 2x Telephoto, and a 48MP Fusion Ultra Wide camera with a 120-degree field of view that also takes 48MP macro photos. The rear and front cameras both record 4K Dolby Vision video at up to 60 fps, and the 18MP Center Stage front camera can widen the frame for group selfies and video calls.",
    "Apple rates the battery at up to 30 hours of video playback (up to 27 hours streamed). It charges over USB-C and supports MagSafe and Qi2 wireless charging at up to 25W, reaching up to 50% in around 20 minutes with a 40W or higher adapter (sold separately).",
    "Connectivity includes 5G, Gigabit LTE, Wi-Fi 7 through Apple's N1 wireless chip, Bluetooth 6, NFC, second-generation Ultra Wideband and precision dual-frequency GPS. It takes a nano-SIM and an eSIM, with dual eSIM support. Face ID secures unlocking and Apple Pay, and safety features include Emergency SOS via satellite and Crash Detection.",
    "In the box: iPhone 17 with iOS 26, a 1m USB-C charge cable and documentation. A power adapter is not included.",
  ],
  highlights: [
    { label: "Storage", value: "256GB" },
    { label: "Display", value: "6.3\" 120Hz" },
    { label: "Chip", value: "A19" },
    { label: "Battery", value: "30h video" },
    { label: "Camera", value: "48MP Dual" },
  ],
  info: { manufacturer: "Apple", brand: "Apple", model: "MG6K4QN/A", colour: "White" },
  specs: [
    ["Overview - Brand", "Apple"],
    ["Overview - Model", "iPhone 17"],
    ["Overview - Type", "SIM-free smartphone"],
    ["Overview - Colour", "White"],
    ["Overview - SIM type", "Dual SIM (nano-SIM & eSIM) - Dual eSIM support"],
    ["Overview - Processor", "A19 chip - 6-core CPU with 2 performance and 4 efficiency cores - 5-core GPU - 16-core Neural Engine - Hardware-accelerated ray tracing"],
    ["Overview - Operating system", "iOS 26"],
    ["Overview - Storage", "256GB"],
    ["Overview - Memory card", "Not supported (no microSD slot)"],
    ["Screen - Screen size", "6.3 inches"],
    ["Screen - Screen type", "Super Retina XDR display"],
    ["Screen - Screen resolution", "2622 × 1206p"],
    ["Screen - PPI", "460 ppi"],
    ["Screen - Touchscreen", "Yes"],
    ["Screen - Screen features", "Dynamic Island - Always-On display - ProMotion technology with adaptive refresh rates up to 120Hz - HDR display - True Tone - Wide colour (P3) - Haptic Touch - 2,000,000:1 contrast ratio (typical) - 1,000 nits max brightness (typical); 1,600 nits peak brightness (HDR); 3,000 nits peak brightness (outdoor); 1 nit minimum brightness - Fingerprint-resistant oleophobic coating - Anti-reflective coating - Support for display of multiple languages and characters simultaneously"],
    ["Camera - Camera", "Main: Dual 48 MP / 48 MP - Front: 18 MP"],
    ["Camera - Flash", "True Tone flash"],
    ["Camera - Video resolution", "Main: 4K Dolby Vision video recording at 24 fps, 25 fps, 30 fps or 60 fps - Front: 4K Dolby Vision video recording at 24 fps, 25 fps, 30 fps or 60 fps"],
    ["Camera - Camera features", "48MP Dual Fusion camera system - 48MP Fusion Main: 26mm, ƒ/1.6 aperture, sensor-shift optical image stabilisation, 100% Focus Pixels, support for super-high-resolution photos (24MP and 48MP) - Also enables 12MP optical-quality 2x Telephoto: 52mm, ƒ/1.6 aperture, sensor-shift optical image stabilisation, 100% Focus Pixels - 48MP Fusion Ultra Wide: 13mm, ƒ/2.2 aperture and 120° field of view, Hybrid Focus Pixels, support for super-high-resolution photos (24MP and 48MP) - 2x optical zoom in, 2x optical zoom out; 4x optical zoom range - Digital zoom up to 10x - Sapphire crystal lens cover - True Tone flash - Photonic Engine - Deep Fusion - Smart HDR 5 - Next-generation portraits with Focus and Depth Control - Portrait Lighting with six effects - Night mode - Panorama (up to 63MP) - Latest-generation Photographic Styles - Spatial photos - 48MP macro photography - Wide colour capture for photos and Live Photos - Lens correction (Fusion Ultra Wide) - Advanced red-eye correction - Auto image stabilisation - Burst mode - Photo geotagging - Image formats captured: HEIF and JPEG"],
    ["Connectivity - Network", "5G"],
    ["Connectivity - 4G network", "4G / 5G"],
    ["Connectivity - WiFi", "WiFi 7"],
    ["Connectivity - Bluetooth", "Bluetooth 6"],
    ["Connectivity - NFC", "Yes"],
    ["Connectivity - GPS", "Yes"],
    ["Connectivity - Charging port", "USB-C"],
    ["Connectivity - Speakers", "Stereo speakers"],
    ["Connectivity - Sensor", "Face ID - Barometer - High dynamic range gyro - High-g accelerometer - Proximity sensor - Dual ambient light sensors"],
    ["Power - Battery", "Lithium-ion"],
    ["Power - Battery capacity", "3700 mAh"],
    ["Power - Video playback", "Up to 30 hours video playback - Up to 27 hours video playback (streamed)"],
    ["Power - Charger / plug in the box", "Not included (USB-C charge cable only; power adapter sold separately)"],
    ["General - Weight", "177 g"],
    ["General - Dimensions", "149.6 × 71.5 × 7.95 mm (H x W x D)"],
    ["General - Box contents", "Apple iPhone 17 - USB-C charge cable x 1 - Documentation"],
    ["Features - Speakerphone", "Yes"],
    ["Features - Video calling", "Yes"],
    ["Features - Virtual assistant", "Siri"],
    ["Features - Water/dust resistance", "Rated IP68 (maximum depth of 6 metres up to 30 minutes) under IEC standard 60529"],
    ["Features - Other features", "Apple Intelligence - MagSafe wireless charging - Qi wireless charging"],
    ["Basic Specifications - Product Type", "5G smartphone"],
    ["Basic Specifications - Product Series", "iPhone 17 series"],
    ["Basic Specifications - Smartphone Storage", "256 GB"],
    ["Basic Specifications - Colour", "White"],
    ["Basic Specifications - LHNColour", "White"],
  ],
  myListings: [
    { grade: "New", price: 200.0, stock: 1, active: false },
    { grade: "Open box", price: 749.99, stock: 2, active: true },
  ],
  featuredIsYours: false,
};

const colourName = (title: string) => title.split(/\s+-\s+|\s/).slice(-1)[0];

function generic(p: CatalogueItem): Omit<ProductDetail, keyof CatalogueItem> {
  const storage = p.title.match(/(\d+)\s?GB/)?.[0] ?? "—";
  const colour = colourName(p.title);
  const kindLabel = { phone: "Smartphone", tablet: "Tablet", watch: "Wearable", camera: "Camera" }[p.kind];
  return {
    sku: `A1T-${p.ean.slice(-8)}`,
    category: `${p.brand} ${kindLabel}s`,
    description: [
      `${p.title}. Supplied as a genuine ${p.brand} product, matched to the official GTIN ${p.ean}.`,
      `Full specifications below come from the manufacturer’s data. Check your unit matches the model and colour before listing.`,
    ],
    highlights: [
      { label: "Type", value: kindLabel },
      ...(storage !== "—" ? [{ label: "Storage", value: storage }] : []),
      { label: "Colour", value: colour },
      { label: "Sellers", value: String(p.sellers) },
    ],
    info: { manufacturer: p.brand, brand: p.brand, model: p.ean.slice(0, 6), colour },
    specs: [
      ["Overview - Brand", p.brand],
      ["Overview - Type", kindLabel],
      ["Overview - Colour", colour],
      ...(storage !== "—" ? ([["Overview - Storage", storage]] as Array<[string, string]>) : []),
      ["Basic Specifications - Product Type", kindLabel],
    ],
    myListings: p.yourPrice != null ? [{ grade: "Grade A", price: p.yourPrice, stock: 1, active: true }] : [],
    featuredIsYours: p.yourPrice != null && p.yourPrice <= p.bestPrice,
  };
}

export function getProductDetail(id: string): ProductDetail | null {
  const p = products.find((x) => x.id === id);
  if (!p) return null;
  return { ...p, ...(id === "c1" ? IPHONE_17_WHITE : generic(p)) };
}
