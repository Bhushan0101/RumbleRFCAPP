"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/portal/club", label: "Overview" },
  { href: "/portal/club/manage", label: "Club Management" },
  { href: "/portal/club/coach", label: "Coach Profile" },
  { href: "/portal/club/gallery", label: "Gallery" },
  { href: "/portal/club/classes", label: "Classes & Bookings" },
  { href: "/portal/club/fighters", label: "Fighters" },
  { href: "/portal/tickets", label: "Support" },
];

export function ClubTabsBar() {
  const pathname = usePathname();
  return (
    <nav
      role="tablist"
      aria-label="Club portal sections"
      className="sticky top-14 z-20 -mx-4 bg-bg/95 backdrop-blur border-y border-border"
    >
      <ul
        className="flex gap-1 overflow-x-auto px-4 py-2 snap-x"
        style={{ scrollbarWidth: "none" }}
      >
        {TABS.map((t) => {
          const on =
            t.href === "/portal/club"
              ? pathname === "/portal/club"
              : pathname === t.href || pathname.startsWith(`${t.href}/`);
          return (
            <li key={t.href} className="shrink-0 snap-start">
              <Link
                href={t.href}
                role="tab"
                aria-selected={on}
                className={`px-4 py-2 font-display text-xs tracking-wider uppercase transition-colors whitespace-nowrap rounded-md inline-block ${
                  on
                    ? "bg-gold text-bg"
                    : "text-muted hover:text-white hover:bg-surface-2"
                }`}
              >
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
