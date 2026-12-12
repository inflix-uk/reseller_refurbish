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
import { sellerInitials, sellerName, useSeller } from "@/components/seller-session";

type NavLinkProps = { href: string; label: string; icon: LucideIcon };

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
  const path = pathname.startsWith("/boost/") ? "/adboost" : pathname;
  const active = path === props.href || (props.href !== "/" && path.startsWith(`${props.href}/`));
  return <NavLinkView {...props} active={active} />;
}

function NavLinkView({ href, label, icon: Icon, active }: NavLinkProps & { active: boolean }) {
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
    </Link>
  );
}

export function Sidebar() {
  const { theme, setTheme } = useTheme();
  const { seller, signOut } = useSeller();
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
        {mainNav.map((item) => (
          <NavLink key={item.href} {...item} />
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
                {sellerName(seller)}
              </p>
              <p className="mt-0.5 text-xs text-muted">{seller?.email}</p>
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
              <Link
                href="/team"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm text-muted transition-colors hover:bg-ink-hover hover:text-foreground"
              >
                <Users className="h-4 w-4" />
                Manage Team
              </Link>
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
            {sellerInitials(seller)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-foreground">
              {sellerName(seller)}
            </p>
            <p className="truncate text-xs text-muted">Seller</p>
          </div>
          <ChevronsUpDown className="h-4 w-4 shrink-0 text-muted" />
        </button>
      </div>
    </aside>
  );
}
