"use client";

import Link from "next/link";
import { ArrowLeft, BadgePercent, Ban, Rocket, Scale, ShoppingBag, Tag } from "lucide-react";
import { Card } from "@/components/ui";

const POINTS = [
  {
    icon: BadgePercent,
    title: "Pick a rate from 3% to 20%",
    body: "The boost is an extra commission on the sale price of one listing, on top of your usual fees.",
  },
  {
    icon: ShoppingBag,
    title: "Paid only when it sells",
    body: "Nothing up front. The rate is saved on the order when a customer buys, and taken from that sale’s earnings.",
  },
  {
    icon: Scale,
    title: "First among the same price",
    body: "When several sellers offer a product at the same price, the boosted offer is shown first. A higher boost wins the tie.",
  },
  {
    icon: Ban,
    title: "Never above a cheaper offer",
    body: "A boost doesn’t beat a lower price. If you are more expensive, match the price first, then boost.",
  },
  {
    icon: Tag,
    title: "Marked as Sponsored",
    body: "Boosted offers may be labelled “Sponsored” where customers see them.",
  },
  {
    icon: Rocket,
    title: "Change or stop at any time",
    body: "A new rate or turning the boost off applies to orders placed after the change.",
  },
];

/** Plain explanation of how AdBoost works on Refurb Market. */
export function SellerAdBoostExplained() {
  return (
    <div className="animate-fade-up w-full space-y-6 px-6 py-8 lg:px-10">
      <div>
        <Link href="/adboost" className="inline-flex items-center gap-1.5 text-sm font-medium text-mint hover:underline">
          <ArrowLeft className="h-4 w-4" /> AdBoost
        </Link>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-foreground">AdBoost explained</h1>
        <p className="mt-1 text-sm text-muted">How a boost works, what it costs and when it helps.</p>
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {POINTS.map((p) => (
          <Card key={p.title} className="flex gap-3 p-5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brass-soft text-brass">
              <p.icon className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-foreground">{p.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">{p.body}</p>
            </div>
          </Card>
        ))}
      </div>

      <Card className="p-5">
        <p className="text-sm font-semibold text-foreground">Example</p>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          You and another seller both list an iPhone at £199. With a 5% boost your offer is shown first. When it sells you pay £9.95 boost fee on top of
          your usual commission and fixed fee. If no unit sells, you pay nothing.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/boost" className="inline-flex items-center gap-2 rounded-lg bg-brass px-3.5 py-2 text-sm font-semibold text-on-accent hover:opacity-90">
            <Rocket className="h-4 w-4" /> Boost a listing
          </Link>
          <Link href="/legal/seller-terms#adboost" className="inline-flex items-center rounded-lg border border-border px-3.5 py-2 text-sm font-medium text-foreground hover:bg-ink-hover">
            Seller terms §5
          </Link>
        </div>
      </Card>
    </div>
  );
}
