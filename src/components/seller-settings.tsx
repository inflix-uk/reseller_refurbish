"use client";

import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Info } from "lucide-react";
import { api, setToken, type Seller } from "@/lib/api";
import { ROLE_LABEL, useSeller } from "@/components/seller-session";
import { SettingsTabs } from "@/components/seller-settings-tabs";
import { Button, Card, ErrorNote, Field, Loading, Page, PageHeader, inputCls } from "@/components/ui";

function Section({ id, title, sub, children }: { id: string; title: string; sub?: string; children: ReactNode }) {
  return (
    <Card className="p-6">
      <div id={id} className="scroll-mt-20" />
      <h2 className="text-base font-semibold text-foreground">{title}</h2>
      {sub ? <p className="mt-0.5 text-sm text-muted">{sub}</p> : null}
      <div className="mt-5">{children}</div>
    </Card>
  );
}

function useSave() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  async function run(fn: () => Promise<string>) {
    setBusy(true);
    setMsg(null);
    try {
      setMsg({ ok: true, text: await fn() });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "Could not save." });
    } finally {
      setBusy(false);
    }
  }
  const note = msg ? <p className={`text-sm ${msg.ok ? "text-mint" : "text-danger"}`}>{msg.text}</p> : null;
  return { busy, run, note };
}

export function SellerSettings() {
  const { seller, setSeller, member, role, permissions } = useSeller();
  if (!seller) return null;
  const email = member ? member.email : seller.email;
  return (
    <Page>
      <PageHeader title="Settings" sub={member ? `Signed in as ${email} · ${ROLE_LABEL[role]} at ${seller.company}` : `Signed in as ${email}`} />
      <SettingsTabs />
      <div className="grid max-w-3xl gap-6">
        {permissions.settings ? (
          <>
            <Profile seller={seller} onSaved={setSeller} />
            {permissions.bank ? <Bank seller={seller} onSaved={setSeller} /> : null}
            <Notifications />
          </>
        ) : (
          <p className="flex items-start gap-2 rounded-xl border border-border bg-ink-raised px-4 py-3 text-sm text-muted">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-mint" />
            Your role ({ROLE_LABEL[role]}) can&apos;t change the business settings. Ask the account owner if something needs to change.
          </p>
        )}
        {permissions.settings && !permissions.bank ? (
          <p className="flex items-start gap-2 text-sm text-muted">
            <Info className="mt-0.5 h-4 w-4 shrink-0" /> Only the account owner can see and change the bank details.
          </p>
        ) : null}
        <Password memberEmail={member?.email} />
      </div>
    </Page>
  );
}

function Profile({ seller, onSaved }: { seller: Seller; onSaved: (s: Seller) => void }) {
  const [f, setF] = useState({
    firstName: seller.firstName,
    lastName: seller.lastName,
    company: seller.company,
    phone: seller.phone,
    street: seller.address?.street || "",
    city: seller.address?.city || "",
    region: seller.address?.region || "",
    zip: seller.address?.zip || "",
    country: seller.address?.country || "",
  });
  const { busy, run, note } = useSave();
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((v) => ({ ...v, [k]: e.target.value }));

  function submit(e: FormEvent) {
    e.preventDefault();
    run(async () => {
      const r = await api<{ seller: Seller }>("/seller/me", {
        method: "PUT",
        body: {
          firstName: f.firstName,
          lastName: f.lastName,
          company: f.company,
          phone: f.phone,
          address: { street: f.street, city: f.city, region: f.region, zip: f.zip, country: f.country },
        },
      });
      onSaved(r.seller);
      return "Saved.";
    });
  }

  return (
    <Section id="business" title="Business details" sub="Shown to Refurb Market. Your company name appears as “Sold by” on the store.">
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
        <Field label="First name" htmlFor="s-fn">
          <input id="s-fn" value={f.firstName} onChange={set("firstName")} className={inputCls} />
        </Field>
        <Field label="Last name" htmlFor="s-ln">
          <input id="s-ln" value={f.lastName} onChange={set("lastName")} className={inputCls} />
        </Field>
        <Field label="Company name" htmlFor="s-co">
          <input id="s-co" value={f.company} onChange={set("company")} className={inputCls} />
        </Field>
        <Field label="Phone" htmlFor="s-ph">
          <input id="s-ph" value={f.phone} onChange={set("phone")} className={inputCls} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Street" htmlFor="s-st">
            <input id="s-st" value={f.street} onChange={set("street")} className={inputCls} />
          </Field>
        </div>
        <Field label="City" htmlFor="s-ci">
          <input id="s-ci" value={f.city} onChange={set("city")} className={inputCls} />
        </Field>
        <Field label="Postcode" htmlFor="s-zip">
          <input id="s-zip" value={f.zip} onChange={set("zip")} className={inputCls} />
        </Field>
        <Field label="County / region" htmlFor="s-re">
          <input id="s-re" value={f.region} onChange={set("region")} className={inputCls} />
        </Field>
        <Field label="Country" htmlFor="s-cn">
          <input id="s-cn" value={f.country} onChange={set("country")} className={inputCls} />
        </Field>
        <div className="flex items-center gap-3 sm:col-span-2">
          <Button type="submit" busy={busy}>
            Save details
          </Button>
          {note}
        </div>
      </form>
    </Section>
  );
}

