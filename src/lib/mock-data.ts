export const salesSummary = {
  rangeLabel: "Today",
  totalSales: "£484.98",
  totalSalesChange: -47.3,
  orders: 2,
  ordersChange: -33.3,
  includeRefundsDefault: false,
};

export type SalesPoint = {
  hour: string;
  current: number;
  previous: number;
};

export const salesSeries: SalesPoint[] = [
  { hour: "00:00", current: 12, previous: 40 },
  { hour: "02:00", current: 18, previous: 55 },
  { hour: "04:00", current: 10, previous: 28 },
  { hour: "06:00", current: 22, previous: 48 },
  { hour: "08:00", current: 35, previous: 90 },
  { hour: "10:00", current: 58, previous: 120 },
  { hour: "12:00", current: 72, previous: 150 },
  { hour: "14:00", current: 95, previous: 170 },
  { hour: "16:00", current: 110, previous: 165 },
  { hour: "18:00", current: 140, previous: 180 },
  { hour: "20:00", current: 160, previous: 175 },
  { hour: "22:00", current: 148, previous: 160 },
  { hour: "23:00", current: 155, previous: 155 },
];

export const ordersSeries: SalesPoint[] = [
  { hour: "00:00", current: 0, previous: 1 },
  { hour: "02:00", current: 0, previous: 0 },
  { hour: "04:00", current: 0, previous: 1 },
  { hour: "06:00", current: 0, previous: 0 },
  { hour: "08:00", current: 0, previous: 1 },
  { hour: "10:00", current: 1, previous: 0 },
  { hour: "12:00", current: 0, previous: 1 },
  { hour: "14:00", current: 1, previous: 1 },
  { hour: "16:00", current: 0, previous: 0 },
  { hour: "18:00", current: 0, previous: 1 },
  { hour: "20:00", current: 0, previous: 0 },
  { hour: "22:00", current: 0, previous: 1 },
  { hour: "23:00", current: 0, previous: 0 },
];

export type SalesMetric = "sales" | "orders";

export const promoBanner = {
  title: "Offer Christmas returns.",
  body: "Let buyers return gifts through January and win more seasonal sales.",
  watchLabel: "Watch 1:00",
  ctaLabel: "Opt in",
};

export type OrderStatus =
  | "Processing"
  | "Awaiting dispatch"
  | "Shipped"
  | "Delivered"
  | "Cancelled"
  | "Refunded";

export type Order = {
  id: string;
  buyer: string;
  email: string;
  address: string;
  items: number;
  products: number;
  product: string;
  ean: string;
  grade: string;
  sku: string;
  unitPrice: string;
  total: string;
  status: OrderStatus;
  relativeTime: string;
  placedAt: string;
  channel: "Marketplace" | "Direct";
};

export const recentOrders: Order[] = [
  {
    id: "SF-202612-001265",
    buyer: "Francesca Donati",
    email: "gemma.herbert@salone.co.uk",
    address: "Glasgow, G43 1DZ",
    items: 1,
    products: 1,
    product: "Apple iPhone 14 5G Smartphone",
    ean: "194253401234",
    grade: "A",
    sku: "IP14-128-BK",
    unitPrice: "£289.99",
    total: "£289.99",
    status: "Shipped",
    relativeTime: "4h ago",
    placedAt: "3 Dec 2026, 11:28",
    channel: "Marketplace",
  },
  {
    id: "SF-202612-001248",
    buyer: "James Cole",
    email: "james.cole@email.com",
    address: "London, E1 6AN",
    items: 2,
    products: 2,
    product: "USB-C hub 7-in-1",
    ean: "5060123456789",
    grade: "New",
    sku: "HUB-7IN1-AL",
    unitPrice: "£34.50",
    total: "£354.99",
    status: "Processing",
    relativeTime: "6h ago",
    placedAt: "3 Dec 2026, 09:08",
    channel: "Marketplace",
  },
  {
    id: "SF-202612-001201",
    buyer: "Priya Shah",
    email: "priya.shah@email.com",
    address: "Manchester, M1 2AB",
    items: 1,
    products: 1,
    product: "MagSafe Charger 15W",
    ean: "190199123456",
    grade: "New",
    sku: "MAG-15W",
    unitPrice: "£48.50",
    total: "£48.50",
    status: "Delivered",
    relativeTime: "1d ago",
    placedAt: "2 Dec 2026, 18:41",
    channel: "Direct",
  },
];

