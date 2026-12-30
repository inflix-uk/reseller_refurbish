"use client";

import Link from "next/link";
import { Suspense, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  ChevronsUpDown,
  LogOut,
  Moon,
  Settings,
  Sun,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useTheme } from "@/components/theme-provider";
import { SidebarSearch } from "@/components/command-palette";
import { growNav, mainNav } from "@/lib/nav";
import { ROLE_LABEL, sellerInitials, sellerName, useSeller } from "@/components/seller-session";
import { api, COUNTS_CHANGED } from "@/lib/api";

type Badge = { count: number; tone: "mint" | "danger" };
type OpsCounts = {
  returns: { open: number; unread: number; overdue: number };
  disputes: { open: number; unread: number };
  inbox: { unread: number };
  issues: { unread: number };
};

/** Menu badges from the seller's open returns, disputes and unread messages. */
function useMenuBadges(): Record<string, Badge> {
  const pathname = usePathname();
  const [counts, setCounts] = useState<OpsCounts | null>(null);
  useEffect(() => {
    let alive = true;
    const load = () =>
      api<OpsCounts>("/seller/ops/counts")
        .then((c) => alive && setCounts(c))
        .catch(() => {});
    load();
    const t = window.setInterval(load, 60_000);
    window.addEventListener(COUNTS_CHANGED, load);
    return () => {
      alive = false;
      window.clearInterval(t);
      window.removeEventListener(COUNTS_CHANGED, load);
    };
  }, [pathname]);
  if (!counts) return {};
  const out: Record<string, Badge> = {};
  const add = (href: string, count: number, tone: Badge["tone"]) => {
    if (count > 0) out[href] = { count, tone };
  };
  add("/returns", counts.returns.overdue || counts.returns.open, counts.returns.overdue ? "danger" : "mint");
  add("/disputes", counts.disputes.unread || counts.disputes.open, counts.disputes.unread ? "danger" : "mint");
  add("/inbox", counts.inbox.unread, "mint");
  add("/report-issues", counts.issues.unread, "mint");
  return out;
}

type NavLinkProps = { href: string; label: string; icon: LucideIcon; badge?: Badge };

/**
 * The URL is only known at runtime on dynamic routes (e.g. /inbox/[id]), so the
 * part that reads it sits in Suspense: the link prerenders unhighlighted and
 * the active state streams in.
 */
function NavLink(props: NavLinkProps) {
  return (
    <Suspense fallback={<NavLinkView {...props} active={false} />}>
      <ActiveNavLink {...props} />
    </Suspense>
  );
}

function ActiveNavLink(props: NavLinkProps) {
  const pathname = usePathname();
  // Sub-pages keep their parent highlighted; /boost/* belongs to AdBoost.
  const path = pathname === "/boost" || pathname.startsWith("/boost/") ? "/adboost" : pathname;
  const active = path === props.href || (props.href !== "/" && path.startsWith(`${props.href}/`));
  return <NavLinkView {...props} active={active} />;
}

function NavLinkView({ href, label, icon: Icon, badge, active }: NavLinkProps & { active: boolean }) {
  return (
    <Link
      href={href}
      className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
        active
          ? "bg-mint-soft text-mint"
          : "text-muted hover:bg-ink-hover hover:text-foreground"
      }`}
    >
      <Icon className="h-4 w-4 shrink-0" />
      <span className="truncate">{label}</span>
      {badge ? (
        <span
          className={`ml-auto min-w-5 rounded-full px-1.5 text-center text-[11px] leading-5 font-semibold ${
            badge.tone === "danger" ? "bg-danger/15 text-danger" : "bg-mint-soft text-mint"
          }`}
        >
          {badge.count > 99 ? "99+" : badge.count}
        </span>
      ) : null}
    </Link>
  );
}

export function Sidebar() {
  const { theme, setTheme } = useTheme();
  const { seller, signOut, permissions, member, role } = useSeller();
  // A team member sees their own name; the account owner sees the seller's.
  const userName = member ? member.name || member.email : sellerName(seller);
  const userEmail = member ? member.email : seller?.email;
  const userInitials = member
    ? (member.name || member.email).split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase()
    : sellerInitials(seller);
  const badges = useMenuBadges();
  const mainItems = mainNav.filter((item) => item.href !== "/payouts" || permissions.payouts);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;

    function onPointerDown(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  return (
    <aside className="sidebar-panel flex h-dvh w-64 shrink-0 flex-col overflow-hidden border-r border-border bg-ink-raised">
      <div className="flex items-center gap-3 px-4 py-5">
        <div data-sidebar-logo className="flex h-9 w-9 items-center justify-center rounded-full bg-mint text-sm font-semibold text-on-accent">
          RM
        </div>
        <div>
          <p className="text-sm font-semibold text-foreground">Seller Dashboard</p>
          <p className="text-xs text-muted">{seller?.company}</p>
        </div>
      </div>

      <div className="px-3 pb-3">
        <SidebarSearch />
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-2 pb-2">
        {mainItems.map((item) => (
          <NavLink key={item.href} {...item} badge={badges[item.href]} />
        ))}
      </nav>

      {growNav.length > 0 ? (
        <div className="mt-auto shrink-0 border-t border-border px-2 pt-3 pb-1">
          <p className="px-3 pb-2 text-[11px] font-medium tracking-wide text-muted uppercase">
            Grow
          </p>
          <div className="space-y-0.5">
            {growNav.map((item) => (
              <NavLink key={item.href} {...item} />
            ))}
          </div>
        </div>
      ) : null}

      <div className="relative shrink-0 border-t border-border p-3" ref={menuRef}>
        {menuOpen ? (
          <div className="absolute bottom-[calc(100%-4px)] left-3 z-50 w-56 overflow-hidden rounded-xl border border-border bg-ink-raised shadow-[0_16px_40px_rgba(0,0,0,0.45)]">
            <div className="border-b border-border px-3 py-3">
              <p className="text-sm font-semibold text-foreground">
                {userName}
              </p>
              <p className="mt-0.5 text-xs text-muted">{userEmail}</p>
              <p className="text-xs text-muted">{seller?.company}</p>
            </div>
            <div className="p-1.5">
              <button
                type="button"
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-sm text-muted transition-colors hover:bg-ink-hover hover:text-foreground"
              >
                {theme === "dark" ? (
                  <Sun className="h-4 w-4" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
                {theme === "dark" ? "Light mode" : "Dark mode"}
              </button>
              {permissions.team ? (
                <Link
                  href="/team"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm text-muted transition-colors hover:bg-ink-hover hover:text-foreground"
                >
                  <Users className="h-4 w-4" />
                  Manage Team
                </Link>
              ) : null}
              <Link
                href="/settings/general"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm text-muted transition-colors hover:bg-ink-hover hover:text-foreground"
              >
                <Settings className="h-4 w-4" />
                Settings
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  signOut();
                }}
                className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-sm text-danger transition-colors hover:bg-danger-soft"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          </div>
        ) : null}

        <button
          type="button"
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          onClick={() => setMenuOpen((open) => !open)}
          className={`flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-ink-hover ${
            menuOpen ? "bg-ink-hover" : ""
          }`}
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brass-soft text-xs font-semibold text-brass">
            {userInitials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-foreground">
              {userName}
            </p>
            <p className="truncate text-xs text-muted">{member ? ROLE_LABEL[role] : "Seller"}</p>
          </div>
          <ChevronsUpDown className="h-4 w-4 shrink-0 text-muted" />
        </button>
      </div>
    </aside>
  );
}
