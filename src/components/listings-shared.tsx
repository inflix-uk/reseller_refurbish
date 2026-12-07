"use client";

import { Eye, EyeOff, PackageX, Swords, type LucideIcon } from "lucide-react";
import { gbp, type Listing, type ListingStatus } from "@/lib/listings-data";

export const STATUS_META: Record<
  ListingStatus,
  {
    label: string;
    icon: LucideIcon;
    text: string;
    soft: string;
    border: string;
    dot: string;
    action?: string;
    hint: (l: Listing, price: number) => string;
  }
> = {
  featured: {
    label: "Featured",
    icon: Eye,
    text: "text-mint",
    soft: "bg-mint-soft",
    border: "border-mint/30",
    dot: "bg-mint",
    hint: () => "On the product page",
  },
  held: {
    label: "Held by price",
    icon: EyeOff,
    text: "text-brass",
    soft: "bg-brass-soft",
    border: "border-brass/30",
    dot: "bg-brass",
    action: "Lower price",
    hint: (l, p) => `${gbp(p - l.priceCap)} over the price cap`,
  },
  outbid: {
    label: "Another offer wins",
    icon: Swords,
    text: "text-danger",
    soft: "bg-danger-soft",
    border: "border-danger/30",
    dot: "bg-danger",
    action: "Review offer",
    hint: (l, p) => `${gbp(p - l.winningPrice)} above the best offer`,
  },
  oos: {
    label: "Out of stock",
    icon: PackageX,
    text: "text-muted",
    soft: "bg-ink-hover",
    border: "border-border",
    dot: "bg-muted",
    action: "Add stock",
    hint: () => "Add stock to show it",
  },
};

export function marginTone(m: number) {
  if (m >= 12) return { chip: "bg-mint-soft text-mint", bar: "bg-mint", text: "text-mint" };
  if (m >= 5) return { chip: "bg-brass-soft text-brass", bar: "bg-brass", text: "text-brass" };
  return { chip: "bg-danger-soft text-danger", bar: "bg-danger", text: "text-danger" };
}

const BRAND_HUES: Record<string, string> = {
  Apple: "from-[#f2994a]/35 to-[#f2994a]/5",
  Google: "from-[#56ccf2]/30 to-[#56ccf2]/5",
  Samsung: "from-[#9b8cff]/30 to-[#9b8cff]/5",
};

/** Stylised phone silhouette tinted by brand: no broken image placeholders. */
export function ProductThumb({ listing, size = "md" }: { listing: Listing; size?: "md" | "lg" }) {
  const box = size === "lg" ? "h-14 w-14" : "h-11 w-11";
  const isTablet = listing.title.toLowerCase().includes("ipad");
  return (
    <div
      className={`relative flex ${box} shrink-0 items-center justify-center rounded-xl border border-border bg-gradient-to-br ${
        BRAND_HUES[listing.brand] ?? "from-ink-hover to-transparent"
      }`}
      aria-hidden
    >
      <div
        className={`relative rounded-[5px] border-[1.5px] border-foreground/70 ${
          isTablet ? "h-[52%] w-[62%]" : "h-[64%] w-[38%]"
        }`}
      >
        <span className="absolute left-1/2 top-[3px] h-[2px] w-[30%] -translate-x-1/2 rounded-full bg-foreground/60" />
      </div>
      <span className="absolute -bottom-1 -right-1 rounded-md border border-border bg-ink px-1 text-[9px] font-bold leading-4 text-foreground">
        {listing.grade === "Open box" ? "OB" : listing.grade.replace("Grade ", "")}
      </span>
    </div>
  );
}

export function Switch({
  checked,
  onChange,
  label,
  srOnlyLabel,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label?: string;
  srOnlyLabel?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={srOnlyLabel}
      onClick={(e) => {
        e.stopPropagation();
        onChange(!checked);
      }}
      className="inline-flex items-center gap-2 rounded-lg px-1.5 py-1 text-sm text-foreground"
    >
      <span
        className={`relative inline-block h-5 w-9 shrink-0 rounded-full transition-colors duration-200 ${
          checked ? "bg-mint" : "bg-ink-hover ring-1 ring-inset ring-border"
        }`}
      >
        <span
          className={`absolute left-0.5 top-0.5 block h-4 w-4 rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.35)] transition-transform duration-200 ease-out ${
            checked ? "translate-x-4" : "translate-x-0"
          }`}
        />
      </span>
      {label && <span>{label}</span>}
    </button>
  );
}
