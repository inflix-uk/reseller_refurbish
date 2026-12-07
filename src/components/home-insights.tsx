"use client";

import Link from "next/link";
import {
  ArrowRight,
  Boxes,
  LayoutList,
  Package,
  RefreshCw,
  ShoppingBag,
} from "lucide-react";
import {
  homeCatalogue,
  homeListings,
  performanceMetrics,
  recentOrders,
  stockHealthItems,
  stockHealthSummary,
} from "@/lib/mock-data";

function productInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function statusStyles(status: "critical" | "low" | "watch") {
  if (status === "critical") {
    return {
      badge: "bg-danger-soft text-danger",
      meta: "text-danger",
      bar: "bg-danger",
      fill: 4,
    };
  }
  if (status === "low") {
    return {
      badge: "bg-brass-soft text-brass",
      meta: "text-brass",
      bar: "bg-brass",
      fill: 22,
    };
  }
  return {
    badge: "bg-mint-soft text-mint",
    meta: "text-muted",
    bar: "bg-mint",
    fill: 48,
  };
}

export function HomeInsights() {
  return (
    <div className="space-y-4">
      <section className="rounded-xl border border-border bg-ink-raised p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-foreground">
            Performance
          </h2>
          <Link
            href="/performance"
            className="inline-flex items-center gap-1 text-sm text-mint transition-colors hover:text-foreground"
          >
            View details
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="flex flex-wrap gap-2">
          {performanceMetrics.map((metric) => (
            <Link
              key={metric.label}
              href={metric.href}
              className="rounded-full border border-mint/35 bg-mint-soft px-3 py-1.5 text-sm text-mint transition-colors hover:border-mint/60 hover:bg-mint/20"
            >
              {metric.label}
            </Link>
          ))}
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-border bg-ink-raised">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-4 py-3.5 sm:px-5">
          <div>
            <h2 className="text-base font-semibold text-foreground">
              Stock health
            </h2>
            <p className="mt-1 text-sm text-muted">
              {stockHealthSummary.activeListings} active listings
              <span className="mx-1.5 text-border">•</span>
              <span className="text-danger">
                {stockHealthSummary.outOfStock} out of stock
              </span>
              <span className="mx-1.5 text-border">•</span>
              <span className="text-danger">
                {stockHealthSummary.critical} critical
              </span>
            </p>
          </div>
          <button
            type="button"
            className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-xs text-muted transition-colors hover:bg-ink-hover hover:text-foreground"
            aria-label="Refresh stock health"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>

        <ul className="divide-y divide-border">
          {stockHealthItems.map((item) => {
            const styles = statusStyles(item.status);
            const label =
              item.status === "critical"
                ? "Critical"
                : item.status === "low"
                  ? "Low"
                  : "Watch";

            return (
              <li
                key={item.id}
                className="flex items-center gap-3 px-4 py-3 sm:gap-4 sm:px-5"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-ink text-[11px] font-semibold tracking-wide text-muted">
                  {productInitials(item.name)}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-medium text-foreground">
                      {item.name}
                    </p>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${styles.badge}`}
                    >
                      {label}
                    </span>
                  </div>
                  <p className={`mt-0.5 text-xs ${styles.meta}`}>
                    Stock: {item.stock} · {item.velocity} · {item.daysLeft}
                  </p>
                  <div className="mt-2 h-1 max-w-[220px] overflow-hidden rounded-full bg-border">
                    <div
                      className={`h-full rounded-full ${styles.bar}`}
                      style={{ width: `${styles.fill}%` }}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-mint/30 bg-mint-soft px-2.5 py-1.5 text-xs font-medium text-mint transition-colors hover:border-mint/50 hover:bg-mint/20"
                >
                  <Package className="h-3.5 w-3.5" />
                  Order {item.orderQty}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="overflow-hidden rounded-xl border border-border bg-ink-raised">
          <div className="flex items-start justify-between gap-2 border-b border-border px-4 py-3.5">
            <div className="min-w-0">
              <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-lg bg-mint-soft text-mint">
                <ShoppingBag className="h-4 w-4" />
              </div>
              <h2 className="text-base font-semibold text-foreground">Orders</h2>
              <p className="mt-0.5 text-sm text-muted">
                View and manage your orders
              </p>
            </div>
            <Link
              href="/orders"
              className="inline-flex shrink-0 items-center gap-1 text-sm text-mint transition-colors hover:text-foreground"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <ul className="divide-y divide-border">
            {recentOrders.map((order) => (
              <li
                key={order.id}
                className="flex items-center justify-between gap-3 px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">
                    {order.id}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-muted">
                    {order.buyer}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm tabular-nums text-foreground">
                    {order.total}
                  </p>
                  <p className="mt-0.5 text-xs text-mint">{order.status}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="overflow-hidden rounded-xl border border-border bg-ink-raised">
          <div className="flex items-start justify-between gap-2 border-b border-border px-4 py-3.5">
            <div className="min-w-0">
              <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-lg bg-brass-soft text-brass">
                <LayoutList className="h-4 w-4" />
              </div>
              <h2 className="text-base font-semibold text-foreground">
                Listings
              </h2>
              <p className="mt-0.5 text-sm text-muted">
                Manage your product listings
              </p>
            </div>
            <Link
              href="/listings"
              className="inline-flex shrink-0 items-center gap-1 text-sm text-mint transition-colors hover:text-foreground"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <ul className="divide-y divide-border">
            {homeListings.map((listing) => (
              <li
                key={listing.sku}
                className="flex items-center justify-between gap-3 px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">
                    {listing.title}
                  </p>
                  <p className="mt-0.5 text-xs text-muted">
                    Stock {listing.stock} · {listing.status}
                  </p>
                </div>
                <p className="shrink-0 text-sm tabular-nums text-foreground">
                  {listing.price}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section className="overflow-hidden rounded-xl border border-border bg-ink-raised">
          <div className="flex items-start justify-between gap-2 border-b border-border px-4 py-3.5">
            <div className="min-w-0">
              <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-ink text-muted">
                <Boxes className="h-4 w-4" />
              </div>
              <h2 className="text-base font-semibold text-foreground">
                Products
              </h2>
              <p className="mt-0.5 text-sm text-muted">
                Browse the product catalogue
              </p>
            </div>
            <Link
              href="/products"
              className="inline-flex shrink-0 items-center gap-1 text-sm text-mint transition-colors hover:text-foreground"
            >
              Browse
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <ul className="divide-y divide-border">
            {homeCatalogue.map((product) => (
              <li
                key={product.id}
                className="flex items-center justify-between gap-3 px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">
                    {product.title}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-muted">
                    {product.category} · {product.margin}
                  </p>
                </div>
                <p className="shrink-0 text-sm tabular-nums text-foreground">
                  {product.price}
                </p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
