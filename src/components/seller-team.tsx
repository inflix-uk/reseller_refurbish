"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  Check,
  Crown,
  Info,
  KeyRound,
  Lock,
  MailCheck,
  Minus,
  Plus,
  Power,
  Send,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { api } from "@/lib/api";
import { shortDate } from "@/lib/format";
import { useSeller } from "@/components/seller-session";
import { btnDanger, btnGhost, btnPrimary, inputCls, Modal, useToast } from "@/components/team-shared";
import { ErrorNote, Loading } from "@/components/ui";

type Role = "owner" | "manager" | "staff";

type Member = {
  id: string;
  email: string;
  name: string;
  role: Role;
  status: "invited" | "active" | "disabled";
  invitedAt: string;
  acceptedAt: string | null;
  lastLoginAt: string | null;
  createdAt: string;
};

type Owner = { email: string; name: string; company: string; since: string; lastLoginAt: string | null };

const ROLE_INFO: Record<Role, { name: string; description: string }> = {
  owner: { name: "Owner", description: "Full access, including payouts and the team. Bank details stay with the primary seller." },
  manager: { name: "Manager", description: "Everything except the team and bank details." },
  staff: { name: "Staff", description: "Orders, listings, returns and messages. No payouts, bank details, settings or team." },
};
const ROLES: Role[] = ["owner", "manager", "staff"];

const initials = (name: string, email: string) =>
  (name || email)
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]!.toUpperCase())
    .join("");

export function SellerTeam() {
  const { permissions } = useSeller();
  if (!permissions.team) {
    return (
      <div className="animate-fade-up w-full space-y-6 px-6 py-8 lg:px-10">
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">Team</h1>
        <div className="flex items-start gap-3 rounded-2xl border border-border bg-ink-raised px-5 py-4">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
          <p className="text-sm text-muted">Only the account owner can manage the team.</p>
        </div>
      </div>
    );
  }
  return <TeamManager />;
}

