"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Download,
  PackageCheck,
  Search,
  Truck,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import {
  ordersList,
  ordersSummary,
  type Order,
  type OrderStatus,
} from "@/lib/mock-data";

type FilterKey = "all" | "awaiting" | "shipped" | "delivered" | "issues";

const STATUS_FILTERS: Array<{ key: FilterKey; label: string }> = [
  { key: "all", label: "All orders" },
  { key: "awaiting", label: "Needs action" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
  { key: "issues", label: "Issues" },
];

const BOXES: Array<{
  key: FilterKey;
  label: string;
  count: number;
  icon: LucideIcon;
}> = [
  { key: "all", label: "All orders", count: ordersSummary.all, icon: PackageCheck },
  {
    key: "awaiting",
    label: "Needs action",
    count: ordersSummary.awaitingDispatch,
    icon: Clock3,
  },
  {
    key: "shipped",
    label: "Shipped",
    count: ordersSummary.shipped,
    icon: Truck,
  },
  {
    key: "delivered",
    label: "Delivered",
    count: ordersSummary.delivered,
    icon: CheckCircle2,
  },
  {
    key: "issues",
    label: "Issues",
    count: ordersSummary.issues,
    icon: XCircle,
  },
];

function matchesFilter(order: Order, filter: FilterKey) {
  if (filter === "all") return true;
  if (filter === "awaiting") {
    return (
      order.status === "Awaiting dispatch" || order.status === "Processing"
    );
  }
  if (filter === "shipped") return order.status === "Shipped";
  if (filter === "delivered") return order.status === "Delivered";
  return order.status === "Cancelled" || order.status === "Refunded";
}

function statusStyles(status: OrderStatus) {
  switch (status) {
    case "Processing":
    case "Awaiting dispatch":
      return "bg-brass-soft text-brass";
    case "Shipped":
    case "Delivered":
      return "bg-mint-soft text-mint";
    case "Cancelled":
    case "Refunded":
      return "bg-danger-soft text-danger";
    default:
      return "bg-ink-hover text-muted";
  }
}

function productInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

const PAGE_SIZES = [5, 10, 25, 50] as const;

export function OrdersPageView() {
  const router = useRouter();
  const [filter, setFilter] = useState<FilterKey>("all");
  const [query, setQuery] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [pageSize, setPageSize] = useState<(typeof PAGE_SIZES)[number]>(5);
  const [page, setPage] = useState(1);

  function openOrder(id: string) {
    router.push(`/orders/${encodeURIComponent(id)}`);
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ordersList.filter((order) => {
      if (!matchesFilter(order, filter)) return false;
      if (!q) return true;
      return (
        order.id.toLowerCase().includes(q) ||
        order.buyer.toLowerCase().includes(q) ||
        order.email.toLowerCase().includes(q) ||
        order.product.toLowerCase().includes(q) ||
        order.sku.toLowerCase().includes(q)
      );
    });
  }, [filter, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);

  const paged = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  useEffect(() => {
    setPage(1);
  }, [filter, query, pageSize]);

  const rangeStart = filtered.length === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const rangeEnd = Math.min(currentPage * pageSize, filtered.length);

  const activeStatusLabel =
    STATUS_FILTERS.find((item) => item.key === filter)?.label ?? "All orders";

  return (
    <div className="animate-fade-up w-full space-y-6 px-6 py-8 lg:px-10">
      <header className="space-y-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">
            Orders
          </h1>
          <p className="mt-1 text-sm text-muted">
            View and manage your orders.
          </p>
        </div>

        <div className="flex w-full flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex min-w-[280px] w-full items-center gap-2 rounded-lg border border-border bg-ink px-3 py-2 text-sm text-muted sm:w-[360px]">
              <Search className="h-4 w-4 shrink-0" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search orders, customers, products..."
                className="w-full bg-transparent text-foreground outline-none placeholder:text-muted"
              />
            </label>

            <label className="inline-flex items-center gap-2 rounded-lg border border-border bg-ink px-3 py-2 text-sm text-muted">
              <CalendarDays className="h-4 w-4" />
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="bg-transparent text-foreground outline-none [color-scheme:dark]"
                aria-label="From date"
              />
            </label>

            <label className="inline-flex items-center gap-2 rounded-lg border border-border bg-ink px-3 py-2 text-sm text-muted">
              <CalendarDays className="h-4 w-4" />
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="bg-transparent text-foreground outline-none [color-scheme:dark]"
                aria-label="To date"
              />
            </label>

            <label className="relative inline-flex items-center gap-2 rounded-lg border border-border bg-ink py-2 pr-8 pl-3 text-sm text-muted">
              <span className="whitespace-nowrap">Per page</span>
              <select
                value={pageSize}
                onChange={(e) =>
                  setPageSize(Number(e.target.value) as (typeof PAGE_SIZES)[number])
                }
                className="appearance-none bg-transparent font-medium text-foreground outline-none"
                aria-label="Orders per page"
              >
                {PAGE_SIZES.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 h-4 w-4 text-muted" />
            </label>
          </div>

          <div className="flex shrink-0 items-center justify-end gap-3">
            <span className="text-sm whitespace-nowrap text-muted">
              {filtered.length} orders found
              {filter !== "all" ? ` · ${activeStatusLabel}` : ""}
            </span>
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-lg bg-mint px-3.5 py-2 text-sm font-semibold text-on-accent shadow-[0_8px_20px_color-mix(in_srgb,var(--mint)_25%,transparent)] transition-opacity hover:opacity-90"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </button>
          </div>
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {BOXES.map(({ key, label, count, icon: Icon }) => {
          const active = filter === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              aria-pressed={active}
              className={`rounded-xl border p-4 text-left transition-colors ${
                active
                  ? "border-mint/45 bg-mint-soft ring-1 ring-mint/25"
                  : "border-border bg-ink-raised hover:bg-ink-hover"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <Icon
                  className={`h-4 w-4 ${active ? "text-mint" : "text-muted"}`}
                />
                <span className="text-xl font-semibold tabular-nums text-foreground">
                  {count}
                </span>
              </div>
              <p
                className={`mt-2 text-sm ${
                  active ? "text-mint" : "text-muted"
                }`}
              >
                {label}
              </p>
            </button>
          );
        })}
      </div>

      <section className="overflow-hidden rounded-xl border border-border bg-ink-raised">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px] text-left text-sm">
            <thead className="border-b border-border bg-ink/50 text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">Order</th>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Items</th>
                <th className="px-4 py-3 font-medium">Total</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="w-12 px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {paged.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-16 text-center text-sm text-muted"
                  >
                    No orders match this search or filter.
                  </td>
                </tr>
              ) : (
                paged.map((order) => (
                  <tr
                    key={order.id}
                    role="link"
                    tabIndex={0}
                    onClick={() => openOrder(order.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        openOrder(order.id);
                      }
                    }}
                    className="cursor-pointer border-b border-border last:border-0 transition-colors hover:bg-ink-hover/50"
                  >
                    <td className="px-4 py-4 align-top">
                      <p className="font-medium text-foreground">{order.id}</p>
                    </td>

                    <td className="px-4 py-4 align-top">
                      <p className="font-medium text-foreground">
                        {order.buyer}
                      </p>
                      <p className="mt-0.5 max-w-[220px] truncate text-xs text-muted">
                        {order.email}
                      </p>
                      <p className="mt-0.5 text-xs text-muted">
                        {order.address}
                      </p>
                    </td>

                    <td className="px-4 py-4 align-top whitespace-nowrap">
                      <p className="text-foreground">{order.relativeTime}</p>
                      <p className="mt-0.5 text-xs text-muted">
                        {order.placedAt}
                      </p>
                    </td>

                    <td className="px-4 py-4 align-top">
                      <div className="flex items-start gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border bg-ink text-[11px] font-semibold text-muted">
                          {productInitials(order.product)}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-foreground">
                            {order.items}x {order.product}
                          </p>
                          <p className="mt-0.5 text-xs text-muted">
                            EAN {order.ean} · Grade {order.grade} · SKU{" "}
                            {order.sku}
                          </p>
                          <p className="mt-0.5 text-xs text-muted">
                            {order.items} unit
                            {order.items === 1 ? "" : "s"} · {order.products}{" "}
                            product
                            {order.products === 1 ? "" : "s"}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-4 align-top whitespace-nowrap">
                      <p className="text-xs text-muted">
                        {order.unitPrice} x {order.items}
                      </p>
                      <p className="mt-0.5 font-semibold tabular-nums text-foreground">
                        {order.total}
                      </p>
                    </td>

                    <td className="px-4 py-4 align-top">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${statusStyles(order.status)}`}
                      >
                        {order.status}
                      </span>
                    </td>

                    <td className="px-4 py-4 align-middle">
                      <span className="inline-flex rounded-lg p-1.5 text-muted">
                        <ChevronRight className="h-4 w-4" />
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-3 border-t border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted">
            Showing{" "}
            <span className="font-medium text-foreground">
              {rangeStart}-{rangeEnd}
            </span>{" "}
            of{" "}
            <span className="font-medium text-foreground">
              {filtered.length}
            </span>
          </p>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={currentPage <= 1}
              className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-sm text-foreground transition-colors hover:bg-ink-hover disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
              Prev
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map(
              (pageNumber) => (
                <button
                  key={pageNumber}
                  type="button"
                  onClick={() => setPage(pageNumber)}
                  className={`min-w-9 rounded-lg px-2.5 py-1.5 text-sm transition-colors ${
                    pageNumber === currentPage
                      ? "bg-mint font-semibold text-on-accent"
                      : "border border-border text-foreground hover:bg-ink-hover"
                  }`}
                >
                  {pageNumber}
                </button>
              ),
            )}

            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages}
              className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-sm text-foreground transition-colors hover:bg-ink-hover disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