function Bank({ seller, onSaved }: { seller: Seller; onSaved: (s: Seller) => void }) {
  const [f, setF] = useState({
    accountName: seller.bank?.accountName || "",
    sortCode: seller.bank?.sortCode || "",
    accountNumber: seller.bank?.accountNumber || "",
  });
  const { busy, run, note } = useSave();
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((v) => ({ ...v, [k]: e.target.value }));

  function submit(e: FormEvent) {
    e.preventDefault();
    run(async () => {
      const r = await api<{ seller: Seller }>("/seller/me", { method: "PUT", body: { bank: f } });
      onSaved(r.seller);
      return "Bank details saved.";
    });
  }

  return (
    <Section id="payouts" title="Bank details for payouts" sub="UK bank account the money you earn is paid into.">
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-3" noValidate>
        <div className="sm:col-span-3">
          <Field label="Name on the account" htmlFor="b-name">
            <input id="b-name" value={f.accountName} onChange={set("accountName")} className={inputCls} autoComplete="off" />
          </Field>
        </div>
        <Field label="Sort code" htmlFor="b-sort" hint="6 digits">
          <input id="b-sort" inputMode="numeric" value={f.sortCode} onChange={set("sortCode")} className={inputCls} autoComplete="off" placeholder="00-00-00" />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Account number" htmlFor="b-acc" hint="8 digits">
            <input id="b-acc" inputMode="numeric" value={f.accountNumber} onChange={set("accountNumber")} className={inputCls} autoComplete="off" />
          </Field>
        </div>
        <div className="flex items-center gap-3 sm:col-span-3">
          <Button type="submit" busy={busy}>
            Save bank details
          </Button>
          {note}
        </div>
      </form>
    </Section>
  );
}

type Alerts = { newOrder: boolean; returns: boolean; messages: boolean; payouts: boolean; lowStock: boolean };

const ALERTS: { key: keyof Alerts; label: string; help: string }[] = [
  { key: "newOrder", label: "New orders", help: "An email when a customer buys one of your listings." },
  { key: "returns", label: "Returns and disputes", help: "When a customer asks for a return or opens a dispute." },
  { key: "messages", label: "Customer messages", help: "When a customer writes to you in the inbox." },
  { key: "payouts", label: "Payouts", help: "When a payout is sent to your bank." },
  { key: "lowStock", label: "Low stock", help: "When a listing reaches its low-stock level." },
];

function Notifications() {
  const [alerts, setAlerts] = useState<Alerts | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState<keyof Alerts | "">("");

  const load = useCallback(() => {
    api<{ notifications: Alerts }>("/seller/notifications")
      .then((r) => {
        setError("");
        setAlerts(r.notifications);
      })
      .catch((e) => setError(e.message));
  }, []);

  useEffect(load, [load]);

  async function toggle(key: keyof Alerts) {
    if (!alerts) return;
    const value = !alerts[key];
    setAlerts({ ...alerts, [key]: value });
    setSaving(key);
    setError("");
    try {
      const r = await api<{ notifications: Alerts }>("/seller/notifications", { method: "PUT", body: { [key]: value } });
      setAlerts(r.notifications);
    } catch (e) {
      setAlerts((a) => (a ? { ...a, [key]: !value } : a));
      setError(e instanceof Error ? e.message : "Could not save.");
    } finally {
      setSaving("");
    }
  }

  return (
    <Section id="notifications" title="Email alerts" sub="Emails we send to the account email. Password and security emails are always sent.">
      {error ? <ErrorNote message={error} onRetry={alerts ? undefined : load} /> : null}
      {!alerts && !error ? <Loading /> : null}
      {alerts ? (
        <ul className="divide-y divide-border">
          {ALERTS.map((a) => (
            <li key={a.key} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
              <div>
                <p className="text-sm font-medium text-foreground">{a.label}</p>
                <p className="text-xs text-muted">{a.help}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={alerts[a.key]}
                aria-label={a.label}
                disabled={saving === a.key}
                onClick={() => toggle(a.key)}
                className={`relative h-5 w-9 shrink-0 rounded-full transition-colors disabled:opacity-60 ${alerts[a.key] ? "bg-mint" : "bg-border"}`}
              >
                <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${alerts[a.key] ? "left-[18px]" : "left-0.5"}`} />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </Section>
  );
}

function Password({ memberEmail }: { memberEmail?: string }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const { busy, run, note } = useSave();

  function submit(e: FormEvent) {
    e.preventDefault();
    run(async () => {
      const r = await api<{ message: string; token?: string }>("/seller/account/password", {
        method: "PUT",
        body: { currentPassword: current, newPassword: next },
      });
      // Other sessions are signed out; this one keeps going with the new token.
      if (r.token) setToken(r.token);
      setCurrent("");
      setNext("");
      return r.message || "Password changed.";
    });
  }

  return (
    <Section
      id="password"
      title={memberEmail ? "Your password" : "Password"}
      sub={memberEmail ? `The password you sign in with as ${memberEmail}. The seller account's own password stays with the primary seller.` : "Changing it signs you out on other devices."}
    >
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
        <Field label="Current password" htmlFor="p-cur">
          <input id="p-cur" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} className={inputCls} />
        </Field>
        <Field label="New password" htmlFor="p-new" hint="At least 8 characters">
          <input id="p-new" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} className={inputCls} />
        </Field>
        <div className="flex items-center gap-3 sm:col-span-2">
          <Button type="submit" busy={busy}>
            Change password
          </Button>
          {note}
        </div>
      </form>
    </Section>
  );
}
