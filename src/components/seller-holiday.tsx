"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { Palmtree } from "lucide-react";
import { api } from "@/lib/api";
import { shortDate } from "@/lib/format";
import { useSeller } from "@/components/seller-session";
import { Button, Card, Field, inputCls } from "@/components/ui";

export type OpsSettings = {
  vacation: { on: boolean; since: string | null; returnDate: string | null; message: string };
  dispatchDays: number;
  dispatchLabel: string;
  lowStockThreshold: number;
  lowStockEmails: boolean;
};

/** Fired with the new settings whenever holiday mode changes, so the banner
 *  and the home card stay in step without reloading. */
const HOLIDAY_CHANGED = "rm-seller-holiday-changed";

function useOpsSettings() {
  const [settings, setSettings] = useState<OpsSettings | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(() => {
    api<{ settings: OpsSettings }>("/seller/ops/settings")
      .then((r) => {
        setError("");
        setSettings(r.settings);
      })
      .catch((e) => setError(e.message));
  }, []);
  useEffect(() => {
    load();
    const onChange = (e: Event) => setSettings((e as CustomEvent<OpsSettings>).detail);
    window.addEventListener(HOLIDAY_CHANGED, onChange);
    return () => window.removeEventListener(HOLIDAY_CHANGED, onChange);
  }, [load]);
  return { settings, error, load };
}

const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Shown above every dashboard page while the seller is away. */
export function HolidayBanner() {
  const { settings } = useOpsSettings();
  if (!settings?.vacation.on) return null;
  const back = settings.vacation.returnDate;
  return (
    <div role="status" className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-brass/40 bg-brass/10 px-5 py-2.5 text-sm text-foreground">
      <Palmtree className="h-4 w-4 shrink-0 text-brass" aria-hidden />
      <span>
        <b className="font-semibold">Holiday mode is on.</b> Customers can&apos;t buy your listings
        {back ? ` until ${shortDate(back)}` : " until you turn it off"}. Orders already placed still need sending.
      </span>
      <Link href="/#holiday" className="font-medium text-brass hover:underline">
        Manage
      </Link>
    </div>
  );
}

/** Home page card to switch holiday mode on and off. */
export function HolidayCard() {
  const { role } = useSeller();
  const canEdit = role === "owner" || role === "manager";
  const { settings, error, load } = useOpsSettings();
  const [returnDate, setReturnDate] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");
  const [saved, setSaved] = useState("");
  const ready = Boolean(settings);

  // The banner's "Manage" link points at /#holiday; the card renders after the
  // data loads, so the browser can't jump to it by itself.
  useEffect(() => {
    if (ready && window.location.hash === "#holiday") {
      document.getElementById("holiday")?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [ready]);

  async function save(on: boolean, e?: FormEvent) {
    e?.preventDefault();
    setFormError("");
    setSaved("");
    setBusy(true);
    try {
      const r = await api<{ settings: OpsSettings }>("/seller/ops/settings", {
        method: "PUT",
        body: { vacation: on ? { on: true, returnDate: returnDate || null, message: message.trim() } : { on: false } },
      });
      window.dispatchEvent(new CustomEvent(HOLIDAY_CHANGED, { detail: r.settings }));
      setSaved(on ? "Holiday mode is on. Your listings are hidden from customers." : "Welcome back. Your listings are live again.");
      if (!on) {
        setReturnDate("");
        setMessage("");
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  }

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const latest = new Date();
  latest.setDate(latest.getDate() + 120);

  return (
    <Card className="p-5">
      <div id="holiday" className="scroll-mt-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <Palmtree className="mt-0.5 h-5 w-5 text-brass" aria-hidden />
            <div>
              <h2 className="text-sm font-semibold text-foreground">Holiday mode</h2>
              <p className="mt-1 max-w-xl text-sm text-muted">
                Going away? Hide all your listings from customers so you don&apos;t get orders you can&apos;t send. They come back when you turn it off
                or on your return date.
              </p>
            </div>
          </div>
          {settings?.vacation.on ? (
            <span className="rounded-full bg-brass/15 px-2.5 py-1 text-xs font-medium text-brass">On</span>
          ) : settings ? (
            <span className="rounded-full bg-ink-hover px-2.5 py-1 text-xs font-medium text-muted">Off</span>
          ) : null}
        </div>

        {error ? (
          <p className="mt-3 text-sm text-danger">
            {error}{" "}
            <button type="button" onClick={load} className="font-medium underline">
              Try again
            </button>
          </p>
        ) : null}

        {settings?.vacation.on ? (
          <div className="mt-4 space-y-3">
            <p className="text-sm text-foreground">
              On since {shortDate(settings.vacation.since)}
              {settings.vacation.returnDate ? `, back on ${shortDate(settings.vacation.returnDate)}` : ""}.
              {settings.vacation.message ? ` Your note: “${settings.vacation.message}”` : ""}
            </p>
            {canEdit ? (
              <Button type="button" busy={busy} onClick={() => save(false)}>
                I&apos;m back: turn holiday mode off
              </Button>
            ) : (
              <p className="text-xs text-muted">Only the owner or a manager can change this.</p>
            )}
          </div>
        ) : settings && canEdit ? (
          <form onSubmit={(e) => save(true, e)} className="mt-4 grid gap-3 sm:grid-cols-[180px_minmax(0,1fr)_auto] sm:items-end">
            <Field label="Back on (optional)" htmlFor="holiday-return">
              <input
                id="holiday-return"
                type="date"
                value={returnDate}
                min={ymd(tomorrow)}
                max={ymd(latest)}
                onChange={(e) => setReturnDate(e.target.value)}
                className={inputCls}
              />
            </Field>
            <Field label="Note for your records (optional)" htmlFor="holiday-note">
              <input id="holiday-note" value={message} maxLength={200} onChange={(e) => setMessage(e.target.value)} className={inputCls} placeholder="e.g. Workshop closed for Christmas" />
            </Field>
            <Button type="submit" busy={busy}>
              Turn holiday mode on
            </Button>
          </form>
        ) : settings ? (
          <p className="mt-3 text-xs text-muted">Only the owner or a manager can change this.</p>
        ) : null}

        {formError ? <p className="mt-3 text-sm text-danger">{formError}</p> : null}
        {saved ? (
          <p role="status" className="mt-3 text-sm text-mint">
            {saved}
          </p>
        ) : null}
      </div>
    </Card>
  );
}
