/** Mock company details shown in the legal footer. Replace with the real ones before launch. */
export const COMPANY = {
  name: "ZEXTONS LIMITED",
  tradingAs: "A1 Tech Deals",
  address: "Unit 4, Sample Business Park, Manchester, M1 1AA, United Kingdom",
  vat: "GB 123 4567 89",
  companyNo: "12345678",
  email: "sellers@example.com",
};

export type PolicySection = { id: string; heading: string; body: string[] };
export type Policy = {
  slug: string;
  title: string;
  summary: string;
  updated: string;
  icon: "terms" | "shipping" | "returns" | "warranty";
  sections: PolicySection[];
};

const C = COMPANY.name;

export const policies: Policy[] = [
  {
    slug: "seller-terms",
    title: "Seller terms & conditions",
    summary: "The complete terms and conditions governing the relationship between sellers and A1 Tech Deals.",
    updated: "1 Oct 2026",
    icon: "terms",
    sections: [
      {
        id: "about",
        heading: "1. About these terms",
        body: [
          `These terms form the agreement between you (“the Seller”) and ${C}, trading as A1 Tech Deals (“A1”, “we”, “us”). By listing a product on the marketplace you accept these terms and the policies linked from this page.`,
          "We may update these terms from time to time. We’ll give you at least 15 days’ notice of any material change by email and in your dashboard.",
        ],
      },
      {
        id: "account",
        heading: "2. Your seller account",
        body: [
          "You must be a registered business and keep your company, VAT and bank details accurate and up to date. You are responsible for everyone you give access to your account.",
          "We may ask for documents to verify your identity or business at any time. Payouts may be paused until verification is complete.",
        ],
      },
      {
        id: "listings",
        heading: "3. Listings and pricing",
        body: [
          "Each listing must match the product page exactly, including model, storage, colour and condition grade. Prices include VAT where applicable and must not be higher than the price you offer elsewhere for the same item.",
          "We may hide or remove listings that are inaccurate, out of stock or breach these terms.",
        ],
      },
      {
        id: "fees",
        heading: "4. Fees and payouts",
        body: [
          "A referral fee is charged on each completed sale at the rate shown in your dashboard, plus VAT. Optional services such as AdBoost are charged only when you turn them on.",
          "Sale proceeds clear 3 working days after dispatch and are paid to your nominated bank account on your chosen schedule. We may hold funds linked to an open return, claim or dispute until it is resolved.",
        ],
      },
      {
        id: "performance",
        heading: "5. Performance standards",
        body: [
          "You must meet the targets shown on your Performance page, including on-time dispatch, return rate and dispute rate. Sellers who fall below target may have their listings limited until performance improves.",
        ],
      },
      {
        id: "termination",
        heading: "6. Suspension and termination",
        body: [
          "Either party may end this agreement with 30 days’ written notice. We may suspend an account immediately for fraud, counterfeit goods or serious breaches of these terms.",
          "Outstanding orders, returns and payouts are completed in line with these terms after termination.",
        ],
      },
      {
        id: "referrals",
        heading: "7. Referral programme",
        body: [
          "When a business you refer is approved as a seller, you earn 50% of the referral fees A1 collects on their sales for their first 30 days, then 10% until 12 months after their approval.",
          "Referral credits are calculated before VAT and added to your Payouts ledger at the start of each month. Self-referrals, and referrals of businesses already in our application process, don’t qualify.",
        ],
      },
      {
        id: "law",
        heading: "8. Governing law",
        body: ["These terms are governed by the laws of England and Wales, and the courts of England and Wales have exclusive jurisdiction."],
      },
    ],
  },
  {
    slug: "shipping",
    title: "Shipping policy",
    summary: "Dispatch requirements, cut-off times, tracking, and shipping method requirements.",
    updated: "15 Sep 2026",
    icon: "shipping",
    sections: [
      {
        id: "dispatch",
        heading: "1. Dispatch times",
        body: [
          "Orders placed before 2pm on a working day must be dispatched the same day. Orders placed after 2pm, or on a weekend or UK bank holiday, must be dispatched the next working day.",
        ],
      },
      {
        id: "tracking",
        heading: "2. Tracking",
        body: [
          "Add a valid tracking number by the end of the ship-by day. An order counts as dispatched on time only when tracking has been added by the deadline.",
        ],
      },
      {
        id: "methods",
        heading: "3. Approved shipping methods",
        body: [
          "Use a tracked service from an approved carrier: Royal Mail Tracked 24/48, Royal Mail Special Delivery, DPD, DHL or Evri Tracked.",
          "Orders over £100 must be sent with a signature on delivery.",
        ],
      },
      {
        id: "packaging",
        heading: "4. Packaging",
        body: [
          "Devices must be packed securely in protective packaging with any included accessories. Packaging must not show pricing or marketing for other retailers.",
        ],
      },
      {
        id: "lost",
        heading: "5. Lost or damaged parcels",
        body: [
          "If a parcel is lost or arrives damaged, you are responsible for raising a claim with the carrier. A1 may refund the customer while your claim is open.",
        ],
      },
    ],
  },
  {
    slug: "returns",
    title: "Returns policy",
    summary: "Return periods, conditions, refund processing, and seller obligations for returns.",
    updated: "15 Sep 2026",
    icon: "returns",
    sections: [
      {
        id: "period",
        heading: "1. Return period",
        body: [
          "Customers can return any item within 30 days of delivery for any reason. Faulty items are covered by the Warranty policy after that.",
        ],
      },
      {
        id: "process",
        heading: "2. How returns work",
        body: [
          "The customer requests a return in their A1 account, and A1 issues a prepaid label. You’ll see the return in your dashboard with tracking, and you must check the item within 2 working days of receiving it.",
        ],
      },
      {
        id: "refunds",
        heading: "3. Refunds",
        body: [
          "Accept the return to refund the customer in full, or propose a partial refund with photos if the item has come back damaged or incomplete. Refunds are deducted from your balance.",
          "If you don’t respond within 2 working days of receipt, the return is accepted automatically.",
        ],
      },
      {
        id: "rejections",
        heading: "4. Rejecting a return",
        body: [
          "You may reject a return only if the item is not the one you sent, or has been activation-locked by the customer. Include photos and the IMEI or serial number as evidence.",
        ],
      },
    ],
  },
  {
    slug: "warranty",
    title: "Warranty policy",
    summary: "12-month warranty coverage, exclusions, and warranty claim process.",
    updated: "1 Aug 2026",
    icon: "warranty",
    sections: [
      {
        id: "coverage",
        heading: "1. Coverage",
        body: [
          "Every device sold on A1 Tech Deals comes with a 12-month warranty from the delivery date. It covers faults that occur under normal use, including battery health falling below 80%.",
        ],
      },
      {
        id: "exclusions",
        heading: "2. Exclusions",
        body: [
          "The warranty does not cover accidental damage, liquid damage, cosmetic wear, unauthorised repairs, or software issues caused by the customer.",
        ],
      },
      {
        id: "claims",
        heading: "3. Making a claim",
        body: [
          "The customer raises a warranty claim in their A1 account. You can repair, replace, or refund the item within 10 working days of receiving it back.",
          "If the fault can’t be reproduced, send your test results to A1, and the device will be returned to the customer.",
        ],
      },
      {
        id: "costs",
        heading: "4. Costs",
        body: ["You cover the cost of repairs, replacements and return shipping for valid warranty claims."],
      },
    ],
  },
];

export const getPolicy = (slug: string) => policies.find((p) => p.slug === slug);
