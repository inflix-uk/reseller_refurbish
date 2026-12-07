"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeft, Lock, Pencil, Plus, Search, ShieldCheck, Trash2, Users, X } from "lucide-react";
import { btnDanger, btnGhost, btnPrimary, Checkbox, inputCls, Modal, useToast } from "@/components/team-shared";
import { deleteRole, PERMISSION_GROUPS, PERMISSIONS, permissionLabel, saveRole, useTeam, type Role } from "@/lib/team-data";

export function RolesPageView() {
  const { roles, members } = useTeam();
  const [editing, setEditing] = useState<Role | "new" | null>(null);
  const [deleting, setDeleting] = useState<Role | null>(null);
  const [toastNode, toast] = useToast();

  const usersOf = (id: string) => members.filter((m) => m.roleIds.includes(id)).length;

  return (
    <div className="animate-fade-up w-full space-y-6 px-6 py-8 lg:px-10">
      <div>
        <Link href="/team" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back to team
        </Link>
        <header className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-foreground">Roles</h1>
            <p className="mt-1 text-sm text-muted">Manage the roles you can assign to team members.</p>
          </div>
          <button type="button" onClick={() => setEditing("new")} className={`${btnPrimary} self-start shadow-[0_8px_20px_-8px_var(--mint)]`}>
            <Plus className="h-4 w-4" /> Create role
          </button>
        </header>
      </div>

      <div className="space-y-4">
        {roles.map((r) => {
          const n = usersOf(r.id);
          const pct = (r.permissions.length / PERMISSIONS.length) * 100;
          return (
            <section key={r.id} className="rounded-2xl border border-border bg-ink-raised p-5">
              <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div className="flex items-start gap-3">
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${r.system ? "bg-mint-soft text-mint" : "bg-brass-soft text-brass"}`}>
                    <ShieldCheck className="h-5 w-5" />
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold text-foreground">{r.name}</h2>
                      {r.system ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-ink-hover px-2 py-0.5 text-[11px] font-medium text-muted">
                          <Lock className="h-3 w-3" /> System
                        </span>
                      ) : (
                        <span className="rounded-full bg-brass-soft px-2 py-0.5 text-[11px] font-medium text-brass">Custom</span>
                      )}
                    </div>
                    <p className="text-sm text-muted">{r.description || "No description"}</p>
                    <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-muted">
                      <Users className="h-3.5 w-3.5" /> {n} {n === 1 ? "user" : "users"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-40">
                    <p className="flex justify-between text-[11px] text-muted">
                      Permissions
                      <span className="tabular-nums">
                        {r.permissions.length}/{PERMISSIONS.length}
                      </span>
                    </p>
                    <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-ink-hover">
                      <span className="block h-full rounded-full bg-mint" style={{ width: `${pct}%` }} />
                    </span>
                  </div>
                  <button type="button" onClick={() => setEditing(r)} className={`inline-flex items-center gap-1.5 ${btnGhost}`}>
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </button>
                  {!r.system && (
                    <button
                      type="button"
                      onClick={() => setDeleting(r)}
                      aria-label={`Delete ${r.name}`}
                      className="rounded-lg p-2 text-muted transition-colors hover:bg-danger-soft hover:text-danger"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {r.permissions.length === 0 ? (
                  <span className="text-xs text-muted">No permissions</span>
                ) : (
                  PERMISSIONS.filter((p) => r.permissions.includes(p.id)).map((p) => (
                    <span key={p.id} className="rounded-full border border-border bg-ink px-2.5 py-1 text-xs text-foreground" title={p.description}>
                      {p.label}
                    </span>
                  ))
                )}
              </div>
            </section>
          );
        })}
      </div>

      {editing && (
        <RoleModal
          role={editing === "new" ? null : editing}
          names={roles.filter((r) => editing === "new" || r.id !== editing.id).map((r) => r.name.toLowerCase())}
          onClose={() => setEditing(null)}
          onSave={(v) => {
            saveRole(v);
            toast(editing === "new" ? `Role “${v.name}” created` : "Role saved");
            setEditing(null);
          }}
        />
      )}
      {deleting && (
        <Modal
          title="Delete role?"
          width="max-w-md"
          onClose={() => setDeleting(null)}
          footer={
            <>
              <button type="button" onClick={() => setDeleting(null)} className={btnGhost}>
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteRole(deleting.id);
                  toast(`Role “${deleting.name}” deleted`);
                  setDeleting(null);
                }}
                className={btnDanger}
              >
                <Trash2 className="h-4 w-4" /> Delete role
              </button>
            </>
          }
        >
          <p className="pb-4 text-sm text-muted">
            <b className="text-foreground">{deleting.name}</b> will be removed
            {usersOf(deleting.id) ? ` from ${usersOf(deleting.id)} ${usersOf(deleting.id) === 1 ? "member" : "members"}` : ""}. This can’t be undone.
          </p>
        </Modal>
      )}
      {toastNode}
    </div>
  );
}

function RoleModal({
  role,
  names,
  onClose,
  onSave,
}: {
  role: Role | null;
  names: string[];
  onClose: () => void;
  onSave: (v: { id?: string; name: string; description: string; permissions: string[] }) => void;
}) {
  const [name, setName] = useState(role?.name ?? "");
  const [description, setDescription] = useState(role?.description ?? "");
  const [perms, setPerms] = useState<string[]>(role?.permissions ?? []);
  const [query, setQuery] = useState("");

  const nameError = !name.trim() ? "Give the role a name" : names.includes(name.trim().toLowerCase()) ? "A role with this name already exists" : null;
  const valid = !nameError;

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PERMISSION_GROUPS.map((g) => ({
      group: g,
      items: PERMISSIONS.filter((p) => p.group === g && (!q || `${p.label} ${p.description} ${g}`.toLowerCase().includes(q))),
    })).filter((g) => g.items.length);
  }, [query]);

  const toggle = (id: string) => setPerms((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const toggleGroup = (ids: string[]) =>
    setPerms((p) => (ids.every((id) => p.includes(id)) ? p.filter((x) => !ids.includes(x)) : [...new Set([...p, ...ids])]));

  return (
    <Modal
      title={role ? "Edit role" : "Create role"}
      onClose={onClose}
      width="max-w-2xl"
      footer={
        <>
          <span className="mr-auto text-xs text-muted tabular-nums">
            {perms.length} of {PERMISSIONS.length} permissions
          </span>
          <button type="button" onClick={onClose} className={btnGhost}>
            Cancel
          </button>
          <button
            type="button"
            disabled={!valid}
            onClick={() => valid && onSave({ id: role?.id, name: name.trim(), description: description.trim(), permissions: perms })}
            className={btnPrimary}
          >
            Save
          </button>
        </>
      }
    >
      <div className="space-y-4 pb-4">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-foreground">Role name *</span>
          <input
            autoFocus={!role}
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={role?.system}
            placeholder="e.g. Warehouse staff"
            className={inputCls}
          />
          {role?.system ? (
            <span className="mt-1.5 flex items-center gap-1.5 text-xs text-muted">
              <Lock className="h-3 w-3" /> System role names cannot be changed.
            </span>
          ) : (
            name && nameError && <span className="mt-1.5 block text-xs text-danger">{nameError}</span>
          )}
        </label>

        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-foreground">Description</span>
          <textarea
            autoFocus={!!role}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            placeholder="What this role is for…"
            className={`${inputCls} resize-none`}
          />
        </label>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-3">
            <span className="text-sm font-medium text-foreground">Permissions</span>
            <div className="flex items-center gap-3 text-xs">
              <button type="button" onClick={() => setPerms(PERMISSIONS.map((p) => p.id))} className="font-medium text-mint hover:underline">
                Select all
              </button>
              <button type="button" onClick={() => setPerms([])} className="text-muted hover:text-foreground">
                Clear
              </button>
            </div>
          </div>
          <div className="overflow-hidden rounded-xl border border-border bg-ink">
            <label className="flex items-center gap-2 border-b border-border px-3 py-2 text-sm text-muted">
              <Search className="h-4 w-4" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter permissions"
                className="w-full bg-transparent text-foreground outline-none placeholder:text-muted"
              />
              {query && (
                <button type="button" onClick={() => setQuery("")} aria-label="Clear filter" className="hover:text-foreground">
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </label>
            <div className="max-h-[42vh] overflow-y-auto px-2 py-2">
              {groups.length === 0 && <p className="px-2 py-6 text-center text-sm text-muted">No permissions match</p>}
              {groups.map(({ group, items }) => {
                const ids = items.map((p) => p.id);
                const all = ids.every((id) => perms.includes(id));
                const some = !all && ids.some((id) => perms.includes(id));
                return (
                  <div key={group} className="mb-2 last:mb-0">
                    <button
                      type="button"
                      onClick={() => toggleGroup(ids)}
                      className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs font-semibold tracking-wide text-muted uppercase hover:text-foreground"
                    >
                      <Checkbox checked={all} indeterminate={some} />
                      {group}
                    </button>
                    {items.map((p) => {
                      const on = perms.includes(p.id);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          role="checkbox"
                          aria-checked={on}
                          onClick={() => toggle(p.id)}
                          className={`flex w-full items-start gap-3 rounded-lg py-2 pr-2 pl-7 text-left transition-colors ${on ? "bg-mint-soft/60" : "hover:bg-ink-hover"}`}
                        >
                          <span className="mt-0.5">
                            <Checkbox checked={on} />
                          </span>
                          <span>
                            <span className="block text-sm font-medium text-foreground">{p.label}</span>
                            <span className="block text-xs leading-relaxed text-muted">{p.description}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
          {perms.length > 0 && (
            <p className="mt-2 line-clamp-2 text-xs text-muted">Selected: {PERMISSIONS.filter((p) => perms.includes(p.id)).map((p) => permissionLabel(p.id)).join(", ")}</p>
          )}
        </div>
      </div>
    </Modal>
  );
}