function TeamManager() {
  const [owner, setOwner] = useState<Owner | null>(null);
  const [members, setMembers] = useState<Member[] | null>(null);
  const [me, setMe] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [inviting, setInviting] = useState(false);
  const [removing, setRemoving] = useState<Member | null>(null);
  const [busyId, setBusyId] = useState("");
  const [toastNode, toast] = useToast();

  const load = useCallback(() => {
    api<{ owner: Owner; items: Member[]; me: string | null }>("/seller/team")
      .then((r) => {
        setError("");
        setOwner(r.owner);
        setMembers(r.items);
        setMe(r.me);
      })
      .catch((e) => setError(e.message));
  }, []);

  useEffect(load, [load]);

  const replace = (m: Member) => setMembers((prev) => (prev || []).map((x) => (x.id === m.id ? m : x)));

  async function act(m: Member, fn: () => Promise<string>) {
    setBusyId(m.id);
    try {
      toast(await fn());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not update.");
    } finally {
      setBusyId("");
    }
  }

  const setRole = (m: Member, role: Role) =>
    act(m, async () => {
      const r = await api<{ member: Member }>(`/seller/team/${m.id}`, { method: "PATCH", body: { role } });
      replace(r.member);
      return `${m.name || m.email} is now ${ROLE_INFO[role].name}`;
    });

  const setStatus = (m: Member, status: "active" | "disabled") =>
    act(m, async () => {
      const r = await api<{ member: Member }>(`/seller/team/${m.id}`, { method: "PATCH", body: { status } });
      replace(r.member);
      return status === "disabled" ? `Access turned off for ${m.name || m.email}` : `Access turned on for ${m.name || m.email}`;
    });

  const resend = (m: Member) =>
    act(m, async () => {
      const r = await api<{ member: Member }>(`/seller/team/${m.id}/resend`, { method: "POST" });
      replace(r.member);
      return `Invite resent to ${m.email}`;
    });

  async function remove(m: Member) {
    setRemoving(null);
    await act(m, async () => {
      await api(`/seller/team/${m.id}`, { method: "DELETE" });
      setMembers((prev) => (prev || []).filter((x) => x.id !== m.id));
      return m.status === "invited" ? "Invite cancelled" : `${m.name || m.email} removed`;
    });
  }

  const list = members || [];
  const active = list.filter((m) => m.status === "active").length + 1;
  const pending = list.filter((m) => m.status === "invited").length;
  const off = list.filter((m) => m.status === "disabled").length;

  return (
    <div className="animate-fade-up w-full space-y-6 px-6 py-8 lg:px-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">Team</h1>
          <p className="mt-1 text-sm text-muted">Invite people to help run your seller account, and choose what they can do.</p>
        </div>
        <div className="flex items-center gap-2 self-start">
          <Link href="/team/roles" className={`inline-flex items-center gap-2 ${btnGhost} bg-ink-raised`}>
            <KeyRound className="h-4 w-4 text-muted" /> What roles can do
          </Link>
          <button type="button" onClick={() => setInviting(true)} className={`${btnPrimary} shadow-[0_8px_20px_-8px_var(--mint)]`}>
            <Plus className="h-4 w-4" /> Invite user
          </button>
        </div>
      </header>

      {error ? <ErrorNote message={error} onRetry={load} /> : null}

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat icon={Users} label="Active members" value={members ? active : "—"} />
        <Stat icon={MailCheck} label="Pending invites" value={members ? pending : "—"} tone={pending ? "brass" : undefined} />
        <Stat icon={Power} label="Access turned off" value={members ? off : "—"} />
      </div>

      <section className="overflow-hidden rounded-2xl border border-border bg-ink-raised">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 className="text-base font-semibold text-foreground">Team members</h2>
          {members ? <span className="text-xs text-muted tabular-nums">{list.length + 1} total</span> : null}
        </div>
        {!members && !error ? <Loading /> : null}
        {owner && members ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-border bg-ink text-left text-xs text-muted">
                  <th className="px-5 py-3 font-medium">Member</th>
                  <th className="px-3 py-3 font-medium">Role</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                <tr className="transition-colors hover:bg-ink-hover/30">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brass-soft text-sm font-semibold text-brass">
                        {initials(owner.name, owner.email)}
                        <span className="absolute -right-1 -bottom-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-ink-raised bg-brass text-on-accent">
                          <Crown className="h-2.5 w-2.5" />
                        </span>
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-foreground">{owner.name || owner.email}</p>
                        {owner.name ? <p className="truncate text-muted">{owner.email}</p> : null}
                        <p className="text-xs text-muted">Primary seller · Since {shortDate(owner.since)}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-4">
                    <span className="rounded-full bg-brass-soft px-2 py-0.5 text-[11px] font-semibold text-brass">Primary</span>
                  </td>
                  <td className="px-3 py-4">
                    <StatusPill status="active" />
                  </td>
                  <td className="px-5 py-4 text-right text-xs text-muted">Always full access</td>
                </tr>
                {list.map((m) => {
                  const self = m.id === me;
                  const busy = busyId === m.id;
                  return (
                    <tr key={m.id} className={`transition-colors hover:bg-ink-hover/30 ${m.status === "disabled" ? "opacity-70" : ""}`}>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <span
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                              m.status === "invited" ? "border border-dashed border-border text-muted" : "bg-mint-soft text-mint"
                            }`}
                          >
                            {initials(m.name, m.email)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-medium text-foreground">
                              {m.name || m.email}
                              {self ? <span className="ml-1.5 text-xs font-normal text-muted">(you)</span> : null}
                            </p>
                            {m.name ? <p className="truncate text-muted">{m.email}</p> : null}
                            <p className="text-xs text-muted">
                              {m.status === "invited"
                                ? `Invited ${shortDate(m.invitedAt)} · waiting to accept`
                                : `Joined ${shortDate(m.acceptedAt || m.createdAt)}${m.lastLoginAt ? ` · last signed in ${shortDate(m.lastLoginAt)}` : ""}`}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-4">
                        <select
                          aria-label={`Role for ${m.name || m.email}`}
                          value={m.role}
                          disabled={busy || self}
                          onChange={(e) => setRole(m, e.target.value as Role)}
                          className="rounded-lg border border-border bg-ink px-2.5 py-1.5 text-sm text-foreground outline-none focus:border-mint/60 disabled:opacity-60"
                        >
                          {ROLES.map((r) => (
                            <option key={r} value={r}>
                              {ROLE_INFO[r].name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-3 py-4">
                        <StatusPill status={m.status} />
                      </td>
                      <td className="px-5 py-4">
                        {self ? (
                          <p className="text-right text-xs text-muted">This is you</p>
                        ) : (
                          <div className="flex justify-end gap-1">
                            {m.status === "invited" ? (
                              <IconBtn label="Resend invite" disabled={busy} onClick={() => resend(m)}>
                                <Send className="h-4 w-4" />
                              </IconBtn>
                            ) : (
                              <IconBtn
                                label={m.status === "active" ? "Turn off access" : "Turn on access"}
                                disabled={busy}
                                onClick={() => setStatus(m, m.status === "active" ? "disabled" : "active")}
                              >
                                <Power className={`h-4 w-4 ${m.status === "disabled" ? "text-mint" : ""}`} />
                              </IconBtn>
                            )}
                            <IconBtn label={m.status === "invited" ? "Cancel invite" : "Remove member"} danger disabled={busy} onClick={() => setRemoving(m)}>
                              <Trash2 className="h-4 w-4" />
                            </IconBtn>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : null}
        {members && list.length === 0 ? (
          <button
            type="button"
            onClick={() => setInviting(true)}
            className="flex w-full items-center justify-center gap-2 border-t border-dashed border-border px-5 py-4 text-sm text-muted transition-colors hover:bg-ink-hover/40 hover:text-mint"
          >
            <UserPlus className="h-4 w-4" /> Invite your first teammate
          </button>
        ) : null}
      </section>

      <div className="flex items-start gap-3 rounded-2xl border border-mint/30 bg-mint-soft/40 px-5 py-4">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-mint" />
        <div>
          <p className="text-sm font-semibold text-foreground">How invites work</p>
          <p className="mt-0.5 text-sm text-muted">
            The person gets an email with a link to set their password. The link works for 7 days. After that they sign in on the normal login page with their own email.
            Turning off access signs them out straight away.
          </p>
        </div>
      </div>

      {inviting ? (
        <InviteModal
          existing={[owner?.email || "", ...list.map((m) => m.email)].map((e) => e.toLowerCase())}
          onClose={() => setInviting(false)}
          onInvited={(m) => {
            setMembers((prev) => [...(prev || []), m]);
            setInviting(false);
            toast(`Invite sent to ${m.email}`);
          }}
        />
      ) : null}

      {removing ? (
        <Modal
          title={removing.status === "invited" ? "Cancel invite?" : "Remove team member?"}
          onClose={() => setRemoving(null)}
          width="max-w-md"
          footer={
            <>
              <button type="button" onClick={() => setRemoving(null)} className={btnGhost}>
                Keep
              </button>
              <button type="button" onClick={() => remove(removing)} className={btnDanger}>
                <Trash2 className="h-4 w-4" /> {removing.status === "invited" ? "Cancel invite" : "Remove"}
              </button>
            </>
          }
        >
          <p className="pb-4 text-sm text-muted">
            <b className="text-foreground">{removing.name || removing.email}</b>{" "}
            {removing.status === "invited"
              ? "won’t be able to use their invite link."
              : "will lose access to the dashboard straight away. You can invite them again later."}
          </p>
        </Modal>
      ) : null}
      {toastNode}
    </div>
  );
}

function StatusPill({ status }: { status: Member["status"] }) {
  const s = {
    active: ["Active", "bg-mint-soft text-mint"],
    invited: ["Invite sent", "bg-brass-soft text-brass"],
    disabled: ["Access off", "bg-ink-hover text-muted"],
  }[status];
  return <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${s[1]}`}>{s[0]}</span>;
}

function Stat({ icon: Icon, label, value, tone }: { icon: typeof Users; label: string; value: number | string; tone?: "brass" }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-border bg-ink-raised px-4 py-3">
      <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${tone === "brass" ? "bg-brass-soft text-brass" : "bg-mint-soft text-mint"}`}>
        <Icon className="h-4 w-4" />
      </span>
      <div>
        <p className="text-xl leading-none font-semibold text-foreground tabular-nums">{value}</p>
        <p className="mt-1 text-xs text-muted">{label}</p>
      </div>
    </div>
  );
}

function IconBtn({
  label,
  onClick,
  danger,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  danger?: boolean;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={`rounded-lg p-2 text-muted transition-colors disabled:opacity-50 ${danger ? "hover:bg-danger-soft hover:text-danger" : "hover:bg-ink-hover hover:text-foreground"}`}
    >
      {children}
    </button>
  );
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function InviteModal({ existing, onClose, onInvited }: { existing: string[]; onClose: () => void; onInvited: (m: Member) => void }) {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<Role>("staff");
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const taken = existing.includes(email.trim().toLowerCase());
  const emailError = !EMAIL.test(email.trim()) ? "Enter a valid email address" : taken ? "This person is already on your team" : null;

  async function send() {
    if (emailError) return setTouched(true);
    setBusy(true);
    setError("");
    try {
      const r = await api<{ member: Member }>("/seller/team/invite", { method: "POST", body: { email: email.trim(), name: name.trim(), role } });
      onInvited(r.member);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not send the invite.");
      setBusy(false);
    }
  }

  return (
    <Modal
      title="Invite user"
      subtitle="They’ll get an email with a link to set their password."
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={btnGhost}>
            Cancel
          </button>
          <button type="button" disabled={busy || (touched && Boolean(emailError))} onClick={send} className={btnPrimary}>
            <Send className="h-4 w-4" /> {busy ? "Sending…" : "Send invite"}
          </button>
        </>
      }
    >
      <div className="space-y-4 pb-4">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-foreground">Email *</span>
          <input
            autoFocus
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onBlur={() => setTouched(true)}
            placeholder="name@company.co.uk"
            className={inputCls}
          />
          {touched && emailError ? <span className="mt-1 block text-xs text-danger">{emailError}</span> : null}
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-foreground">Name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Optional" className={inputCls} />
        </label>
        <div>
          <p className="mb-1.5 text-sm font-medium text-foreground">Role *</p>
          <div className="space-y-2" role="radiogroup" aria-label="Role">
            {ROLES.map((r) => {
              const on = role === r;
              return (
                <button
                  key={r}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setRole(r)}
                  className={`flex w-full items-start gap-3 rounded-xl px-3.5 py-3 text-left transition-colors ${on ? "bg-mint-soft" : "bg-ink hover:bg-ink-hover"}`}
                >
                  <span
                    aria-hidden
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${on ? "border-mint bg-mint text-on-accent" : "border-border bg-ink"}`}
                  >
                    {on ? <Check className="h-3 w-3" strokeWidth={3} /> : null}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-foreground">{ROLE_INFO[r].name}</p>
                    <p className="text-xs text-muted">{ROLE_INFO[r].description}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
        {error ? <p className="text-sm text-danger">{error}</p> : null}
      </div>
    </Modal>
  );
}

/* ---------------------------------------------------------------- */

const AREAS: { area: string; owner: boolean; manager: boolean; staff: boolean }[] = [
  { area: "Orders and dispatch", owner: true, manager: true, staff: true },
  { area: "Listings and bulk upload", owner: true, manager: true, staff: true },
  { area: "Returns, inbox and disputes", owner: true, manager: true, staff: true },
  { area: "Performance", owner: true, manager: true, staff: true },
  { area: "Payouts", owner: true, manager: true, staff: false },
  { area: "Bank details (primary seller only)", owner: false, manager: false, staff: false },
  { area: "Settings and email alerts", owner: true, manager: true, staff: false },
  { area: "Team", owner: true, manager: false, staff: false },
];

export function SellerTeamRoles() {
  return (
    <div className="animate-fade-up w-full space-y-6 px-6 py-8 lg:px-10">
      <div>
        <Link href="/team" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back to team
        </Link>
        <header className="mt-3">
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">Roles</h1>
          <p className="mt-1 text-sm text-muted">There are three roles. Pick one for each person when you invite them, and change it any time.</p>
        </header>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {ROLES.map((r) => {
          const n = AREAS.filter((a) => a[r]).length;
          return (
            <section key={r} className="rounded-2xl border border-border bg-ink-raised p-5">
              <div className="flex items-start gap-3">
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${r === "owner" ? "bg-brass-soft text-brass" : "bg-mint-soft text-mint"}`}>
                  {r === "owner" ? <Crown className="h-5 w-5" /> : <ShieldCheck className="h-5 w-5" />}
                </span>
                <div>
                  <h2 className="text-base font-semibold text-foreground">{ROLE_INFO[r].name}</h2>
                  <p className="text-sm text-muted">{ROLE_INFO[r].description}</p>
                </div>
              </div>
              <p className="mt-4 flex justify-between text-[11px] text-muted">
                Areas
                <span className="tabular-nums">
                  {n}/{AREAS.length}
                </span>
              </p>
              <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-ink-hover">
                <span className="block h-full rounded-full bg-mint" style={{ width: `${(n / AREAS.length) * 100}%` }} />
              </span>
            </section>
          );
        })}
      </div>

      <section className="overflow-hidden rounded-2xl border border-border bg-ink-raised">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="border-b border-border bg-ink text-left text-xs text-muted">
                <th className="px-5 py-3 font-medium">Area</th>
                {ROLES.map((r) => (
                  <th key={r} className="px-5 py-3 text-center font-medium">
                    {ROLE_INFO[r].name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {AREAS.map((a) => (
                <tr key={a.area}>
                  <td className="px-5 py-3 text-foreground">{a.area}</td>
                  {ROLES.map((r) => (
                    <td key={r} className="px-5 py-3 text-center">
                      {a[r] ? (
                        <Check className="mx-auto h-4 w-4 text-mint" aria-label="Allowed" />
                      ) : (
                        <Minus className="mx-auto h-4 w-4 text-muted" aria-label="Not allowed" />
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <p className="flex items-center gap-1.5 text-xs text-muted">
        <Info className="h-3.5 w-3.5" /> The primary seller account always has full access.
      </p>
    </div>
  );
}
