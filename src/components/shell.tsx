"use client";

import { CalendarDays, Compass, MapPin, Plus, Search, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "./auth";

const TABS = [
  { href: "/", label: "Discover", icon: Compass },
  { href: "/spots", label: "Spots", icon: MapPin },
  { href: "/outside", label: "Outside", icon: CalendarDays },
  { href: "/profile", label: "Profile", icon: UserRound },
];

const isActive = (path: string, href: string) =>
  href === "/" ? path === "/" : path.startsWith(href) || (href === "/outside" && path.startsWith("/linkups"));

function Wordmark() {
  return (
    <Link href="/" className="font-display text-[1.45rem] font-semibold tracking-tight">
      Outside <span className="text-accent-strong">IKD</span>
    </Link>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { me, demo } = useAuth();

  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js");
  }, []);

  return (
    <div className="mx-auto w-full max-w-[1180px] lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh flex-col gap-1 border-r border-line px-5 py-7 lg:flex">
        <Wordmark />
        <nav className="mt-8 flex flex-col gap-1" aria-label="Main">
          {TABS.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={isActive(path, href) ? "page" : undefined}
              className="flex min-h-11 items-center gap-3 rounded px-3 text-[0.95rem] hover:bg-panel aria-[current=page]:bg-ink aria-[current=page]:text-surface"
            >
              <Icon size={19} aria-hidden /> {label}
            </Link>
          ))}
        </nav>
        <Link href="/submit" className="btn btn-primary mt-6">
          <Plus size={17} aria-hidden /> Submit / Host
        </Link>
        {me?.isAdmin && <Link href="/admin" className="btn mt-2">Admin</Link>}
      </aside>

      <header className="sticky top-0 z-[1100] flex h-14 items-center justify-between border-b border-line bg-surface px-4 lg:hidden">
        <Wordmark />
        <div className="flex gap-1">
          <Link href="/spots?focus=search" className="grid size-11 place-items-center rounded hover:bg-panel" aria-label="Search spots">
            <Search size={20} aria-hidden />
          </Link>
          <Link href="/submit" className="grid size-11 place-items-center rounded hover:bg-panel" aria-label="Submit or host">
            <Plus size={22} aria-hidden />
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full min-w-0 max-w-[880px] px-4 pb-28 pt-4 lg:px-8 lg:pb-16 lg:pt-7">
        {demo && (
          <p className="mb-4 rounded border border-line bg-panel px-3 py-2 text-[0.8rem] text-muted">
            Preview mode. Listings and people are samples, and changes reset when the server restarts.
          </p>
        )}
        {children}
      </main>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-[1100] grid grid-cols-4 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {TABS.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={isActive(path, href) ? "page" : undefined}
            className="flex min-h-[3.75rem] flex-col items-center justify-center gap-1 text-[0.72rem] text-muted aria-[current=page]:font-semibold aria-[current=page]:text-accent-strong"
          >
            <Icon size={21} aria-hidden /> {label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
