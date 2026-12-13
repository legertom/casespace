"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * Tabs across the top of an area that spans several routes (Program:
 * Overview · Goals · Pipeline drawings). The routes stay separate pages —
 * this only says they belong together.
 */
export function SubNav({
  items,
  label,
}: {
  items: { href: string; label: string }[];
  label: string;
}) {
  const path = usePathname();
  return (
    <nav aria-label={label} className="border-b border-hairline">
      <ul className="-mb-px flex gap-6 overflow-x-auto text-sm">
        {items.map((it) => {
          const active = path === it.href;
          return (
            <li key={it.href}>
              <Link
                href={it.href}
                aria-current={active ? "page" : undefined}
                className={`inline-block whitespace-nowrap border-b-2 pb-3 pt-1 font-medium transition-colors ${
                  active
                    ? "border-accent text-ink"
                    : "border-transparent text-ink-muted hover:border-hairline-strong hover:text-ink"
                }`}
              >
                {it.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
