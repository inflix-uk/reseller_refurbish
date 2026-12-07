"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowUpRight,
  Check,
  ChevronRight,
  Code2,
  Info,
  KeyRound,
  Mail,
  Plug,
  ShieldCheck,
  Store,
  Tag,
  TriangleAlert,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { Switch } from "@/components/listings-shared";

const SECTIONS: Array<{ id: string; label: string; icon: LucideIcon }> = [
  { id: "selling", label: "Selling", icon: Store },
  { id: "payouts", label: "Payouts", icon: Wallet },
  { id: "listings", label: "Listings", icon: Tag },
  { id: "emails", label: "Emails", icon: Mail },
];

const MORE: Array<{ label: string; href: string; icon: LucideIcon }> = [
  { label: "Team", href: "/team", icon: Users },
  { label: "Roles", href: "/team#roles", icon: KeyRound },
  { label: "Integrations", href: "#", icon: Plug },
  { label: "API & Webhooks", href: "#", icon: Code2 },
  { label: "Verification", href: "#", icon: ShieldCheck },
];

const EMAILS = [
  { key: "orders", label: "New order notifications", hint: "An email for every new order.", on: true },
  { key: "returns", label: "Returns & cancellations", hint: "When a buyer asks to return or cancel.", on: true },
  { key: "oos", label: "Out-of-stock alerts", hint: "When a listing runs out of stock.", on: true },
  { key: "price", label: "Morning price alerts", hint: "A 7am digest of listings that lost the buy box overnight.", on: false },
  { key: "disputes", label: "Dispute messages", hint: "New messages on open disputes.", on: true },
  { key: "payouts", label: "Payout receipts", hint: "A receipt each time we pay you.", on: true },
] as const;

const BOOST_STEPS = [0, 5, 8, 10, 12, 15, 20];

