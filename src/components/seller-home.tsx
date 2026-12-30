"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowRight, PackageX } from "lucide-react";
import { api, media } from "@/lib/api";
import { gbp } from "@/lib/format";
import { useSeller } from "@/components/seller-session";
import { HolidayCard } from "@/components/seller-holiday";
import { Card, ErrorNote, Loading, Page, PageHeader, Pill, Stat, Thumb } from "@/components/ui";

type Summary = {
  days: number;
  sales: number;
  orders: number;
  toDispatch: number;
  finalCheck?: number;
  lateToDispatch?: number;
  listings: { total: number; featured: number; outbid: number; oos: number; paused: number; blocked?: number };
  balance: number;
  pending: number;
  series: Array<{ date: string; sales: number; orders: number }>;
  lowStock?: Array<{ id: string; productName: string; variantName: string; sku: string; image: string; price: number; stock: number; threshold: number; state: "low" | "out" }>;
  lowStockCount?: number;
  outOfStockCount?: number;
  lowStockThreshold?: number;
};

const RANGES = [7, 30, 90] as const;

export function SellerHome() {
  const { seller, member, permissions } = useSeller();
  const [days, setDays] = useState<(typeof RANGES)[number]>(30);
  const [data, setData] = useState<Summary | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    api<Summary>(`/seller/summary?days=${days}`)
      .then((r) => {
        setError("");
        setData(r);
      })
      .catch((e) => setError(e.message));
  }, [days]);

  useEffect(load, [load]);

  // Team members never get the bank details (they come back blank), so only
  // the owner sees this prompt.
  const bankMissing = seller && permissions.bank && !member && !(seller.bank?.sortCode && seller.bank?.accountNumber);
  const firstName = member ? (member.name || "").split(/\s+/)[0] : seller?.firstName;

  return (
    <Page>
      <PageHeader
        title={`Hello${firstName ? `, ${firstName}` : ""}`}
        sub="Your sales, orders and listings on Refurb Market."
        actions={
          <div className="flex rounded-lg border border-border p-0.5" role="group" aria-label="Date range">
            {RANGES.map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={days === r}
                onClick={() => setDays(r)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  days === r ? "bg-mint-soft text-mint" : "text-muted hover:text-foreground"
                }`}
              >
                {r} days
              </button>
            ))}
          </div>
        }
      />

      {bankMissing ? (
        <Card className="flex flex-wrap items-center justify-between gap-3 border-brass/40 px-5 py-4">
          <p className="text-sm text-foreground">Add your bank details so we can pay you.</p>
          <Link href="/settings/general#payouts" className="inline-flex items-center gap-1 text-sm font-medium text-brass hover:underline">
            Add bank details <ArrowRight className="h-4 w-4" />
          </Link>
        </Card>
      ) : null}

      {error ? <ErrorNote message={error} onRetry={load} /> : null}
      {!data && !error ? <Loading /> : null}

      {data ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label={`Sales, last ${data.days} days`} value={gbp(data.sales)} hint={`${data.orders} paid order${data.orders === 1 ? "" : "s"}`} tone="mint" />
            <Stat
              label="Orders to dispatch"
              value={data.toDispatch}
              hint={
                <>
                  {data.lateToDispatch ? <span className="text-danger">{data.lateToDispatch} late · </span> : null}
                  {data.finalCheck ? `${data.finalCheck} in final check · ` : null}
                  <Link href="/orders?state=to%20dispatch" className="text-mint hover:underline">
                    View orders
                  </Link>
                </>
              }
              tone={data.lateToDispatch ? "danger" : data.toDispatch > 0 ? "brass" : undefined}
            />
            <Stat
              label="Live listings"
              value={`${data.listings.featured} of ${data.listings.total}`}
              hint={`${data.listings.outbid} outbid · ${data.listings.oos} out of stock · ${data.listings.paused} paused${
                data.listings.blocked ? ` · ${data.listings.blocked} deactivated` : ""
              }`}
            />
            <Stat label="Owed to you" value={gbp(data.balance)} hint={`${gbp(data.pending)} more once dispatched`} />
          </div>

          {data.lowStock && data.lowStock.length > 0 ? (
            <Card className="overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-3">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <PackageX className="h-4 w-4 text-brass" aria-hidden /> Running low
                </h2>
                <p className="text-xs text-muted">
                  {data.outOfStockCount ? `${data.outOfStockCount} out of stock · ` : ""}
                  {data.lowStockCount ? `${data.lowStockCount} low · ` : ""}
                  <Link href="/listings#defaults" className="text-mint hover:underline">
                    Alert at {data.lowStockThreshold ?? 2} or fewer
                  </Link>
                </p>
              </div>
              <ul>
                {data.lowStock.slice(0, 8).map((o) => (
                  <li key={o.id} className="flex items-center gap-3 border-b border-border px-5 py-2.5 last:border-0">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-md bg-ink-hover">
                      <Thumb src={media(o.image)} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-foreground">{o.productName}</p>
                      <p className="truncate text-xs text-muted">
                        {o.variantName}
                        {o.sku ? ` · SKU ${o.sku}` : ""}
                      </p>
                    </div>
                    <Pill tone={o.state === "out" ? "danger" : "brass"}>{o.state === "out" ? "Out of stock" : `${o.stock} left`}</Pill>
                  </li>
                ))}
              </ul>
              <div className="border-t border-border px-5 py-2.5">
                <Link href="/listings?filter=low" className="inline-flex items-center gap-1 text-sm font-medium text-mint hover:underline">
                  Restock listings <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </Card>
          ) : null}

          <Card className="p-5">
            <h2 className="text-sm font-semibold text-foreground">Sales</h2>
            <div className="mt-4 h-64">
              {data.series.every((s) => s.sales === 0) ? (
                <div className="flex h-full items-center justify-center text-sm text-muted">
                  No paid orders in this range yet.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.series} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
                    <CartesianGrid vertical={false} stroke="var(--border)" />
                    <XAxis
                      dataKey="date"
                      tickFormatter={(d: string) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                      tick={{ fill: "var(--muted)", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      minTickGap={16}
                    />
                    <YAxis
                      tickFormatter={(v: number) => `£${v}`}
                      tick={{ fill: "var(--muted)", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      width={56}
                    />
                    <Tooltip
                      cursor={{ fill: "var(--ink-hover)" }}
                      contentStyle={{ background: "var(--ink-raised)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }}
                      labelFormatter={(d) => new Date(String(d)).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}
                      formatter={(v) => [gbp(Number(v)), "Sales"]}
                    />
                    <Bar dataKey="sales" fill="var(--mint)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </Card>

          <HolidayCard />

          {data.listings.total === 0 ? (
            <Card className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
              <div>
                <p className="text-sm font-medium text-foreground">List your first product</p>
                <p className="text-sm text-muted">Find it in the catalogue, set your price and stock.</p>
              </div>
              <Link href="/products" className="inline-flex items-center gap-1 rounded-lg bg-mint px-3.5 py-2 text-sm font-medium text-on-accent">
                Browse products <ArrowRight className="h-4 w-4" />
              </Link>
            </Card>
          ) : null}
        </>
      ) : null}
    </Page>
  );
}
