"use client";

import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ordersSeries,
  salesSeries,
  type SalesMetric,
} from "@/lib/mock-data";

function ChartTooltip({
  active,
  payload,
  label,
  metric,
}: {
  active?: boolean;
  payload?: Array<{ dataKey?: string | number; value?: number }>;
  label?: string;
  metric: SalesMetric;
}) {
  if (!active || !payload?.length) return null;

  const current = payload.find((item) => item.dataKey === "current")?.value ?? 0;
  const previous =
    payload.find((item) => item.dataKey === "previous")?.value ?? 0;
  const prefix = metric === "sales" ? "£" : "";
  const suffix = metric === "orders" ? " orders" : "";

  return (
    <div className="rounded-lg border border-border bg-ink-raised px-3 py-2 text-xs shadow-[0_12px_30px_rgba(0,0,0,0.4)]">
      <p className="mb-1.5 font-medium text-foreground">{label}</p>
      <p className="text-mint">
        3 Dec · {prefix}
        {current}
        {suffix}
      </p>
      <p className="text-muted">
        2 Dec · {prefix}
        {previous}
        {suffix}
      </p>
    </div>
  );
}

export function SalesChart({ metric }: { metric: SalesMetric }) {
  const [includeRefunds, setIncludeRefunds] = useState(false);
  const series = metric === "sales" ? salesSeries : ordersSeries;

  const data = series.map((point) => ({
    ...point,
    current: includeRefunds
      ? Math.max(point.current - (metric === "sales" ? 8 : 0), 0)
      : point.current,
    previous: includeRefunds
      ? Math.max(point.previous - (metric === "sales" ? 12 : 0), 0)
      : point.previous,
  }));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4 text-xs text-muted">
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-sm bg-mint" />
            3 Dec · {metric === "sales" ? "Sales" : "Orders"}
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-sm bg-brass/80" />
            2 Dec · {metric === "sales" ? "Sales" : "Orders"}
          </span>
          {includeRefunds ? (
            <span className="text-brass">Refunds included</span>
          ) : null}
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-muted">
          <span>Include refunds</span>
          <button
            type="button"
            role="switch"
            aria-checked={includeRefunds}
            onClick={() => setIncludeRefunds((v) => !v)}
            className={`relative h-5 w-9 rounded-full transition-colors ${
              includeRefunds ? "bg-mint" : "bg-border"
            }`}
          >
            <span
              className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-foreground transition-transform ${
                includeRefunds ? "translate-x-4" : ""
              }`}
            />
          </button>
        </label>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            key={metric}
            data={data}
            margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
            barGap={2}
            barCategoryGap="18%"
          >
            <CartesianGrid
              vertical={false}
              stroke="var(--border)"
              strokeDasharray="3 6"
            />
            <XAxis
              dataKey="hour"
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--muted)", fontSize: 11 }}
              dy={6}
            />
            <YAxis
              allowDecimals={metric === "sales"}
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--muted)", fontSize: 11 }}
              width={40}
            />
            <Tooltip
              cursor={{ fill: "color-mix(in srgb, var(--mint) 8%, transparent)" }}
              content={<ChartTooltip metric={metric} />}
            />
            <Bar
              dataKey="previous"
              fill="var(--brass)"
              fillOpacity={0.55}
              radius={[4, 4, 0, 0]}
              maxBarSize={18}
            />
            <Bar
              dataKey="current"
              fill="var(--mint)"
              radius={[4, 4, 0, 0]}
              maxBarSize={18}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