export const ordersList: Order[] = [
  ...recentOrders,
  {
    id: "SF-202612-001188",
    buyer: "Omar Farooq",
    email: "omar.f@email.com",
    address: "Birmingham, B1 1AA",
    items: 1,
    products: 1,
    product: "Apple iPad 9.7-inch 2018",
    ean: "190198876543",
    grade: "B",
    sku: "IPAD-97-32-SG",
    unitPrice: "£219.00",
    total: "£219.00",
    status: "Awaiting dispatch",
    relativeTime: "1d ago",
    placedAt: "2 Dec 2026, 16:05",
    channel: "Marketplace",
  },
  {
    id: "SF-202612-001162",
    buyer: "Emily Wright",
    email: "emily.w@email.com",
    address: "Leeds, LS1 4DY",
    items: 3,
    products: 2,
    product: "Laptop Sleeve 14-inch",
    ean: "5050123987654",
    grade: "New",
    sku: "SLV-14-BK",
    unitPrice: "£18.50",
    total: "£67.48",
    status: "Awaiting dispatch",
    relativeTime: "1d ago",
    placedAt: "2 Dec 2026, 11:20",
    channel: "Marketplace",
  },
  {
    id: "SF-202612-001140",
    buyer: "Hassan Ali",
    email: "hassan.ali@email.com",
    address: "Bradford, BD1 1AA",
    items: 1,
    products: 1,
    product: "Bluetooth Tracker Card",
    ean: "5050987123456",
    grade: "New",
    sku: "TRK-CARD-01",
    unitPrice: "£24.99",
    total: "£24.99",
    status: "Delivered",
    relativeTime: "2d ago",
    placedAt: "1 Dec 2026, 19:14",
    channel: "Direct",
  },
  {
    id: "SF-202612-001119",
    buyer: "Nora Blake",
    email: "nora.b@email.com",
    address: "Bristol, BS1 5TR",
    items: 1,
    products: 1,
    product: "Wireless Earbuds Pro Case",
    ean: "5050654987321",
    grade: "New",
    sku: "EAR-PRO-CS",
    unitPrice: "£18.00",
    total: "£18.00",
    status: "Cancelled",
    relativeTime: "2d ago",
    placedAt: "1 Dec 2026, 08:33",
    channel: "Marketplace",
  },
  {
    id: "SF-202612-001098",
    buyer: "Daniel Ruiz",
    email: "d.ruiz@email.com",
    address: "Liverpool, L1 8JQ",
    items: 2,
    products: 1,
    product: "Desk lamp LED",
    ean: "5050432198765",
    grade: "New",
    sku: "LAMP-LED-01",
    unitPrice: "£22.00",
    total: "£44.00",
    status: "Refunded",
    relativeTime: "3d ago",
    placedAt: "30 Nov 2026, 21:02",
    channel: "Marketplace",
  },
  {
    id: "SF-202612-001075",
    buyer: "Ayesha Malik",
    email: "ayesha.m@email.com",
    address: "Cardiff, CF10 1EP",
    items: 1,
    products: 1,
    product: "USB-C hub 7-in-1",
    ean: "5060123456789",
    grade: "New",
    sku: "HUB-7IN1-AL",
    unitPrice: "£34.50",
    total: "£34.50",
    status: "Shipped",
    relativeTime: "3d ago",
    placedAt: "30 Nov 2026, 13:47",
    channel: "Direct",
  },
  {
    id: "SF-202612-001052",
    buyer: "Tom Hughes",
    email: "tom.h@email.com",
    address: "Edinburgh, EH1 1YZ",
    items: 4,
    products: 3,
    product: "Mixed accessories pack",
    ean: "5050111222333",
    grade: "New",
    sku: "MIX-ACC-04",
    unitPrice: "£28.10",
    total: "£112.40",
    status: "Processing",
    relativeTime: "4d ago",
    placedAt: "29 Nov 2026, 10:18",
    channel: "Marketplace",
  },
];

