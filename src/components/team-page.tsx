"use client";

import Link from "next/link";
import { useState } from "react";
import { Crown, Info, KeyRound, MailCheck, Pencil, Plus, Send, ShieldCheck, Trash2, UserPlus, Users } from "lucide-react";
import { btnDanger, btnGhost, btnPrimary, Checkbox, inputCls, Modal, useToast } from "@/components/team-shared";
import { inviteMember, removeMember, updateMember, useTeam, type Member, type Role } from "@/lib/team-data";

const dayFmt = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const initials = (m: Member) =>
  (m.name || m.email)
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]!.toUpperCase())
    .join("");

export function TeamPageView() {
  const { roles, members } = useTeam();
  const [inviting, setInviting] = useState(false);
  const [editing, setEditing] = useState<Member | null>(null);
  const [removing, setRemoving] = useState<Member | null>(null);
  const [toastNode, toast] = useToast();

  const pending = members.filter((m) => m.status === "invited").length;
  const roleName = (id: string) => roles.find((r) => r.id === id)?.name ?? "Unknown role";

  return (
    <div className="animate-fade-up w-full space-y-6 px-6 py-8 lg:px-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">Team</h1>
          <p className="mt-1 text-sm text-muted">Manage team members and their roles.</p>
        </div>
        <div className="flex items-center gap-2 self-start">
          <Link href="/team/roles" className={`inline-flex items-center gap-2 ${btnGhost} bg-ink-raised`}>
            <KeyRound className="h-4 w-4 text-muted" /> Manage roles
          </Link>
          <button type="button" onClick={() => setInviting(true)} className={`${btnPrimary} shadow-[0_8px_20px_-8px_var(--mint)]`}>
            <Plus className="h-4 w-4" /> Invite user
          </button>
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat icon={Users} label="Members" value={members.filter((m) => m.status === "active").length} />
        <Stat icon={MailCheck} label="Pending invites" value={pending} tone={pending ? "brass" : undefined} />
        <Stat icon={ShieldCheck} label="Roles" value={roles.length} href="/team/roles" />
      </div>

      <section className="overflow-hidden rounded-2xl border border-border bg-ink-raised">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 className="text-base font-semibold text-foreground">Team members</h2>
          <span className="text-xs text-muted tabular-nums">{members.length} total</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-border bg-ink text-left text-xs text-muted">
                <th className="px-5 py-3 font-medium">Member</th>
                <th className="px-3 py-3 font-medium">Roles</th>
                <th className="px-5 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {members.map((m) => (
                <tr key={m.id} className="transition-colors hover:bg-ink-hover/30">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <span
                        className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                          m.status === "invited" ? "border border-dashed border-border text-muted" : "bg-brass-soft text-brass"
                        }`}
                      >
                        {initials(m)}
                        {m.primary && (
                          <span className="absolute -right-1 -bottom-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-ink-raised bg-brass text-on-accent">
                            <Crown className="h-2.5 w-2.5" />
                          </span>
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-foreground">{m.name || m.email}</p>
                        {m.name && <p className="truncate text-muted">{m.email}</p>}
                        <p className="text-xs text-muted">
                          {m.primary
                            ? `Primary seller · Joined ${dayFmt(m.since)}`
                            : m.status === "invited"
                              ? `Invited ${dayFmt(m.since)} · waiting to accept`
                              : `Joined ${dayFmt(m.since)}`}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-4">
                    <div className="flex flex-wrap gap-1.5">
                      {m.primary && <span className="rounded-full bg-brass-soft px-2 py-0.5 text-[11px] font-semibold text-brass">Primary</span>}
                      {m.status === "invited" && <span className="rounded-full bg-ink-hover px-2 py-0.5 text-[11px] font-semibold text-muted">Invite sent</span>}
                      {m.roleIds.map((id) => (
                        <span key={id} className="rounded-full bg-mint-soft px-2 py-0.5 text-[11px] font-semibold text-mint">
                          {roleName(id)}
                        </span>
                      ))}
                      {!m.primary && m.roleIds.length === 0 && <span className="text-xs text-danger">No role, so no access</span>}
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    {m.primary ? (
                      <p className="text-right text-xs text-muted" title="The primary seller always has full access">
                        Always full access
                      </p>
                    ) : (
                      <div className="flex justify-end gap-1">
                        {m.status === "invited" && (
                          <IconBtn label="Resend invite" onClick={() => toast(`Invite resent to ${m.email}`)}>
                            <Send className="h-4 w-4" />
                          </IconBtn>
                        )}
                        <IconBtn label="Edit roles" onClick={() => setEditing(m)}>
                          <Pencil className="h-4 w-4" />
                        </IconBtn>
                        <IconBtn label={m.status === "invited" ? "Cancel invite" : "Remove member"} danger onClick={() => setRemoving(m)}>
                          <Trash2 className="h-4 w-4" />
                        </IconBtn>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {members.length === 1 && (
          <button
            type="button"
            onClick={() => setInviting(true)}
            className="flex w-full items-center justify-center gap-2 border-t border-dashed border-border px-5 py-4 text-sm text-muted transition-colors hover:bg-ink-hover/40 hover:text-mint"
          >
            <UserPlus className="h-4 w-4" /> Invite your first teammate
          </button>
        )}
      </section>

      <div className="flex items-start gap-3 rounded-2xl border border-mint/30 bg-mint-soft/40 px-5 py-4">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-mint" />
        <div>
          <p className="text-sm font-semibold text-foreground">How invites work</p>
          <p className="mt-0.5 text-sm text-muted">
            When you invite someone, they receive an email with a magic login link. After clicking the link, they can set up a password for future logins or continue
            using magic links.
          </p>
        </div>
      </div>

      {inviting && (
        <MemberModal
          roles={roles}
          existing={members.map((m) => m.email.toLowerCase())}
          onClose={() => setInviting(false)}
          onSave={(v) => {
            inviteMember(v);
            setInviting(false);
            toast(`Invite sent to ${v.email}`);
          }}
        />
      )}
      {editing && (
        <MemberModal
          member={editing}
          roles={roles}
          existing={[]}
          onClose={() => setEditing(null)}
          onSave={(v) => {
            updateMember(editing.id, { roleIds: v.roleIds, name: v.name });
            setEditing(null);
            toast("Roles updated");
          }}
        />
      )}
      {removing && (
        <Modal
          title={removing.status === "invited" ? "Cancel invite?" : "Remove team member?"}
          onClose={() => setRemoving(null)}
          width="max-w-md"
          footer={
            <>
              <button type="button" onClick={() => setRemoving(null)} className={btnGhost}>
                Keep
              </button>
              <button
                type="button"
                onClick={() => {
                  removeMember(removing.id);
                  toast(removing.status === "invited" ? "Invite cancelled" : `${removing.name || removing.email} removed`);
                  setRemoving(null);
                }}
                className={btnDanger}
              >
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
      )}
      {toastNode}
    </div>
  );
}

function Stat({ icon: Icon, label, value, tone, href }: { icon: typeof Users; label: string; value: number; tone?: "brass"; href?: string }) {
  const body = (
    <>
      <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${tone === "brass" ? "bg-brass-soft text-brass" : "bg-mint-soft text-mint"}`}>
        <Icon className="h-4 w-4" />
      </span>
      <div>
        <p className="text-xl leading-none font-semibold text-foreground tabular-nums">{value}</p>
        <p className="mt-1 text-xs text-muted">{label}</p>
      </div>
    </>
  );
  const cls = "flex items-center gap-3 rounded-2xl border border-border bg-ink-raised px-4 py-3";
  return href ? (
    <Link href={href} className={`${cls} transition-colors hover:bg-ink-hover/40`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

function IconBtn({ label, onClick, danger, children }: { label: string; onClick: () => void; danger?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`rounded-lg p-2 text-muted transition-colors ${danger ? "hover:bg-danger-soft hover:text-danger" : "hover:bg-ink-hover hover:text-foreground"}`}
    >
      {children}
    </button>
  );
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function MemberModal({
  member,
  roles,
  existing,
  onClose,
  onSave,
}: {
  member?: Member;
  roles: Role[];
  existing: string[];
  onClose: () => void;
  onSave: (v: { name: string; email: string; roleIds: string[] }) => void;
}) {
  const [email, setEmail] = useState(member?.email ?? "");
  const [name, setName] = useState(member?.name ?? "");
  const [roleIds, setRoleIds] = useState<string[]>(member?.roleIds ?? ["view"]);
  const [touched, setTouched] = useState(false);

  const taken = !member && existing.includes(email.trim().toLowerCase());
  const emailError = !EMAIL.test(email.trim()) ? "Enter a valid email address" : taken ? "This person is already on your team" : null;
  const valid = !emailError && roleIds.length > 0;
  const toggle = (id: string) => setRoleIds((r) => (r.includes(id) ? r.filter((x) => x !== id) : [...r, id]));

  return (
    <Modal
      title={member ? "Edit member" : "Invite user"}
      subtitle={member ? member.email : "They’ll get an email with a magic login link."}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={btnGhost}>
            Cancel
          </button>
          <button
            type="button"
            disabled={!valid}
            onClick={() => (valid ? onSave({ email: email.trim(), name: name.trim(), roleIds }) : setTouched(true))}
            className={btnPrimary}
          >
            {member ? "Save" : (
              <>
                <Send className="h-4 w-4" /> Send invite
              </>
            )}
          </button>
        </>
      }
    >
      <div className="space-y-4 pb-4">
        {!member && (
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
            {touched && emailError && <span className="mt-1 block text-xs text-danger">{emailError}</span>}
          </label>
        )}
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-foreground">Name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Optional" className={inputCls} />
        </label>
        <div>
          <p className="mb-1.5 flex items-center justify-between text-sm font-medium text-foreground">
            Roles *
            <Link href="/team/roles" className="text-xs font-normal text-mint hover:underline">
              Manage roles
            </Link>
          </p>
          <div className="space-y-2">
            {roles.map((r) => {
              const on = roleIds.includes(r.id);
              return (
                <button
                  key={r.id}
                  type="button"
                  role="checkbox"
                  aria-checked={on}
                  onClick={() => toggle(r.id)}
                  className={`flex w-full items-start gap-3 rounded-xl px-3.5 py-3 text-left transition-colors ${
                    on ? "bg-mint-soft" : "bg-ink hover:bg-ink-hover"
                  }`}
                >
                  <span className="mt-0.5">
                    <Checkbox checked={on} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-foreground">{r.name}</p>
                    <p className="text-xs text-muted">{r.description || "No description"}</p>
                  </div>
                  <span className="shrink-0 text-xs text-muted tabular-nums">{r.permissions.length} permissions</span>
                </button>
              );
            })}
          </div>
          {roleIds.length === 0 && <p className="mt-1.5 text-xs text-danger">Pick at least one role.</p>}
        </div>
      </div>
    </Modal>
  );
}
