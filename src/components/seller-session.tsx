"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { api, ApiError, getToken, setToken, SESSION_ENDED, type Seller } from "@/lib/api";

export type SellerRole = "owner" | "manager" | "staff";
export type SellerMember = { id: string; email: string; name: string; role: SellerRole };
/** What the signed-in person may see. The API enforces the same rules. */
export type SellerPermissions = { payouts: boolean; bank: boolean; team: boolean; settings: boolean };

const OWNER: SellerPermissions = { payouts: true, bank: true, team: true, settings: true };

type Session = {
  seller: Seller | null;
  setSeller: (s: Seller) => void;
  signOut: () => void;
  /** "owner" for the seller account itself; team members have their own role. */
  role: SellerRole;
  member: SellerMember | null;
  permissions: SellerPermissions;
};

const SessionContext = createContext<Session>({
  seller: null,
  setSeller: () => {},
  signOut: () => {},
  role: "owner",
  member: null,
  permissions: OWNER,
});

export const useSeller = () => useContext(SessionContext);

type AccountResponse = { seller: Seller; member: SellerMember | null; role: SellerRole; permissions: SellerPermissions };

/**
 * Wraps the dashboard: no token or a rejected token sends the seller to
 * /login. The seller's profile, and the team member's role when a member is
 * signed in, are loaded once and shared.
 */
export function SellerSession({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [account, setAccount] = useState<AccountResponse | null>(null);
  // Set when the server can't be reached (backend restarting, 5xx): show a
  // retry screen instead of signing the seller out.
  const [offline, setOffline] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const signOut = useCallback(() => {
    setToken(null);
    setAccount(null);
    router.replace("/login");
  }, [router]);

  const setSeller = useCallback((s: Seller) => setAccount((a) => (a ? { ...a, seller: s } : a)), []);

  useEffect(() => {
    if (!getToken()) {
      router.replace("/login");
      return;
    }
    let live = true;
    let timer: number | undefined;
    // Only a rejected token (401/403, which api() already clears) ends the
    // session. Network errors and 5xx are retried a few times, then shown.
    const load = (tries: number) => {
      api<AccountResponse>("/seller/account")
        .then((r) => {
          if (!live) return;
          setOffline(false);
          setAccount(r);
        })
        .catch((e) => {
          if (!live) return;
          const status = e instanceof ApiError ? e.status : 0;
          if (status === 401 || status === 403) {
            router.replace("/login?ended=1");
            return;
          }
          if (tries < 3) timer = window.setTimeout(() => load(tries + 1), 800 * 2 ** tries);
          else setOffline(true);
        });
    };
    load(0);
    const ended = () => router.replace("/login?ended=1");
    window.addEventListener(SESSION_ENDED, ended);
    return () => {
      live = false;
      window.clearTimeout(timer);
      window.removeEventListener(SESSION_ENDED, ended);
    };
  }, [router, attempt]);

  if (!account && offline) {
    return (
      <div className="flex h-dvh w-full flex-col items-center justify-center gap-3 bg-background px-6 text-center">
        <p className="text-sm text-foreground">Can&apos;t reach Refurb Market right now.</p>
        <p className="text-xs text-muted">Your session is still open. Check your connection and try again.</p>
        <button
          type="button"
          onClick={() => {
            setOffline(false);
            setAttempt((n) => n + 1);
          }}
          className="mt-1 rounded-lg bg-mint px-3.5 py-2 text-sm font-medium text-on-accent hover:bg-mint/90"
        >
          Try again
        </button>
      </div>
    );
  }

  if (!account) {
    return (
      <div className="flex h-dvh w-full items-center justify-center bg-background text-muted">
        <Loader2 className="h-5 w-5 animate-spin" aria-label="Loading" />
      </div>
    );
  }

  return (
    <SessionContext.Provider
      value={{
        seller: account.seller,
        setSeller,
        signOut,
        role: account.role,
        member: account.member,
        permissions: account.permissions || OWNER,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export const ROLE_LABEL: Record<SellerRole, string> = { owner: "Owner", manager: "Manager", staff: "Staff" };

export const sellerName = (s: Seller | null) =>
  s ? [s.firstName, s.lastName].filter(Boolean).join(" ") || s.email : "";

export const sellerInitials = (s: Seller | null) => {
  const n = sellerName(s);
  return (
    n
      .split(/\s+/)
      .map((p) => p[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "S"
  );
};
