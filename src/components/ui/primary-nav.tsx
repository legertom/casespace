"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * The six places everyone goes. Program spans three routes (the dashboard,
 * Goals, Pipeline drawings) and AI Leads spans the roster and every profile,
 * so "active" is a prefix match, not equality.
 */
export const PRIMARY_NAV: { href: string; label: string; match: string[] }[] = [
  { href: "/", label: "Home", match: ["/"] },
  { href: "/use-cases", label: "Use cases", match: ["/use-cases"] },
  { href: "/dashboard", label: "Program", match: ["/dashboard", "/goals", "/graphs", "/snapshot"] },
  { href: "/roster", label: "AI Leads", match: ["/roster", "/people"] },
  { href: "/whats-new", label: "What’s New", match: ["/whats-new"] },
  { href: "/docs", label: "Docs", match: ["/docs"] },
];

export function isActive(path: string, match: string[]): boolean {
  return match.some((m) =>
    m === "/" ? path === "/" : path === m || path.startsWith(`${m}/`),
  );
}

export function PrimaryNav({ variant }: { variant: "bar" | "stack" }) {
  const path = usePathname();
  if (variant === "stack") {
    return (
      <nav aria-label="Primary" className="flex flex-col text-sm">
        {PRIMARY_NAV.map((it) => {
          const active = isActive(path, it.match);
          return (
            <Link
              key={it.href}
              href={it.href}
              aria-current={active ? "page" : undefined}
              className={`rounded-md px-2 py-1.5 ${
                active ? "bg-wash font-medium text-ink" : "text-ink-muted hover:text-ink"
              }`}
            >
              {it.label}
            </Link>
          );
        })}
      </nav>
    );
  }
  return (
    <nav aria-label="Primary" className="hidden h-full items-stretch gap-1 text-sm lg:flex">
      {PRIMARY_NAV.map((it) => {
        const active = isActive(path, it.match);
        return (
          <Link
            key={it.href}
            href={it.href}
            aria-current={active ? "page" : undefined}
            className={`relative flex items-center px-3 font-medium transition-colors ${
              active ? "text-ink" : "text-ink-muted hover:text-ink"
            }`}
          >
            {it.label}
            {active && (
              <span
                aria-hidden
                className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-accent"
              />
            )}
          </Link>
        );
      })}
    </nav>
  );
}
