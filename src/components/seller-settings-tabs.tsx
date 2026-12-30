"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/settings/general", label: "General" },
  { href: "/settings/verification", label: "Verification" },
  { href: "/settings/store", label: "Store profile" },
];

/** Tabs across the settings pages. */
export function SettingsTabs() {
  const path = usePathname();
  return (
    <nav aria-label="Settings sections" className="flex max-w-3xl gap-1 border-b border-border">
      {TABS.map((t) => {
        const on = path === t.href;
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={on ? "page" : undefined}
            className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium transition-colors ${
              on ? "border-mint text-foreground" : "border-transparent text-muted hover:text-foreground"
            }`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
