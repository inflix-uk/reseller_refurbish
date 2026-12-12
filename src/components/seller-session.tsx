"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { api, getToken, setToken, SESSION_ENDED, type Seller } from "@/lib/api";

type Session = {
  seller: Seller | null;
  setSeller: (s: Seller) => void;
  signOut: () => void;
};

const SessionContext = createContext<Session>({ seller: null, setSeller: () => {}, signOut: () => {} });

export const useSeller = () => useContext(SessionContext);

/**
 * Wraps the dashboard: no token or a rejected token sends the seller to
 * /login. The seller's profile is loaded once and shared.
 */
export function SellerSession({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [seller, setSeller] = useState<Seller | null>(null);

  const signOut = useCallback(() => {
    setToken(null);
    setSeller(null);
    router.replace("/login");
  }, [router]);

  useEffect(() => {
    if (!getToken()) {
      router.replace("/login");
      return;
    }
    let live = true;
    api<{ seller: Seller }>("/seller/me")
      .then((r) => live && setSeller(r.seller))
      .catch(() => live && router.replace("/login"));
    const ended = () => router.replace("/login?ended=1");
    window.addEventListener(SESSION_ENDED, ended);
    return () => {
      live = false;
      window.removeEventListener(SESSION_ENDED, ended);
    };
  }, [router]);

  if (!seller) {
    return (
      <div className="flex h-dvh w-full items-center justify-center bg-background text-muted">
        <Loader2 className="h-5 w-5 animate-spin" aria-label="Loading" />
      </div>
    );
  }

  return <SessionContext.Provider value={{ seller, setSeller, signOut }}>{children}</SessionContext.Provider>;
}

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
