"use client";

import { useCallback, useEffect, useState } from "react";
import { BadgeCheck, Check, Copy, FileSignature, Gift, Link2, Mail, Share2, UserPlus, type LucideIcon } from "lucide-react";
import { api } from "@/lib/api";
import { gbp, shortDate } from "@/lib/format";
import { Card, Empty, ErrorNote, Loading, Page, PageHeader, Pill } from "@/components/ui";

type Referral = {
  id: string;
  company: string;
  status: "pending" | "approved" | "suspended" | "rejected";
  joinedAt: string;
  approvedAt: string | null;
  progress: { dispatchedOrders: number; required: number; qualified: boolean };
  reward: number;
};

type Data = {
  code: string;
  link: string;
  reward: { amount: number; currency: string; ordersRequired: number; rule: string };
  items: Referral[];
  totals: { referred: number; approved: number; qualified: number; earned: number };
};

const STATUS: Record<Referral["status"], { label: string; tone: "mint" | "brass" | "danger" | "muted" }> = {
  pending: { label: "Waiting for approval", tone: "brass" },
  approved: { label: "Approved", tone: "mint" },
  suspended: { label: "Suspended", tone: "danger" },
  rejected: { label: "Not approved", tone: "muted" },
};

export function SellerRefer() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const load = useCallback(() => {
    api<Data>("/seller/referrals")
      .then((r) => {
        setError("");
        setData(r);
      })
      .catch((e) => setError(e.message));
  }, []);

  useEffect(load, [load]);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(t);
  }, [copied]);

  if (!data) {
    return (
      <Page>
        <PageHeader title="Refer a seller" />
        {error ? <ErrorNote message={error} onRetry={load} /> : <Loading label="Loading your referrals" />}
      </Page>
    );
  }

  const { reward, totals } = data;
  const mailto = `mailto:?subject=${encodeURIComponent("Sell on Refurb Market")}&body=${encodeURIComponent(
    `Hi,\n\nWe sell refurbished phones on Refurb Market and thought it could work for you too. You can apply here: ${data.link}\n\nOr enter code ${data.code} on the application form.\n`,
  )}`;

  const stages: Array<{ icon: LucideIcon; label: string; body: string; count: number }> = [
    { icon: FileSignature, label: "Applied", body: "Registered with your link or code", count: totals.referred },
    { icon: BadgeCheck, label: "Approved", body: "Approved to sell", count: totals.approved },
    { icon: Gift, label: "Qualified", body: `First ${reward.ordersRequired} orders dispatched`, count: totals.qualified },
  ];

  return (
    <Page>
      <PageHeader title="Refer a seller" sub={`Share your link with another business. ${reward.rule}`} />

      {error ? <ErrorNote message={error} onRetry={load} /> : null}

      <section className="relative overflow-hidden rounded-2xl border border-mint/25 bg-gradient-to-br from-mint/15 via-ink-raised to-ink-raised p-6">
        <div className="pointer-events-none absolute -top-20 right-1/3 h-52 w-52 rounded-full bg-mint/10 blur-3xl" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm text-muted">Credit earned</p>
            <p className="mt-1 text-5xl font-semibold tracking-tight text-foreground tabular-nums">{gbp(totals.earned)}</p>
            <p className="mt-1 text-sm text-muted">Worked out from the rule. Credits are added by the Refurb Market team, not paid automatically.</p>
          </div>
          <dl className="grid grid-cols-3 gap-6 lg:gap-10">
            <div>
              <dt className="text-xs text-muted">Referred</dt>
              <dd className="mt-1 text-2xl font-semibold text-foreground tabular-nums">{totals.referred}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Qualified</dt>
              <dd className="mt-1 text-2xl font-semibold text-foreground tabular-nums">{totals.qualified}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Per referral</dt>
              <dd className="mt-1 text-2xl font-semibold text-mint tabular-nums">{gbp(reward.amount)}</dd>
              <dd className="text-[11px] text-muted">after {reward.ordersRequired} dispatched orders</dd>
            </div>
          </dl>
        </div>
      </section>

      <Card className="p-5">
        <div className="flex items-center gap-2">
          <Share2 className="h-4 w-4 text-mint" />
          <h2 className="text-sm font-semibold text-foreground">Your referral link</h2>
        </div>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-border bg-ink px-3 py-2.5 text-sm text-foreground">
            <Link2 className="h-4 w-4 shrink-0 text-muted" />
            <span className="truncate select-all">{data.link}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(data.link);
              setCopied(true);
            }}
            className={`inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors ${
              copied ? "bg-mint-soft text-mint" : "bg-mint text-on-accent hover:opacity-90"
            }`}
            aria-live="polite"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? "Copied" : "Copy link"}
          </button>
          <a
            href={mailto}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-border px-3.5 py-2 text-sm font-medium text-foreground hover:bg-ink-hover"
          >
            <Mail className="h-4 w-4" /> Email it
          </a>
        </div>
        <p className="mt-3 text-sm text-muted">
          Code{" "}
          <code className="rounded-md border border-dashed border-mint/50 bg-mint-soft/40 px-1.5 py-0.5 font-mono font-bold tracking-wider text-foreground">
            {data.code}
          </code>{" "}
          works in the referral code field of the application form too.
        </p>
      </Card>

      <Card>
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-foreground">Your referrals</h2>
            <p className="text-xs text-muted">Businesses that registered with your link or code</p>
          </div>
          <span className="rounded-full bg-ink-hover px-2 py-0.5 text-xs text-muted tabular-nums">{totals.referred}</span>
        </div>
        <ol className="grid grid-cols-1 gap-px bg-border sm:grid-cols-3">
          {stages.map((s, i) => (
            <li key={s.label} className="flex items-center gap-3 bg-ink-raised px-5 py-4">
              <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-dashed border-border text-muted">
                <s.icon className="h-4 w-4" />
                <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-ink-hover text-[9px] font-semibold text-muted">
                  {i + 1}
                </span>
              </span>
              <div>
                <p className="text-sm font-medium text-foreground">
                  {s.label} <span className="text-muted tabular-nums">· {s.count}</span>
                </p>
                <p className="text-xs text-muted">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>

        {data.items.length === 0 ? (
          <div className="border-t border-border pt-6">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-mint-soft text-mint">
              <UserPlus className="h-5 w-5" />
            </span>
            <Empty title="No referrals yet">Businesses that apply with your link appear here with their progress.</Empty>
          </div>
        ) : (
          <div className="overflow-x-auto border-t border-border">
            <table className="w-full min-w-[720px] text-sm">
              <thead className="bg-ink/40 text-left text-xs text-muted">
                <tr>
                  <th className="px-5 py-2.5 font-medium">Company</th>
                  <th className="px-3 py-2.5 font-medium">Status</th>
                  <th className="px-3 py-2.5 font-medium">Joined</th>
                  <th className="px-3 py-2.5 font-medium">Dispatched orders</th>
                  <th className="px-5 py-2.5 text-right font-medium">Credit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.items.map((r) => {
                  const st = STATUS[r.status] || STATUS.pending;
                  const p = r.progress;
                  return (
                    <tr key={r.id} className="hover:bg-ink-hover/40">
                      <td className="px-5 py-3 font-medium text-foreground">{r.company}</td>
                      <td className="px-3 py-3">
                        <Pill tone={st.tone}>{st.label}</Pill>
                      </td>
                      <td className="px-3 py-3 text-muted">{shortDate(r.joinedAt)}</td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-3">
                          <span className="h-1.5 w-32 overflow-hidden rounded-full bg-ink-hover">
                            <span
                              className={`block h-full rounded-full ${p.qualified ? "bg-mint" : "bg-brass"}`}
                              style={{ width: `${(p.dispatchedOrders / Math.max(1, p.required)) * 100}%` }}
                            />
                          </span>
                          <span className="text-xs text-muted tabular-nums">
                            {p.dispatchedOrders} / {p.required}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-right tabular-nums">
                        {p.qualified ? <span className="font-semibold text-mint">{gbp(r.reward)}</span> : <span className="text-muted">—</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <p className="text-xs text-muted">
        Only new businesses that register with your link or code and are approved count. The rule may change for future referrals; see the
        Referrals section of the seller terms.
      </p>
    </Page>
  );
}