export function SettingsGeneralView() {
  const [active, setActive] = useState("selling");

  // Selling
  const [holiday, setHoliday] = useState(false);
  const [xmas, setXmas] = useState(false);
  const [address, setAddress] = useState("27 Church Street, St Helens, Merseyside, WA10 1AX");

  // Payouts
  const [schedule, setSchedule] = useState("daily");

  // Listings
  const [boost, setBoost] = useState(0);
  const [vat, setVat] = useState("Margin scheme");

  // Emails
  const [pauseAll, setPauseAll] = useState(false);
  const [emails, setEmails] = useState<Record<string, boolean>>(
    Object.fromEntries(EMAILS.map((e) => [e.key, e.on])),
  );

  const [saved, setSaved] = useState<string | null>(null);
  useEffect(() => {
    if (!saved) return;
    const t = setTimeout(() => setSaved(null), 2000);
    return () => clearTimeout(t);
  }, [saved]);

  // Scroll-spy: highlight the section nearest the top.
  useEffect(() => {
    const els = SECTIONS.map((s) => document.getElementById(s.id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        const top = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (top) setActive(top.target.id);
      },
      { rootMargin: "-10% 0px -70% 0px" },
    );
    els.forEach((el) => io.observe(el));
    // Deep link, e.g. /settings/general#listings
    const hash = window.location.hash.slice(1);
    if (hash) document.getElementById(hash)?.scrollIntoView({ block: "start" });
    return () => io.disconnect();
  }, []);

  const nextPayout = { daily: "next Mon 7 Dec", weekly: "next Mon 7 Dec", monthly: "next Fri 1 Jan" }[schedule];

  return (
    <div className="animate-fade-up w-full px-6 py-8 lg:px-10">
      <h1 className="text-3xl font-semibold tracking-tight text-foreground">Settings</h1>

      <div className="mt-6 flex flex-col gap-8 lg:flex-row">
        {/* Left nav */}
        <nav className="lg:sticky lg:top-6 lg:h-fit lg:w-60 lg:shrink-0" aria-label="Settings sections">
          <ul className="flex gap-1 overflow-x-auto lg:flex-col">
            {SECTIONS.map((s) => {
              const on = active === s.id;
              return (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    onClick={() => setActive(s.id)}
                    aria-current={on ? "true" : undefined}
                    className={`flex items-center gap-2.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm transition-colors ${
                      on ? "bg-mint-soft font-medium text-mint" : "text-foreground hover:bg-ink-hover"
                    }`}
                  >
                    <s.icon className={`h-4 w-4 ${on ? "" : "text-muted"}`} />
                    {s.label}
                  </a>
                </li>
              );
            })}
          </ul>

          <p className="mb-1.5 mt-6 hidden px-3 text-xs font-medium text-muted lg:block">More settings</p>
          <ul className="hidden space-y-1 lg:block">
            {MORE.map((m) => (
              <li key={m.label}>
                <Link
                  href={m.href}
                  className="group flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-foreground transition-colors hover:bg-ink-hover"
                >
                  <m.icon className="h-4 w-4 text-muted" />
                  {m.label}
                  <ArrowUpRight className="ml-auto h-3.5 w-3.5 text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Content */}
        <div className="min-w-0 flex-1 space-y-10">
          {/* Selling */}
          <Section id="selling" title="Selling">
            <Row
              title="Holiday mode"
              hint="Hide all your listings while you’re away. Orders in progress aren’t affected."
              desc={holiday ? <span className="text-brass">On · listings hidden from buyers</span> : "Off · products selling"}
              control={<Switch checked={holiday} onChange={(v) => { setHoliday(v); setSaved(v ? "Holiday mode on" : "Holiday mode off"); }} srOnlyLabel="Holiday mode" />}
            />
            <Row
              title="Christmas returns"
              hint="Let buyers return gifts bought from now until 31 January."
              desc="Returns until 31 Jan"
              control={
                <div className="flex items-center gap-2">
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${xmas ? "bg-mint-soft text-mint" : "bg-ink-hover text-muted"}`}>
                    {xmas ? "On" : "Off"}
                  </span>
                  <Switch checked={xmas} onChange={(v) => { setXmas(v); setSaved(v ? "Christmas returns on" : "Christmas returns off"); }} srOnlyLabel="Christmas returns" />
                </div>
              }
            />
            <EditableRow
              title="Returns address"
              value={address}
              render={(draft, setDraft) => (
                <input
                  autoFocus
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  className="w-full rounded-lg border border-border bg-ink px-3 py-2 text-sm text-foreground outline-none focus:border-mint/60"
                />
              )}
              onSave={(v) => { setAddress(v); setSaved("Returns address updated"); }}
            />
          </Section>

          {/* Payouts */}
          <Section
            id="payouts"
            title="Payouts"
            action={
              <Link href="/payouts" className="inline-flex items-center gap-1 text-sm font-medium text-mint hover:underline">
                Open Payouts <ChevronRight className="h-4 w-4" />
              </Link>
            }
          >
            <Row
              title="Bank account"
              hint="Where we send your payouts. Changing it needs re-verification."
              desc="Zextons Limited · 53-81-36 · ••••9211"
              control={
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-mint-soft px-2 py-0.5 text-[11px] font-semibold text-mint">
                    <Check className="h-3 w-3" /> Verified
                  </span>
                  <ChangeButton onClick={() => setSaved("Bank changes go through Verification")} />
                </div>
              }
            />
            <EditableRow
              title="Schedule"
              value={schedule}
              display={(v) => `Automatic · ${v} · ${nextPayout}`}
              render={(draft, setDraft) => (
                <Segmented options={["daily", "weekly", "monthly"]} value={draft} onChange={setDraft} />
              )}
              onSave={(v) => { setSchedule(v); setSaved("Payout schedule updated"); }}
            />
            <Row title="Minimum payout" hint="We hold payouts until your balance reaches this amount." desc="£1" />
          </Section>

          {/* Listings */}
          <Section id="listings" title="Listings">
            <EditableRow
              title="AdBoost default"
              hint="The boost every listing uses unless you set its own."
              value={String(boost)}
              display={(v) => `${v === "0" ? "Off" : `${v}%`} · followed by 125 listings`}
              render={(draft, setDraft) => (
                <div className="space-y-2">
                  <Segmented
                    options={BOOST_STEPS.map(String)}
                    labels={BOOST_STEPS.map((b) => (b === 0 ? "Off" : `${b}%`))}
                    value={draft}
                    onChange={setDraft}
                    tone="brass"
                  />
                  {Number(draft) > 10 && (
                    <p className="inline-flex items-start gap-1.5 rounded-lg bg-brass-soft px-3 py-2 text-xs text-brass">
                      <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      Above 10%: on last month’s 91 sales this would have cost about £
                      {Math.round(91 * 280 * (Number(draft) / 100)).toLocaleString("en-GB")}.
                    </p>
                  )}
                  <Link href="/boost/explained" className="block text-xs text-mint hover:underline">
                    How AdBoost works
                  </Link>
                </div>
              )}
              saveLabel={(d) => (Number(d) > 10 ? "Confirm" : "Save")}
              onSave={(v) => { setBoost(Number(v)); setSaved("AdBoost default updated"); }}
            />
            <EditableRow
              title="VAT scheme"
              hint="How VAT is worked out on your sales."
              value={vat}
              render={(draft, setDraft) => (
                <Segmented options={["Standard rate", "Margin scheme"]} value={draft} onChange={setDraft} />
              )}
              onSave={(v) => { setVat(v); setSaved("VAT scheme updated"); }}
            />
          </Section>

          {/* Emails */}
          <Section id="emails" title="Emails">
            <Row
              title="Pause all emails"
              hint="Stop every email below without losing your choices."
              desc={pauseAll ? <span className="text-brass">Paused · you won’t get any emails</span> : undefined}
              control={<Switch checked={pauseAll} onChange={setPauseAll} srOnlyLabel="Pause all emails" />}
            />
            {EMAILS.map((e) => (
              <div key={e.key} className={pauseAll ? "pointer-events-none opacity-40" : ""}>
                <Row
                  title={e.label}
                  hint={e.hint}
                  control={
                    <Switch
                      checked={emails[e.key]}
                      onChange={(v) => setEmails((s) => ({ ...s, [e.key]: v }))}
                      srOnlyLabel={e.label}
                    />
                  }
                />
              </div>
            ))}
          </Section>
        </div>
      </div>

      {saved &&
        createPortal(
        <div role="status" className="animate-fade-up fixed bottom-6 right-6 z-50 inline-flex items-center gap-2 rounded-full border border-border bg-ink-raised px-4 py-2.5 text-sm text-foreground shadow-[0_18px_50px_-12px_rgba(0,0,0,0.6)]">
          <Check className="h-4 w-4 text-mint" />
          {saved}
        </div>,
          document.body,
        )}
    </div>
  );
}

/* ---------------------------------------------------------------- */

function Section({ id, title, action, children }: { id: string; title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-6">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-base font-semibold text-foreground">{title}</h2>
        {action}
      </div>
      <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-ink-raised">{children}</div>
    </section>
  );
}

function Title({ title, hint }: { title: string; hint?: string }) {
  return (
    <p className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground">
      {title}
      {hint && (
        <span title={hint} className="text-muted">
          <Info className="h-3.5 w-3.5" />
        </span>
      )}
    </p>
  );
}

function Row({ title, hint, desc, control }: { title: string; hint?: string; desc?: React.ReactNode; control?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-ink-hover/40">
      <div className="min-w-0 flex-1">
        <Title title={title} hint={hint} />
        {desc && <p className="mt-0.5 text-sm text-muted">{desc}</p>}
      </div>
      {control && <div className="shrink-0">{control}</div>}
    </div>
  );
}

function ChangeButton({ onClick, children = "Change" }: { onClick: () => void; children?: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-ink-hover"
    >
      {children}
    </button>
  );
}

/** A row that expands in place to edit its value. */
function EditableRow({
  title,
  hint,
  value,
  display = (v) => v,
  render,
  onSave,
  saveLabel = () => "Save",
}: {
  title: string;
  hint?: string;
  value: string;
  display?: (v: string) => React.ReactNode;
  render: (draft: string, setDraft: (v: string) => void) => React.ReactNode;
  onSave: (v: string) => void;
  saveLabel?: (draft: string) => string;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  if (!editing) {
    return (
      <Row
        title={title}
        hint={hint}
        desc={display(value)}
        control={<ChangeButton onClick={() => { setDraft(value); setEditing(true); }} />}
      />
    );
  }

  return (
    <div className="space-y-3 bg-ink-hover/30 px-5 py-4">
      <Title title={title} hint={hint} />
      {render(draft, setDraft)}
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={draft === value}
          onClick={() => { onSave(draft); setEditing(false); }}
          className="rounded-lg bg-mint px-3.5 py-1.5 text-sm font-semibold text-on-accent transition-opacity hover:opacity-90 disabled:opacity-35"
        >
          {saveLabel(draft)}
        </button>
        <button
          type="button"
          onClick={() => setEditing(false)}
          className="rounded-lg px-3 py-1.5 text-sm text-muted transition-colors hover:bg-ink-hover hover:text-foreground"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

function Segmented({
  options,
  labels,
  value,
  onChange,
  tone = "mint",
}: {
  options: string[];
  labels?: string[];
  value: string;
  onChange: (v: string) => void;
  tone?: "mint" | "brass";
}) {
  return (
    <div className="inline-flex flex-wrap gap-1 rounded-lg border border-border bg-ink p-0.5">
      {options.map((o, i) => (
        <button
          key={o}
          type="button"
          onClick={() => onChange(o)}
          aria-pressed={value === o}
          className={`rounded-md px-3 py-1.5 text-sm capitalize transition-colors ${
            value === o
              ? tone === "brass"
                ? "bg-brass font-medium text-on-accent"
                : "bg-mint font-medium text-on-accent"
              : "text-muted hover:text-foreground"
          }`}
        >
          {labels?.[i] ?? o}
        </button>
      ))}
    </div>
  );
}
