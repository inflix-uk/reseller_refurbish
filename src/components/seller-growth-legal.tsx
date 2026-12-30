"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CircleCheck,
  FileText,
  Printer,
  RotateCcw,
  ShieldCheck,
  TriangleAlert,
  Truck,
  type LucideIcon,
} from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { dateTime, shortDate } from "@/lib/format";
import { Button, ErrorNote, Loading, Page, PageHeader } from "@/components/ui";
import { useSeller } from "@/components/seller-session";

/** Only an owner accepts the seller terms for the business (the API checks the same). */
function AcceptButton({ busy, onAccept, className }: { busy: boolean; onAccept: () => void; className?: string }) {
  const { role } = useSeller();
  if (role !== "owner") return <p className={`text-sm text-muted ${className || ""}`}>Ask the account owner to accept the updated terms.</p>;
  return (
    <Button busy={busy} onClick={onAccept} className={className}>
      Accept updated terms
    </Button>
  );
}

type Terms = {
  version: string;
  updated: string;
  title: string;
  draft: boolean;
  draftNote: string;
  summary: string;
  sections: Array<{ id: string; heading: string; body: string[] }>;
};

type LegalData = {
  terms: Terms;
  currentVersion: string;
  accepted: { version: string; acceptedAt: string | null } | null;
  upToDate: boolean;
  policies: Array<{ slug: string; title: string; summary: string }>;
};

const POLICY_ICON: Record<string, LucideIcon> = { shipping: Truck, returns: RotateCcw, warranty: ShieldCheck };

/** Loads /seller/legal and handles "Accept updated terms". */
function useLegal() {
  const [data, setData] = useState<LegalData | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api<LegalData>("/seller/legal")
      .then((r) => {
        setError("");
        setData(r);
      })
      .catch((e) => setError(e.message));
  }, []);

  useEffect(load, [load]);

  const accept = useCallback(async () => {
    if (!data) return;
    setBusy(true);
    setError("");
    try {
      const r = await api<Pick<LegalData, "currentVersion" | "accepted" | "upToDate">>("/seller/legal/accept", {
        method: "POST",
        body: { version: data.currentVersion },
      });
      setData({ ...data, ...r });
    } catch (e) {
      // 409: the terms changed while the page was open. Show the new text.
      if (e instanceof ApiError && e.status === 409) load();
      setError(e instanceof Error ? e.message : "Could not accept the terms.");
    } finally {
      setBusy(false);
    }
  }, [data, load]);

  return { data, error, busy, load, accept };
}

function AcceptanceCard({ data, busy, onAccept }: { data: LegalData; busy: boolean; onAccept: () => void }) {
  if (data.upToDate && data.accepted) {
    return (
      <section className="flex items-start gap-3 rounded-2xl border border-mint/30 bg-mint-soft/40 p-5">
        <CircleCheck className="mt-0.5 h-5 w-5 shrink-0 text-mint" />
        <div>
          <p className="text-sm font-semibold text-foreground">You have accepted the current seller terms</p>
          <p className="mt-0.5 text-sm text-muted">
            Version {data.accepted.version} · accepted {dateTime(data.accepted.acceptedAt)}
          </p>
        </div>
      </section>
    );
  }
  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-brass/40 bg-brass-soft p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-brass" />
        <div>
          <p className="text-sm font-semibold text-foreground">Updated terms need your acceptance</p>
          <p className="mt-0.5 text-sm text-muted">
            Current version {data.currentVersion}.{" "}
            {data.accepted
              ? `You accepted version ${data.accepted.version} on ${shortDate(data.accepted.acceptedAt)}.`
              : "You have not accepted any version yet."}{" "}
            <Link href="/legal/seller-terms" className="font-medium text-mint hover:underline">
              Read the terms
            </Link>
          </p>
        </div>
      </div>
      <AcceptButton busy={busy} onAccept={onAccept} className="shrink-0" />
    </section>
  );
}

function DraftNote({ terms }: { terms: Terms }) {
  if (!terms.draft) return null;
  return (
    <p className="flex items-start gap-2 rounded-xl border border-brass/40 bg-brass-soft px-4 py-3 text-sm text-brass">
      <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{terms.draftNote}</span>
    </p>
  );
}

export function SellerLegalHub() {
  const { data, error, busy, load, accept } = useLegal();

  return (
    <Page>
      <PageHeader title="Legal" sub="Your seller agreement and the policies that apply to selling on Refurb Market." />
      {error ? <ErrorNote message={error} onRetry={load} /> : null}
      {!data ? (
        error ? null : <Loading label="Loading terms" />
      ) : (
        <>
          <AcceptanceCard data={data} busy={busy} onAccept={accept} />
          <DraftNote terms={data.terms} />

          <div className="grid gap-4 md:grid-cols-2">
            <PolicyCard
              href="/legal/seller-terms"
              icon={FileText}
              index={1}
              title={data.terms.title}
              summary={data.terms.summary}
              meta={`Version ${data.terms.version} · updated ${shortDate(data.terms.updated)} · ${data.terms.sections.length} sections`}
            />
            {data.policies.map((p, i) => (
              <PolicyCard key={p.slug} href={`/legal/${p.slug}`} icon={POLICY_ICON[p.slug] || FileText} index={i + 2} title={p.title} summary={p.summary} />
            ))}
          </div>
        </>
      )}
    </Page>
  );
}

