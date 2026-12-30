"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { MessageSquareReply, Star } from "lucide-react";
import { api } from "@/lib/api";
import { dateTime, shortDate } from "@/lib/format";
import { Button, Empty, ErrorNote, Loading } from "@/components/ui";

type Review = {
  id: string;
  rating: number;
  comment: string;
  author: string;
  productName: string;
  variantName: string;
  createdAt: string;
  reply: { body: string; at: string } | null;
  orderId: string;
  orderNumber: string;
  status: "published" | "hidden";
  moderation: { note?: string; by?: string; at?: string } | null;
};

type ReviewsResponse = {
  items: Review[];
  total: number;
  page: number;
  pages: number;
  breakdown: Record<"1" | "2" | "3" | "4" | "5", number>;
  rating: { average: number | null; count: number };
};

const MAX_REPLY = 1000;

function Stars({ value, size = "h-3.5 w-3.5" }: { value: number; size?: string }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={`${size} ${i <= Math.round(value) ? "fill-brass text-brass" : "text-muted/40"}`} aria-hidden />
      ))}
    </span>
  );
}

/** Customer reviews of the seller, with one public reply per review. */
export function SellerReviews() {
  // Any team member can answer reviews (same rule as the API).
  const canReply = true;
  const [rating, setRating] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ReviewsResponse | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    const qs = new URLSearchParams({ page: String(page), limit: "10" });
    if (rating) qs.set("rating", String(rating));
    api<ReviewsResponse>(`/seller/reviews?${qs}`)
      .then((r) => {
        setError("");
        setData(r);
      })
      .catch((e) => setError(e.message));
  }, [page, rating]);

  useEffect(load, [load]);

  const onSaved = (review: Review) =>
    setData((d) => (d ? { ...d, items: d.items.map((x) => (x.id === review.id ? { ...x, ...review } : x)) } : d));

  const total = data ? Object.values(data.breakdown).reduce((a, b) => a + b, 0) : 0;

  return (
    <section id="reviews" className="scroll-mt-6 overflow-hidden rounded-2xl border border-border bg-ink-raised">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border p-6">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-foreground">
            <Star className="h-4 w-4 text-brass" aria-hidden /> Customer reviews
          </h2>
          <p className="mt-1 text-sm text-muted">What customers said about buying from you. Your reply shows under the review on your shop page.</p>
        </div>
        {data && data.rating.count > 0 ? (
          <div className="flex items-center gap-3">
            <p className="text-4xl font-semibold tracking-tight text-foreground tabular-nums">{(data.rating.average ?? 0).toFixed(1)}</p>
            <div>
              <Stars value={data.rating.average ?? 0} size="h-4 w-4" />
              <p className="mt-0.5 text-xs text-muted">
                {data.rating.count} review{data.rating.count === 1 ? "" : "s"}
              </p>
            </div>
          </div>
        ) : null}
      </div>

      {error ? (
        <div className="p-6">
          <ErrorNote message={error} onRetry={load} />
        </div>
      ) : null}
      {!data && !error ? <Loading /> : null}

      {data && total === 0 ? (
        <Empty title="No reviews yet">Customers can review you after their order arrives.</Empty>
      ) : null}

      {data && total > 0 ? (
        <div className="grid gap-0 lg:grid-cols-[220px_minmax(0,1fr)]">
          <div className="space-y-1 border-b border-border p-5 lg:border-r lg:border-b-0" role="group" aria-label="Filter by rating">
            <button
              type="button"
              aria-pressed={rating === null}
              onClick={() => {
                setRating(null);
                setPage(1);
              }}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-sm ${rating === null ? "bg-mint-soft text-mint" : "text-muted hover:bg-ink-hover"}`}
            >
              All ratings <span className="tabular-nums">{total}</span>
            </button>
            {[5, 4, 3, 2, 1].map((r) => {
              const n = data.breakdown[String(r) as keyof ReviewsResponse["breakdown"]] || 0;
              return (
                <button
                  key={r}
                  type="button"
                  aria-pressed={rating === r}
                  disabled={n === 0}
                  onClick={() => {
                    setRating(r);
                    setPage(1);
                  }}
                  className={`flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-sm disabled:opacity-40 ${rating === r ? "bg-mint-soft text-mint" : "text-muted hover:bg-ink-hover"}`}
                >
                  <span className="w-3 text-right tabular-nums">{r}</span>
                  <Star className="h-3 w-3 fill-brass text-brass" aria-hidden />
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-hover">
                    <span className="block h-full rounded-full bg-brass" style={{ width: `${total ? (n / total) * 100 : 0}%` }} />
                  </span>
                  <span className="w-6 text-right tabular-nums">{n}</span>
                </button>
              );
            })}
          </div>

          <div>
            {data.items.length === 0 ? <Empty title="No reviews with this rating" /> : null}
            <ul className="divide-y divide-border">
              {data.items.map((r) => (
                <ReviewItem key={r.id} review={r} canReply={canReply} onSaved={onSaved} />
              ))}
            </ul>
            {data.pages > 1 ? (
              <div className="flex items-center justify-between border-t border-border px-5 py-3 text-sm">
                <Button type="button" variant="ghost" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                  Newer
                </Button>
                <span className="text-xs text-muted">
                  Page {data.page} of {data.pages}
                </span>
                <Button type="button" variant="ghost" disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)}>
                  Older
                </Button>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </section>
  );
}

function ReviewItem({ review: r, canReply, onSaved }: { review: Review; canReply: boolean; onSaved: (r: Review) => void }) {
  const [editing, setEditing] = useState(false);
  const [body, setBody] = useState(r.reply?.body || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save(e: FormEvent) {
    e.preventDefault();
    const text = body.trim();
    if (!text) return setError("Write a reply first.");
    setBusy(true);
    setError("");
    try {
      const res = await api<{ review: Review }>(`/seller/reviews/${encodeURIComponent(r.id)}/reply`, { method: "POST", body: { body: text } });
      onSaved(res.review);
      setEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save your reply.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="px-5 py-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Stars value={r.rating} />
        <span className="text-sm font-medium text-foreground">{r.author || "Customer"}</span>
        <span className="text-xs text-muted">{shortDate(r.createdAt)}</span>
        {r.orderNumber ? <span className="font-mono text-xs text-muted">#{r.orderNumber}</span> : null}
        {r.status === "hidden" ? (
          <span className="rounded-full bg-ink-hover px-2 py-0.5 text-[11px] font-medium text-muted" title={r.moderation?.note || undefined}>
            Hidden by Refurb Market
          </span>
        ) : null}
      </div>
      <p className="mt-1 truncate text-xs text-muted">
        {r.productName}
        {r.variantName ? ` · ${r.variantName}` : ""}
      </p>
      {r.comment ? <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-foreground">{r.comment}</p> : null}

      {r.reply && !editing ? (
        <div className="mt-3 rounded-xl bg-ink p-3.5">
          <p className="flex items-center gap-1.5 text-xs text-muted">
            <MessageSquareReply className="h-3.5 w-3.5" /> Your reply · {dateTime(r.reply.at)}
          </p>
          <p className="mt-1 text-sm whitespace-pre-line text-foreground">{r.reply.body}</p>
          {canReply ? (
            <button type="button" onClick={() => setEditing(true)} className="mt-2 text-xs font-medium text-mint hover:underline">
              Edit reply
            </button>
          ) : null}
        </div>
      ) : null}

      {!r.reply && !editing && canReply ? (
        <button type="button" onClick={() => setEditing(true)} className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-mint hover:underline">
          <MessageSquareReply className="h-4 w-4" /> Reply publicly
        </button>
      ) : null}

      {editing ? (
        <form onSubmit={save} className="mt-3 space-y-2">
          <label htmlFor={`reply-${r.id}`} className="block text-xs text-muted">
            Public reply (shown on your shop page)
          </label>
          <textarea
            id={`reply-${r.id}`}
            value={body}
            maxLength={MAX_REPLY}
            rows={3}
            onChange={(e) => setBody(e.target.value)}
            className="w-full rounded-lg border border-border bg-ink px-3 py-2 text-sm text-foreground outline-none focus:border-mint"
            placeholder="Thank the customer, or explain what you've done to put things right."
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" busy={busy}>
              {r.reply ? "Save reply" : "Post reply"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setEditing(false);
                setBody(r.reply?.body || "");
                setError("");
              }}
            >
              Cancel
            </Button>
            <span className="ml-auto text-xs text-muted tabular-nums">
              {body.length}/{MAX_REPLY}
            </span>
          </div>
          {error ? <p className="text-sm text-danger">{error}</p> : null}
        </form>
      ) : null}
    </li>
  );
}
