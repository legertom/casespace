import Link from "next/link";
import { DEPARTMENT_LABELS, STATUS_LABELS } from "@/lib/domain";
import {
  beforeAfterLine,
  fmtRoundHours,
  hoursSavedPerYear,
  type ShowcasePerson,
  type ShowcaseRecord,
} from "@/lib/showcase";
import { Avatar, AvatarStack } from "@/components/ui/avatar";

function where(r: ShowcaseRecord): string {
  return [r.department ? DEPARTMENT_LABELS[r.department] : null, r.teamName]
    .filter((x, i, a) => x && a.indexOf(x) === i)
    .join(" · ");
}

/** "Wendy Yu", "Marley Koschel and Bianca Ng", "Jen Kampf and 8 others". */
export function creditLine(people: ShowcasePerson[]): string {
  const names = people.map((p) => p.displayName);
  if (names.length === 0) return "";
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  if (names.length === 3) return `${names[0]}, ${names[1]} and ${names[2]}`;
  return `${names[0]}, ${names[1]} and ${names.length - 2} others`;
}

function Impact({ r, size }: { r: ShowcaseRecord; size: "lg" | "sm" }) {
  const confirmed = r.status === "confirmed_positive_roi";
  const hours = confirmed ? hoursSavedPerYear(r) : null;
  const line = confirmed ? beforeAfterLine(r) : null;
  if (!confirmed) {
    return (
      <p className="text-sm text-ink-muted">
        <span className="font-medium text-ink">{STATUS_LABELS[r.status]}</span>
        {r.status === "qualified" && " · ROI being measured"}
      </p>
    );
  }
  if (hours == null && !line) {
    return (
      <p className="text-sm font-medium text-highlight-deep">
        Confirmed positive ROI
      </p>
    );
  }
  return (
    <div>
      {hours != null && (
        <p className="flex items-baseline gap-2">
          <span
            className={`font-serif leading-none tracking-tight tabular-nums text-ink ${
              size === "lg" ? "text-5xl" : "text-3xl"
            }`}
          >
            {fmtRoundHours(hours)}
          </span>
          <span className="text-sm font-medium text-ink-muted">hours a year</span>
        </p>
      )}
      {line && (
        <p className={`${hours != null ? "mt-2" : ""} text-sm text-ink-muted`}>
          {line}
        </p>
      )}
    </div>
  );
}

/**
 * A spotlight: one workflow told as a short story — who, where, what it
 * does, and what changed. The admin chose it; nothing about its position
 * says it is better than the next one.
 */
export function FeatureCard({
  r,
  wide = false,
}: {
  r: ShowcaseRecord;
  wide?: boolean;
}) {
  const confirmed = r.status === "confirmed_positive_roi";
  return (
    <article
      className={`card group relative flex flex-col overflow-hidden p-6 transition-shadow hover:shadow-lift md:p-8 ${
        wide ? "md:col-span-2 md:flex-row md:items-stretch md:gap-10" : ""
      }`}
    >
      <span
        aria-hidden
        className={`absolute inset-x-0 top-0 h-1 ${confirmed ? "bg-highlight" : "bg-accent"}`}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="eyebrow">{where(r) || "Clever"}</p>
        <h3 className={`mt-2 font-serif leading-tight tracking-tight text-ink ${wide ? "text-3xl md:text-4xl" : "text-2xl"}`}>
          <Link
            href={`/use-cases/${r.id}`}
            className="after:absolute after:inset-0 group-hover:text-accent-deep"
          >
            {r.title}
          </Link>
        </h3>
        <p className={`mt-3 text-ink-muted ${wide ? "line-clamp-4 text-[1.0625rem] leading-relaxed" : "line-clamp-3"}`}>
          {r.description}
        </p>
        {r.authors.length > 0 && (
          <div className="mt-auto flex items-center gap-3 pt-6">
            <AvatarStack people={r.authors.map((a) => ({ name: a.displayName, image: a.image }))} size={wide ? "md" : "sm"} />
            <p className="text-sm font-medium text-ink">{creditLine(r.authors)}</p>
          </div>
        )}
      </div>
      <div
        className={`mt-6 rounded-lg p-5 ${confirmed ? "bg-highlight-wash" : "bg-wash"} ${
          wide ? "md:mt-0 md:flex md:w-72 md:shrink-0 md:flex-col md:justify-center" : ""
        }`}
      >
        <Impact r={r} size={wide ? "lg" : "sm"} />
      </div>
    </article>
  );
}

/** A confirmed win, compact: the grid under the spotlight. */
export function WinCard({ r }: { r: ShowcaseRecord }) {
  return (
    <article className="card group relative flex flex-col p-5 transition-shadow hover:shadow-lift">
      <p className="eyebrow">{where(r) || "Clever"}</p>
      <h3 className="mt-1.5 font-serif text-xl leading-snug tracking-tight text-ink">
        <Link
          href={`/use-cases/${r.id}`}
          className="after:absolute after:inset-0 group-hover:text-accent-deep"
        >
          {r.title}
        </Link>
      </h3>
      <div className="mt-4">
        <Impact r={r} size="sm" />
      </div>
      {r.authors.length > 0 && (
        <div className="mt-auto flex items-center gap-2 pt-5">
          <AvatarStack people={r.authors.map((a) => ({ name: a.displayName, image: a.image }))} size="xs" max={3} />
          <p className="truncate text-xs text-ink-muted">{creditLine(r.authors)}</p>
        </div>
      )}
    </article>
  );
}

/** Everyone credited, alphabetically, faces and names — no counts, no order but the alphabet. */
export function PeopleWall({ people }: { people: ShowcasePerson[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
      {people.map((p, i) => {
        const inner = (
          <>
            <Avatar name={p.displayName} image={p.image} size="md" />
            <span className="min-w-0 text-sm leading-tight text-ink">
              {p.displayName}
            </span>
          </>
        );
        return (
          <li key={`${p.personId ?? p.userId ?? p.displayName}-${i}`}>
            {p.personId ? (
              <Link
                href={`/people/${p.personId}`}
                className="flex items-center gap-3 rounded-md hover:text-accent-deep"
              >
                {inner}
              </Link>
            ) : (
              <span className="flex items-center gap-3">{inner}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
