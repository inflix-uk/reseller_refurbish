"use client";

import Link from "next/link";
import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { LampToggle } from "@/components/lamp-toggle";
import { getPolicy } from "@/lib/legal-data";
import { growNav, mainNav } from "@/lib/nav";
import { useSeller } from "@/components/seller-session";

const LABELS: Record<string, string> = {
  team: "Team",
  roles: "Roles",
  settings: "Settings",
  general: "General",
  boost: "AdBoost",
  explained: "AdBoost explained",
  add: "Add product",
  guide: "How returns work",
};

const humanize = (s: string) => s.replace(/-/g, " ").replace(/^\w/, (c) => c.toUpperCase());

function crumbsFor(pathname: string): Array<{ label: string; href: string }> {
  const segs = pathname.split("/").filter(Boolean);
  if (segs.length === 0) return [{ label: "Home", href: "/" }];
  const nav = [...mainNav, ...growNav];
  return segs.map((seg, i) => {
    const href = `/${segs.slice(0, i + 1).join("/")}`;
    if (i === 0) {
      const item = nav.find((n) => n.href === href);
      return { label: item?.label ?? LABELS[seg] ?? humanize(seg), href: seg === "boost" ? "/adboost" : href };
    }
    const parent = segs[0];
    // Real records use database ids (24 hex chars), which mean nothing to a seller.
    const dbId = /^[a-f0-9]{24}$/i.test(seg);
    const label =
      LABELS[seg] ??
      (parent === "returns"
        ? dbId
          ? "Return"
          : `RTN-${seg}`
        : parent === "orders" && dbId
          ? "Order"
          : parent === "report-issues" && dbId
            ? "Issue"
        : parent === "disputes"
          ? "Dispute case"
          : parent === "inbox"
            ? "Conversation"
            : parent === "products"
              ? "Product"
              : parent === "legal"
                ? (getPolicy(seg)?.title ?? humanize(seg))
                : humanize(decodeURIComponent(seg)));
    return { label, href };
  });
}

function Crumbs() {
  const crumbs = crumbsFor(usePathname());
  return (
    <>
      {crumbs.map((c, i) => (
        <span key={c.href} className="flex min-w-0 items-center gap-1.5">
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted/60" />
          {i === crumbs.length - 1 ? (
            <span className="truncate font-medium text-foreground">{c.label}</span>
          ) : (
            <Link href={c.href} className="truncate text-muted transition-colors hover:text-foreground">
              {c.label}
            </Link>
          )}
        </span>
      ))}
    </>
  );
}

export function TopBar() {
  const { seller } = useSeller();
  return (
    <header className="relative z-20 flex h-14 shrink-0 items-center gap-4 border-b border-border bg-background/85 pr-4 pl-6 backdrop-blur lg:pl-10">
      <nav aria-label="Breadcrumb" className="flex min-w-0 flex-1 items-center gap-1.5 text-sm">
        <Link href="/" className="shrink-0 text-muted transition-colors hover:text-foreground">
          {seller?.company || "Refurb Market"}
        </Link>
        {/* The path is only known at request time on dynamic routes, so it streams in. */}
        <Suspense fallback={null}>
          <Crumbs />
        </Suspense>
      </nav>
      <LampToggle />
    </header>
  );
}