export const ordersSummary = {
  all: ordersList.length,
  awaitingDispatch: ordersList.filter(
    (o) => o.status === "Awaiting dispatch" || o.status === "Processing",
  ).length,
  shipped: ordersList.filter((o) => o.status === "Shipped").length,
  delivered: ordersList.filter((o) => o.status === "Delivered").length,
  issues: ordersList.filter(
    (o) => o.status === "Cancelled" || o.status === "Refunded",
  ).length,
};

export function getOrderById(id: string) {
  return ordersList.find((order) => order.id === id);
}

export type OrderDetail = Order & {
  phone: string;
  purchaseDate: string;
  shipBy: string;
  billingName: string;
  billingLines: string[];
  shippingName: string;
  shippingLines: string[];
  paymentMethod: string;
  shippingCarrier: string;
  trackingNumber: string | null;
  shipmentCreatedAt: string | null;
  shipmentStatus: string | null;
  subtotalExVat: string;
  vat: string;
  referralFee: string;
  released: string;
  pending: string;
  netTotal: string;
  sellerNote: string;
  imei: string;
  itemId: string;
  lineItems: Array<{
    name: string;
    itemId: string;
    sku: string;
    ean: string;
    condition: string;
    qty: number;
    unitPrice: string;
    lineTotal: string;
  }>;
  transactions: Array<{
    label: string;
    type: "SALE" | "REFERRAL FEE" | "REFUND";
    amount: string;
    positive: boolean;
  }>;
};

export function getOrderDetail(id: string): OrderDetail | null {
  const order = getOrderById(id);
  if (!order) return null;

  const shipped =
    order.status === "Shipped" || order.status === "Delivered";
  const cancelled =
    order.status === "Cancelled" || order.status === "Refunded";

  const numericTotal =
    Number(order.total.replace("£", "").replace(",", "")) || 0;
  const referral = Number((numericTotal * 0.084).toFixed(2));
  const net = Number((numericTotal - referral).toFixed(2));
  const money = (n: number) =>
    `£${n.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const [city = "City", postcode = ""] = order.address
    .split(",")
    .map((s) => s.trim());
  const phone = "+44 7700 900123";

  return {
    ...order,
    phone,
    purchaseDate: order.placedAt.includes(",")
      ? `Thu, ${order.placedAt}`
      : order.placedAt,
    shipBy: order.placedAt.includes(",")
      ? `Thu, ${order.placedAt.split(",")[0]}`
      : "Thu, 03 Dec 2026",
    billingName: order.buyer,
    billingLines: [
      "14 Ashton Drive",
      city,
      postcode || "G43 1DZ",
      "United Kingdom",
      phone,
      order.email,
    ],
    shippingName: order.buyer,
    shippingLines: [
      "14 Ashton Drive",
      city,
      postcode || "G43 1DZ",
      "United Kingdom",
      phone,
      order.email,
    ],
    paymentMethod: "Card ······4242",
    shippingCarrier: "Royal Mail",
    trackingNumber: shipped ? `RM${order.id.replace(/\D/g, "").slice(-10)}GB` : null,
    shipmentCreatedAt: shipped ? `${order.placedAt.split(",")[0] || "03 Dec 2026"}, 13:55` : null,
    shipmentStatus: shipped ? "Shipment created" : cancelled ? null : "Not created",
    subtotalExVat: order.total,
    vat: "£0.00",
    referralFee: money(referral),
    released: shipped && order.status === "Delivered" ? money(net) : "£0.00",
    pending: order.status === "Delivered" ? "£0.00" : money(net),
    netTotal: money(net),
    sellerNote: "",
    imei: shipped ? "356938035643809" : "",
    itemId: `ITM-${order.id.slice(-6)}`,
    lineItems: [
      {
        name: order.product,
        itemId: `ITM-${order.id.slice(-6)}`,
        sku: order.sku,
        ean: order.ean,
        condition: order.grade,
        qty: order.items,
        unitPrice: order.unitPrice,
        lineTotal: order.total,
      },
    ],
    transactions: cancelled
      ? [
          {
            label: `Refund: Order #${order.id}`,
            type: "REFUND",
            amount: `-${order.total}`,
            positive: false,
          },
        ]
      : [
          {
            label: `Sale: Order #${order.id}`,
            type: "SALE",
            amount: `+${order.total}`,
            positive: true,
          },
          {
            label: `Referral fee: Order #${order.id}`,
            type: "REFERRAL FEE",
            amount: `-${money(referral)}`,
            positive: false,
          },
        ],
  };
}

