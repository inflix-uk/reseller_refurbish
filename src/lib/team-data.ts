"use client";

import { useSyncExternalStore } from "react";
import { sellerProfile } from "@/lib/nav";

export type Permission = { id: string; label: string; description: string; group: string };

export const PERMISSIONS: Permission[] = [
  { group: "Developers", id: "api_keys", label: "Manage API keys", description: "Create, list and revoke the company's API keys" },
  { group: "Developers", id: "sandbox", label: "Manage sandbox", description: "Provision, reset and destroy the company's sandbox environment" },
  { group: "Finance", id: "view_payouts", label: "View payouts", description: "View financial transactions and ledger entries" },
  {
    group: "Finance",
    id: "manage_payouts_api",
    label: "Manage payouts (API)",
    description:
      "Through the Seller API: change the payout schedule, and request or cancel a payout. Needs View Ledger too. In the dashboard these use Manage Settings.",
  },
  { group: "Integrations", id: "integrations", label: "Manage integrations", description: "Connect/disconnect couriers and push orders (Royal Mail, ShipStation)" },
  { group: "Listings", id: "edit_listings", label: "Edit listings", description: "Create, edit, and manage listings" },
  { group: "Listings", id: "view_listings", label: "View listings", description: "View listings and inventory" },
  { group: "Listings", id: "create_products", label: "Create products", description: "Create new catalogue products and edit your pending products" },
  {
    group: "Orders",
    id: "decide_disputes_api",
    label: "Decide disputes (API)",
    description:
      "Through the Seller API: Accept or Challenge a dispute case; both are final. Needs View Disputes too. In the dashboard this uses Refund Orders.",
  },
  {
    group: "Orders",
    id: "respond_disputes_api",
    label: "Respond to disputes (API)",
    description:
      "Through the Seller API: save evidence answers and upload evidence files. Needs View Disputes too. In the dashboard this uses Refund Orders.",
  },
  {
    group: "Orders",
    id: "view_disputes_api",
    label: "View disputes (API)",
    description: "Through the Seller API: read your dispute cases, their evidence checklists, files and timelines. In the dashboard this uses View Orders.",
  },
  { group: "Orders", id: "cancellations", label: "Manage cancellations", description: "Accept or reject customer cancellation requests" },
  { group: "Orders", id: "refund_orders", label: "Refund orders", description: "Issue seller-initiated refunds on own orders" },
  { group: "Orders", id: "view_orders", label: "View orders", description: "View orders and order details" },
  {
    group: "Settings",
    id: "settings",
    label: "Manage settings",
    description: "Edit company profile, returns address, holiday mode, notification preferences, brands and onboarding details",
  },
  { group: "Shipping", id: "shipments", label: "Create shipments", description: "Create and manage shipments via ShipStation" },
  { group: "Team", id: "team", label: "Manage team and roles", description: "Invite and remove team members, assign roles, and manage the company's custom roles" },
  { group: "Webhooks", id: "webhooks", label: "Manage webhooks", description: "Create, update, and delete webhook endpoints and view their deliveries" },
];

export const PERMISSION_GROUPS = [...new Set(PERMISSIONS.map((p) => p.group))];
export const permissionLabel = (id: string) => PERMISSIONS.find((p) => p.id === id)?.label ?? id;

export type Role = { id: string; name: string; description: string; system: boolean; permissions: string[] };
export type Member = {
  id: string;
  name: string;
  email: string;
  roleIds: string[];
  primary?: boolean;
  status: "active" | "invited";
  /** Joined date for active members, invite date for pending ones. */
  since: Date;
};

const SEED_ROLES: Role[] = [
  { id: "full", name: "Full Access", description: "Full access to all features", system: true, permissions: PERMISSIONS.map((p) => p.id) },
  { id: "view", name: "View Only", description: "Read-only access to orders and listings", system: true, permissions: ["view_listings", "view_orders"] },
  {
    id: "warehouse",
    name: "Warehouse Manager",
    description: "Order viewing and shipment management",
    system: true,
    permissions: ["view_listings", "view_orders", "shipments"],
  },
];

const SEED_MEMBERS: Member[] = [
  { id: "m1", name: sellerProfile.name, email: sellerProfile.email, roleIds: ["full"], primary: true, status: "active", since: new Date(2026, 4, 22) },
];

/* ---------- shared in-memory store ---------- */

type State = { roles: Role[]; members: Member[] };
const SEED: State = { roles: SEED_ROLES, members: SEED_MEMBERS };
let state: State = SEED;
const listeners = new Set<() => void>();
const set = (next: State) => {
  state = next;
  listeners.forEach((l) => l());
};
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};

export function useTeam() {
  return useSyncExternalStore(subscribe, () => state, () => SEED);
}

let seq = 1;
export function saveRole(r: Omit<Role, "id" | "system"> & { id?: string }) {
  if (r.id) {
    set({ ...state, roles: state.roles.map((x) => (x.id === r.id ? { ...x, ...r, name: x.system ? x.name : r.name } : x)) });
    return r.id;
  }
  const id = `custom-${seq++}`;
  set({ ...state, roles: [...state.roles, { ...r, id, system: false }] });
  return id;
}

export function deleteRole(id: string) {
  set({
    roles: state.roles.filter((r) => r.id !== id),
    members: state.members.map((m) => ({ ...m, roleIds: m.roleIds.filter((x) => x !== id) })),
  });
}

export function inviteMember(m: Pick<Member, "name" | "email" | "roleIds">) {
  set({ ...state, members: [...state.members, { ...m, id: `m${Date.now()}`, status: "invited", since: new Date() }] });
}

export function updateMember(id: string, patch: Partial<Member>) {
  set({ ...state, members: state.members.map((m) => (m.id === id ? { ...m, ...patch } : m)) });
}

export function removeMember(id: string) {
  set({ ...state, members: state.members.filter((m) => m.id !== id) });
}
