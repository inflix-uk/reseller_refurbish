"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Info, Rocket, Search } from "lucide-react";
import { useSeller } from "@/components/seller-session";
import { api, media } from "@/lib/api";
import { gbp, shortDate } from "@/lib/format";
import { Button, Card, Empty, ErrorNote, Loading, Pill, Thumb, inputCls } from "@/components/ui";
import {
  ActionButton,
  BoostSlider,
  DEFAULT_LIMITS,
  MiniStat,
  StandingPill,
  Toast,
  boostFee,
  keepWithBoost,
  listingTitle,
  useToast,
  type Boost,
  type BoostListing,
  type Fees,
  type Limits,
  type ListingsResponse,
  type OverviewResponse,
} from "@/components/seller-adboost-shared";

type Detail = {
  boost: Boost;
  sales: { orderId: string; orderNumber: string; createdAt: string; qty: number; gross: number; ratePct: number; boostFee: number }[];
};

const FILTERS = [
  ["all", "All"],
  ["boosted", "Boosted"],
  ["chance", "Can win with boost"],
  ["featured", "Featured"],
] as const;
type Filter = (typeof FILTERS)[number][0];

/** Boost one listing: pick it, see where it stands, set the rate, see what the boost earned. */
export function SellerBoost() {
  const { role } = useSeller();
  const [data, setData] = useState<ListingsResponse | null>(null);
  const [boosts, setBoosts] = useState<Boost[]>([]);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [selected, setSelected] = useState<string | null>(null);
  const [toast, setToast] = useToast();

  const load = useCallback(() => {
    Promise.all([api<ListingsResponse>("/seller/adboost/listings"), api<OverviewResponse>("/seller/adboost?days=90")])
      .then(([l, o]) => {
        setError("");
        setData(l);
        setBoosts(o.boosts);
        setSelected((cur) => {
          if (cur && l.items.some((i) => i.offerId === cur)) return cur;
          const fromUrl = new URLSearchParams(window.location.search).get("offer");
          if (fromUrl && l.items.some((i) => i.offerId === fromUrl)) return fromUrl;
          return l.items[0]?.offerId ?? null;
        });
      })
      .catch((e) => setError(e.message));
  }, []);

  useEffect(load, [load]);

  const items = useMemo(() => data?.items ?? [], [data]);
  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return items.filter((l) => {
      if (needle && !`${l.productName} ${l.variantName} ${l.sku}`.toLowerCase().includes(needle)) return false;
      if (filter === "boosted") return Boolean(l.boost);
      if (filter === "chance") return !l.boost && (l.state === "tied" || l.state === "outbid") && l.suggestedRatePct !== null;
      if (filter === "featured") return l.state === "featured" || l.state === "only";
      return true;
    });
  }, [items, q, filter]);

  const current = items.find((l) => l.offerId === selected) || null;

  return (
    <div className="animate-fade-up w-full space-y-6 px-6 py-8 lg:px-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link href="/adboost" className="inline-flex items-center gap-1.5 text-sm font-medium text-mint hover:underline">
            <ArrowLeft className="h-4 w-4" /> AdBoost overview
          </Link>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-foreground">Boost a listing</h1>
          <p className="mt-1 text-sm text-muted">
            Pick a listing and set a boost of {(data?.limits || DEFAULT_LIMITS).minPct}–{(data?.limits || DEFAULT_LIMITS).maxPct}%. You pay it only when
            that listing sells.
          </p>
        </div>
      </header>

      {role === "staff" ? (
        <p className="flex items-start gap-2 rounded-xl border border-border bg-ink-raised px-4 py-3 text-sm text-muted">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-mint" />
          Your role (Staff) can see boosts but not start, change or stop them. Ask the account owner or a manager.
        </p>
      ) : null}
      {error ? <ErrorNote message={error} onRetry={load} /> : null}
      {!data && !error ? <Loading label="Loading listings" /> : null}

      {data && items.length === 0 ? (
        <Card>
          <Empty title="No listings yet">
            Add a listing from{" "}
            <Link href="/products" className="font-medium text-mint hover:underline">
              Products
            </Link>{" "}
            first, then boost it here.
          </Empty>
        </Card>
      ) : null}

      {data && items.length > 0 ? (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_420px]">
          {/* Listings */}
          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-3">
              <div className="flex flex-wrap gap-1 rounded-lg border border-border p-0.5" role="tablist">
                {FILTERS.map(([f, label]) => (
                  <button
                    key={f}
                    type="button"
                    role="tab"
                    aria-selected={filter === f}
                    onClick={() => setFilter(f)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                      filter === f ? "bg-brass-soft text-brass" : "text-muted hover:text-foreground"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="relative ml-auto w-full max-w-xs">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
                <input aria-label="Search listings" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Product or SKU" className={`${inputCls} pl-9`} />
              </div>
            </div>
            {shown.length === 0 ? (
              <Empty title="No listings match">Try another search or filter.</Empty>
            ) : (
              <ul className="divide-y divide-border">
                {shown.map((l) => (
                  <li key={l.offerId}>
                    <button
                      type="button"
                      onClick={() => setSelected(l.offerId)}
                      aria-current={selected === l.offerId}
                      className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors ${
                        selected === l.offerId ? "bg-brass-soft/40" : "hover:bg-ink-hover/50"
                      }`}
                    >
                      <span className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-ink">
                        <Thumb src={media(l.image)} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-foreground">{listingTitle(l)}</span>
                        <span className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted">
                          {gbp(l.price)} · {l.stock} in stock <StandingPill l={l} />
                        </span>
                      </span>
                      {l.boost ? <Pill tone="brass">Boost {l.boost.ratePct}%</Pill> : null}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {/* Selected listing */}
          {current ? (
            <BoostPanel
              key={`${current.offerId}-${current.boost?.ratePct ?? 0}`}
              l={current}
              limits={data.limits}
              fees={data.fees}
              history={boosts.filter((b) => b.offerId === current.offerId)}
              onDone={(msg, tone) => {
                setToast({ text: msg, tone });
                if (tone !== "error") load();
              }}
            />
          ) : (
            <Card className="p-6 text-sm text-muted">Choose a listing.</Card>
          )}
        </div>
      ) : null}

      <Toast toast={toast} />
    </div>
  );
}

function BoostPanel({
  l,
  limits,
  fees,
  history,
  onDone,
}: {
  l: BoostListing;
  limits: Limits;
  fees: Fees;
  history: Boost[];
  onDone: (msg: string, tone?: "ok" | "error") => void;
}) {
  const [pct, setPct] = useState(l.boost?.ratePct ?? l.suggestedRatePct ?? limits.minPct);
  const [busy, setBusy] = useState<"save" | "stop" | "match" | null>(null);
  const [detail, setDetail] = useState<Detail | null>(null);

  const boostId = l.boost?.id;
  useEffect(() => {
    if (!boostId) return;
    let live = true;
    api<Detail>(`/seller/adboost/boosts/${boostId}`)
      .then((d) => live && setDetail(d))
      .catch(() => live && setDetail(null));
    return () => {
      live = false;
    };
  }, [boostId]);

  async function act(kind: "save" | "stop" | "match", fn: () => Promise<string>) {
    setBusy(kind);
    try {
      onDone(await fn());
    } catch (e) {
      onDone(e instanceof Error ? e.message : "Could not save.", "error");
    } finally {
      setBusy(null);
    }
  }

  const save = () =>
    act("save", async () => {
      if (l.boost) await api(`/seller/adboost/boosts/${l.boost.id}`, { method: "PATCH", body: { ratePct: pct } });
      else await api("/seller/adboost/boosts", { method: "POST", body: { offerId: l.offerId, ratePct: pct } });
      return l.boost ? `Boost changed to ${pct}%` : `Boost ${pct}% on`;
    });
  const stop = () =>
    act("stop", async () => {
      if (l.boost) await api(`/seller/adboost/boosts/${l.boost.id}/stop`, { method: "POST" });
      return "Boost off";
    });
  const match = () =>
    act("match", async () => {
      await api(`/seller/offers/${l.offerId}`, { method: "PATCH", body: { price: l.lowestOtherPrice } });
      return `Price set to ${gbp(l.lowestOtherPrice)}`;
    });

  const keepNow = keepWithBoost(l.price, 0, fees);
  const keepBoosted = keepWithBoost(l.price, pct, fees);
  const past = history.filter((b) => !b.active);
  const lifetime = history.reduce(
    (t, b) => ({ units: t.units + b.stats.units, sales: t.sales + b.stats.sales, fees: t.fees + b.stats.boostFees }),
    { units: 0, sales: 0, fees: 0 },
  );

  return (
    <Card className="h-fit space-y-5 p-5 xl:sticky xl:top-6">
      <div className="flex items-start gap-3">
        <span className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-ink">
          <Thumb src={media(l.image)} />
        </span>
        <div className="min-w-0">
          <p className="font-semibold text-foreground">{l.productName}</p>
          <p className="text-sm text-muted">{l.variantName}</p>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
            {gbp(l.price)} · {l.stock} in stock <StandingPill l={l} />
          </p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 rounded-lg bg-ink px-3 py-2.5">
        <MiniStat label="Other sellers" value={l.competitors} />
        <MiniStat label="Lowest other" value={gbp(l.lowestOtherPrice)} />
        <MiniStat label="Suggested" value={l.suggestedRatePct === null ? "—" : `${l.suggestedRatePct}%`} tone="brass" />
      </div>
      {l.note ? <p className="text-sm text-muted">{l.note}</p> : null}

      {l.state === "outbid" && l.lowestOtherPrice !== null ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-mint/30 bg-mint-soft/40 px-3 py-2.5 text-sm">
          <span className="text-foreground">
            Match {gbp(l.lowestOtherPrice)} (−{gbp(l.matchCut)}) so a boost can put you first.
          </span>
          <ActionButton tone="mint" onClick={match} busy={busy === "match"}>
            Match price
          </ActionButton>
        </div>
      ) : null}

      {l.active ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-medium text-foreground">{l.boost ? "Boost rate" : "Set a boost"}</p>
            <BoostSlider value={pct} onChange={setPct} limits={limits} label={`Boost for ${listingTitle(l)}`} className="w-44" />
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg bg-ink px-2 py-2.5">
              <p className="text-[11px] text-muted">Boost fee a sale</p>
              <p className="text-sm font-semibold tabular-nums text-brass">{gbp(boostFee(l.price, pct))}</p>
            </div>
            <div className="rounded-lg bg-ink px-2 py-2.5">
              <p className="text-[11px] text-muted">You keep now</p>
              <p className="text-sm font-semibold tabular-nums text-foreground">{gbp(keepNow)}</p>
            </div>
            <div className="rounded-lg bg-brass-soft px-2 py-2.5">
              <p className="text-[11px] text-brass">With boost</p>
              <p className="text-sm font-semibold tabular-nums text-brass">{gbp(keepBoosted)}</p>
            </div>
          </div>
          <p className="text-[11px] text-muted">
            After {(fees.commissionRate * 100).toFixed(0)}% commission and {gbp(fees.fixedFee)} per item. The boost applies to orders placed while it is on.
          </p>
          <div className="flex flex-wrap gap-2">
            <ActionButton onClick={save} busy={busy === "save"} disabled={Boolean(l.boost) && pct === l.boost?.ratePct} className="px-3.5 py-2">
              <Rocket className="h-4 w-4" />
              {l.boost ? (pct === l.boost.ratePct ? `Boosted at ${pct}%` : `Change to ${pct}%`) : `Boost ${pct}%`}
            </ActionButton>
            {l.boost ? (
              <Button type="button" variant="ghost" onClick={stop} busy={busy === "stop"}>
                Turn off
              </Button>
            ) : null}
          </div>
        </div>
      ) : (
        <p className="rounded-lg bg-ink px-3 py-2.5 text-sm text-muted">
          This listing is paused. Turn it on in{" "}
          <Link href="/listings" className="font-medium text-mint hover:underline">
            Listings
          </Link>{" "}
          to boost it.
        </p>
      )}

      {/* Results */}
      {history.length > 0 ? (
        <div className="space-y-3 border-t border-border pt-4">
          <p className="text-sm font-medium text-foreground">Results</p>
          <div className="grid grid-cols-3 gap-3">
            <MiniStat label="Units with boost" value={lifetime.units} />
            <MiniStat label="Sales" value={gbp(lifetime.sales)} />
            <MiniStat label="Boost fees" value={gbp(lifetime.fees)} tone="brass" />
          </div>
          {l.boost && detail ? (
            detail.sales.length ? (
              <ul className="divide-y divide-border rounded-lg border border-border text-xs">
                {detail.sales.slice(0, 8).map((s) => (
                  <li key={`${s.orderId}-${s.createdAt}`} className="flex items-center gap-3 px-3 py-2">
                    <Link href={`/orders/${s.orderId}`} className="font-medium text-foreground hover:text-mint">
                      #{s.orderNumber}
                    </Link>
                    <span className="text-muted">{shortDate(s.createdAt)}</span>
                    <span className="ml-auto tabular-nums text-muted">
                      {s.qty} × · {gbp(s.gross)}
                    </span>
                    <span className="w-16 text-right tabular-nums text-brass">{gbp(s.boostFee)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-muted">No sales since this boost started on {shortDate(l.boost.startedAt)}.</p>
            )
          ) : null}
          {past.length ? (
            <ul className="space-y-1 text-xs text-muted">
              {past.map((b) => (
                <li key={b.id}>
                  Earlier boost {b.ratePct}% · {shortDate(b.startedAt)} – {shortDate(b.endedAt)} · {b.stats.units} units · {gbp(b.stats.boostFees)} fees
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </Card>
  );
}