export const performanceSnapshot = [
  { label: "Page views", value: "1,284", change: 12.4 },
  { label: "Conversion", value: "2.1%", change: -0.4 },
  { label: "Buy box win", value: "86%", change: 3.2 },
];

export const performanceMetrics = [
  { label: "On-time dispatch", href: "/performance" },
  { label: "Returns", href: "/returns" },
  { label: "Order-issue refunds", href: "/orders" },
  { label: "Disputes", href: "/disputes" },
  { label: "Negative reviews", href: "/performance" },
];

export const stockHealthSummary = {
  activeListings: 131,
  outOfStock: 57,
  critical: 1,
};

export const stockHealthItems = [
  {
    id: "stk-1",
    name: "Apple iPad 9.7-inch 2018 WiFi 32GB Space Grey",
    sku: "IPAD-97-32-SG",
    stock: 0,
    velocity: "0.8/day",
    daysLeft: "<1 day left",
    status: "critical" as const,
    orderQty: 1,
  },
  {
    id: "stk-2",
    name: "Apple iPhone 17 256GB Black",
    sku: "IP17-256-BK",
    stock: 0,
    velocity: "1.2/day",
    daysLeft: "<1 day left",
    status: "critical" as const,
    orderQty: 1,
  },
  {
    id: "stk-3",
    name: "USB-C Hub 7-in-1 Aluminium",
    sku: "HUB-7IN1-AL",
    stock: 3,
    velocity: "1.4/day",
    daysLeft: "2 days left",
    status: "low" as const,
    orderQty: 12,
  },
  {
    id: "stk-4",
    name: "Wireless Earbuds Pro Case",
    sku: "EAR-PRO-CS",
    stock: 8,
    velocity: "0.6/day",
    daysLeft: "13 days left",
    status: "watch" as const,
    orderQty: 20,
  },
];

export const homeListings = [
  {
    sku: "LST-2201",
    title: "Wireless earbuds Pro",
    stock: 84,
    price: "£49.99",
    status: "Active" as const,
  },
  {
    sku: "LST-2188",
    title: "USB-C hub 7-in-1",
    stock: 32,
    price: "£34.50",
    status: "Active" as const,
  },
  {
    sku: "LST-2140",
    title: "Desk lamp LED",
    stock: 12,
    price: "£22.00",
    status: "Paused" as const,
  },
];

export const homeCatalogue = [
  {
    id: "CAT-901",
    title: "MagSafe Charger 15W",
    category: "Accessories",
    price: "£29.00",
    margin: "28%",
  },
  {
    id: "CAT-874",
    title: "Laptop Sleeve 14-inch",
    category: "Bags",
    price: "£18.50",
    margin: "35%",
  },
  {
    id: "CAT-842",
    title: "Bluetooth Tracker Card",
    category: "Gadgets",
    price: "£24.99",
    margin: "31%",
  },
];
