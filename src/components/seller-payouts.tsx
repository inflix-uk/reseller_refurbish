"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { gbp, shortDate } from "@/lib/format";
import { Card, Empty, ErrorNote, Loading, Page, PageHeader, Pill, Stat } from "@/components/ui";

type PayoutData = {
  earned: number;
  pending: number;
  paidOut: number;
  balance: number;
  /** Refunds on returns/disputes that came off the balance. */
  refunds?: number;
  refundItems?: Array<{ caseId: string; reference: string; kind: string; orderId: string | null; orderNumber: string; amount: number; outcome: string; decidedBy: string; at: string | null }>;
  bankOnFile: boolean;
  fees: { commissionRate: number; fixedFee: number };
  payouts: Array<{ _id: string; amount: number; reference: string; note: string; paidAt: string }>;
  lines: Array<{
    orderId: string;
    orderNumber: string;
    createdAt: string;
    productName: string;
    variantName: string;
    qty: number;
    gross: number;
    fees: number;
    net: number;
    state: string;
  }>;
};

export function SellerPayouts() {
  const [data, setData] = useState<PayoutData | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    api<PayoutData>("/seller/payouts")
      .then((r) => {
        setError("");
        setData(r);
      })
      .catch((e) => setError(e.message));
  }, []);

  useEffect(load, [load]);

  return (
    <Page>
      <PageHeader
        title="Payouts"
        sub="You earn on an order once it's paid and you've dispatched it. Refurb Market pays what you're owed to your bank account."
      />

      {error ? <ErrorNote message={error} onRetry={load} /> : null}
      {!data && !error ? <Loading /> : null}

      {data ? (
        <>
          {!data.bankOnFile ? (
            <Card className="flex flex-wrap items-center justify-between gap-3 border-brass/40 px-5 py-4">
              <p className="text-sm text-foreground">We can&apos;t pay you until you add bank details.</p>
              <Link href="/settings/general#payouts" className="text-sm font-medium text-brass hover:underline">
                Add bank details
              </Link>
            </Card>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label="Owed to you" value={gbp(data.balance)} tone="mint" hint="Earned, not paid out yet" />
            <Stat label="After dispatch" value={gbp(data.pending)} hint="Paid orders you still need to send" />
            <Stat
              label="Earned in total"
              value={gbp(data.earned)}
              hint={data.refunds ? <span className="text-danger">−{gbp(data.refunds)} refunded to customers</span> : "After fees"}
            />
            <Stat label="Paid out" value={gbp(data.paidOut)} />
          </div>

          <p className="text-xs text-muted">
            Owed to you = earned {gbp(data.earned)}
            {data.refunds ? ` − refunds ${gbp(data.refunds)}` : ""} − paid out {gbp(data.paidOut)}. Standard fees: {Number((data.fees.commissionRate * 100).toFixed(1))}% of the price +{" "}
            {gbp(data.fees.fixedFee)} per item (some categories and AdBoost differ; each order shows its real fee). Items cancelled before dispatch earn nothing.
          </p>

          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
            <Card className="overflow-hidden">
              <h2 className="border-b border-border px-5 py-3 text-sm font-semibold text-foreground">Earnings by order</h2>
              {data.lines.length === 0 ? (
                <Empty title="No paid orders yet" />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-sm">
                    <thead>
                      <tr className="border-b border-border text-left text-xs text-muted">
                        <th className="px-5 py-3 font-medium">Order</th>
                        <th className="px-5 py-3 font-medium">Item</th>
                        <th className="px-5 py-3 text-right font-medium">Sale</th>
                        <th className="px-5 py-3 text-right font-medium">Fees</th>
                        <th className="px-5 py-3 text-right font-medium">You get</th>
                        <th className="px-5 py-3 font-medium" />
                      </tr>
                    </thead>
                    <tbody>
                      {data.lines.map((l, i) => (
                        <tr key={`${l.orderId}-${i}`} className="border-b border-border last:border-0">
                          <td className="px-5 py-3">
                            <Link href={`/orders/${l.orderId}`} className="text-mint hover:underline">
                              {l.orderNumber}
                            </Link>
                            <p className="text-xs text-muted">{shortDate(l.createdAt)}</p>
                          </td>
                          <td className="px-5 py-3">
                            <p className="max-w-[240px] truncate text-foreground">{l.productName}</p>
                            <p className="max-w-[240px] truncate text-xs text-muted">
                              {l.variantName ? `${l.variantName} · ` : ""}Qty {l.qty}
                            </p>
                          </td>
                          <td className="px-5 py-3 text-right text-foreground">{gbp(l.gross)}</td>
                          <td className="px-5 py-3 text-right text-muted">−{gbp(l.fees)}</td>
                          <td className="px-5 py-3 text-right font-medium text-foreground">{gbp(l.net)}</td>
                          <td className="px-5 py-3">
                            <Pill tone={l.state === "earned" ? "mint" : "brass"}>{l.state}</Pill>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>

            <div className="space-y-6">
            <Card className="h-fit overflow-hidden">
              <h2 className="border-b border-border px-5 py-3 text-sm font-semibold text-foreground">Payments to you</h2>
              {data.payouts.length === 0 ? (
                <Empty title="No payments yet" />
              ) : (
                <ul>
                  {data.payouts.map((p) => (
                    <li key={p._id} className="flex items-center justify-between gap-3 border-b border-border px-5 py-3 last:border-0">
                      <div>
                        <p className="text-sm text-foreground">{shortDate(p.paidAt)}</p>
                        <p className="text-xs text-muted">{p.reference || p.note || "Bank transfer"}</p>
                      </div>
                      <p className="font-medium text-foreground">{gbp(p.amount)}</p>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            {data.refundItems && data.refundItems.length > 0 ? (
              <Card className="h-fit overflow-hidden">
                <h2 className="border-b border-border px-5 py-3 text-sm font-semibold text-foreground">Refunds taken off</h2>
                <ul>
                  {data.refundItems.map((r) => (
                    <li key={r.caseId} className="flex items-center justify-between gap-3 border-b border-border px-5 py-3 last:border-0">
                      <div className="min-w-0">
                        <Link href={`/${r.kind === "dispute" ? "disputes" : "returns"}/${r.caseId}`} className="text-sm text-mint hover:underline">
                          {r.reference}
                        </Link>
                        <p className="text-xs text-muted">
                          Order {r.orderNumber} · {r.decidedBy === "admin" ? "decided by Refurb Market" : "you accepted"} · {shortDate(r.at)}
                        </p>
                      </div>
                      <p className="font-medium text-danger">−{gbp(r.amount)}</p>
                    </li>
                  ))}
                </ul>
              </Card>
            ) : null}
            </div>
          </div>
        </>
      ) : null}
    </Page>
  );
}