function PolicyCard({
  href,
  icon: Icon,
  index,
  title,
  summary,
  meta,
}: {
  href: string;
  icon: LucideIcon;
  index: number;
  title: string;
  summary: string;
  meta?: string;
}) {
  return (
    <Link
      href={href}
      className="group relative flex gap-4 overflow-hidden rounded-2xl border border-border bg-ink-raised p-5 transition-colors hover:border-mint/40 hover:bg-ink-hover/40"
    >
      <span className="pointer-events-none absolute -right-2 -bottom-6 text-[96px] leading-none font-bold text-foreground/[0.03] tabular-nums select-none">
        0{index}
      </span>
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-mint-soft text-mint">
        <Icon className="h-5 w-5" />
      </span>
      <div className="relative min-w-0 flex-1">
        <h2 className="flex items-center gap-2 text-base font-semibold text-mint">
          {title}
          <ArrowRight className="h-4 w-4 -translate-x-1 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" />
        </h2>
        <p className="mt-1 text-sm text-muted">{summary}</p>
        {meta ? <p className="mt-3 text-xs text-muted">{meta}</p> : null}
      </div>
    </Link>
  );
}

export function SellerTermsView() {
  const { data, error, busy, load, accept } = useLegal();
  const [active, setActive] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (!data) return;
    const els = data.terms.sections.map((s) => document.getElementById(s.id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (hit) setActive(hit.target.id);
      },
      { rootMargin: "0px 0px -65% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [data]);

  if (!data) {
    return (
      <Page>
        <Link href="/legal" className="inline-flex items-center gap-1.5 text-sm font-medium text-mint hover:underline">
          <ArrowLeft className="h-4 w-4" /> Legal
        </Link>
        {error ? <ErrorNote message={error} onRetry={load} /> : <Loading label="Loading terms" />}
      </Page>
    );
  }

  const t = data.terms;
  const current = active ?? t.sections[0]?.id;

  return (
    <Page>
      <div>
        <Link href="/legal" className="inline-flex items-center gap-1.5 text-sm font-medium text-mint hover:underline">
          <ArrowLeft className="h-4 w-4" /> Legal
        </Link>
        <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-mint-soft text-mint">
              <FileText className="h-6 w-6" />
            </span>
            <div>
              <h1 className="text-3xl font-semibold tracking-tight text-foreground">{t.title}</h1>
              <p className="mt-1 text-sm text-muted">
                Version {t.version} · updated {shortDate(t.updated)}
                {data.accepted ? ` · you accepted version ${data.accepted.version} on ${shortDate(data.accepted.acceptedAt)}` : ""}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 self-start rounded-lg border border-border px-3 py-2 text-sm text-foreground hover:bg-ink-hover sm:self-auto"
          >
            <Printer className="h-4 w-4 text-muted" /> Print
          </button>
        </div>
      </div>

      {error ? <ErrorNote message={error} /> : null}
      <DraftNote terms={t} />

      <div className="grid gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
        <nav className="hidden lg:block" aria-label="On this page">
          <div className="sticky top-6">
            <p className="mb-2 text-xs font-medium text-muted">On this page</p>
            <ul className="space-y-0.5 border-l border-border">
              {t.sections.map((s) => (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    className={`-ml-px block border-l-2 py-1.5 pl-3 text-sm transition-colors ${
                      current === s.id ? "border-mint font-medium text-foreground" : "border-transparent text-muted hover:text-foreground"
                    }`}
                  >
                    {s.heading.replace(/^\d+\.\s*/, "")}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </nav>

        <article className="rounded-2xl border border-border bg-ink-raised p-6 lg:p-8">
          <p className="rounded-xl bg-ink px-4 py-3 text-sm leading-relaxed text-muted">{t.summary}</p>
          <div className="mt-6 space-y-8">
            {t.sections.map((s) => (
              <section key={s.id} id={s.id} className="scroll-mt-6">
                <h2 className="text-lg font-semibold text-foreground">{s.heading}</h2>
                <div className="mt-2 space-y-3">
                  {s.body.map((para, i) => (
                    <p key={i} className="max-w-3xl text-sm leading-7 text-muted">
                      {para}
                    </p>
                  ))}
                </div>
              </section>
            ))}
          </div>
          <div className="mt-10 border-t border-border pt-5">
            {data.upToDate ? (
              <p className="flex items-center gap-2 text-sm text-muted">
                <CircleCheck className="h-4 w-4 text-mint" /> You have accepted this version.
              </p>
            ) : (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-muted">By accepting, you agree to version {data.currentVersion} of the seller terms.</p>
                <AcceptButton busy={busy} onAccept={accept} />
              </div>
            )}
          </div>
        </article>
      </div>
    </Page>
  );
}
