"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { api, type Seller } from "@/lib/api";
import { useSeller } from "@/components/seller-session";
import { Button, Card, Field, Page, PageHeader, inputCls } from "@/components/ui";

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
  const { seller, setSeller } = useSeller();
  if (!seller) return null;
  return (
    <Page>
      <PageHeader title="Settings" sub={`Signed in as ${seller.email}`} />
      <div className="grid max-w-3xl gap-6">
        <Profile seller={seller} onSaved={setSeller} />
        <Bank seller={seller} onSaved={setSeller} />
        <Password />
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

function Password() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const { busy, run, note } = useSave();

  function submit(e: FormEvent) {
    e.preventDefault();
    run(async () => {
      await api("/seller/me/password", { method: "PUT", body: { currentPassword: current, newPassword: next } });
      setCurrent("");
      setNext("");
      return "Password changed.";
    });
  }

  return (
    <Section id="password" title="Password">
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
