"use client";

import { useState } from "react";
import { SalesChart } from "@/components/sales-chart";
import { SalesRangeFilter } from "@/components/sales-range-filter";
import { salesSummary, type SalesMetric } from "@/lib/mock-data";

function ChangePill({ value }: { value: number }) {
  const negative = value < 0;
  return (
    <span
      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
        negative ? "bg-danger-soft text-danger" : "bg-mint-soft text-mint"
      }`}
    >
      {negative ? "" : "+"}
      {value}%
    </span>
  );
}

export function SalesPanel() {
  const [metric, setMetric] = useState<SalesMetric>("sales");

  return (
    <section className="space-y-5 rounded-2xl border border-border bg-ink-raised p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-foreground">Sales</h2>
        <SalesRangeFilter />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => setMetric("sales")}
          aria-pressed={metric === "sales"}
          className={`rounded-xl border p-4 text-left transition-colors ${
            metric === "sales"
              ? "border-mint/50 bg-mint-soft ring-1 ring-mint/30"
              : "border-border bg-ink hover:bg-ink-hover"
          }`}
        >
          <div className="flex items-center justify-between">
            <p
              className={`text-sm ${
                metric === "sales" ? "text-mint" : "text-muted"
              }`}
            >
              Total sales
            </p>
            <ChangePill value={salesSummary.totalSalesChange} />
          </div>
          <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums text-foreground">
            {salesSummary.totalSales}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setMetric("orders")}
          aria-pressed={metric === "orders"}
          className={`rounded-xl border p-4 text-left transition-colors ${
            metric === "orders"
              ? "border-mint/50 bg-mint-soft ring-1 ring-mint/30"
              : "border-border bg-ink hover:bg-ink-hover"
          }`}
        >
          <div className="flex items-center justify-between">
            <p
              className={`text-sm ${
                metric === "orders" ? "text-mint" : "text-muted"
              }`}
            >
              Orders
            </p>
            <ChangePill value={salesSummary.ordersChange} />
          </div>
          <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums text-foreground">
            {salesSummary.orders}
          </p>
        </button>
      </div>

      <SalesChart metric={metric} />
    </section>
  );
}
