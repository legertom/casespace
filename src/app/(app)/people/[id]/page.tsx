import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/current-user";
import { DEPARTMENT_LABELS } from "@/lib/domain";
import { creditsIdentity } from "@/lib/people-match";
import { fmtRoundHours, hoursSavedPerYear } from "@/lib/showcase";
import { listUseCases, type UseCaseRow } from "@/server/use-case-queries";
import { myProfile, personProfile } from "@/server/person-profile";
import { authorPhotos } from "@/server/showcase-queries";
import { CommunityBadge, StatusBadge } from "@/components/status-badge";
import { Avatar } from "@/components/ui/avatar";
import { Orbit } from "@/components/ui/orbit";
import { Section } from "@/components/ui/section";

/**
 * `me` is a reserved id, not a person: directory ids are UUIDs, so it can
 * never collide with one. It exists so the header can link somewhere fixed —
 * and so the two-thirds of Clever with no directory row still have a page.
 *
 * Cached per request: the metadata and the page body both need the name.
 */
const load = cache(async (id: string) => {
  const user = await requireUser();
  // A hand-typed or truncated id is caught inside personProfile and comes
  // back null, so a bad link 404s instead of showing an error page.
  const profile = id === "me" ? await myProfile(user) : await personProfile(id);
  if (!profile) return null;
  const isMe =
    profile.identity.userId === user.id ||
    (user.personId !== null && profile.personId === user.personId);
  return { user, profile, isMe };
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const loaded = await load(id);
  return { title: loaded ? loaded.profile.name : "Person" };
}

export default async function PersonPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const loaded = await load(id);
  if (!loaded) notFound();
  const { profile, isMe } = loaded;

  // Your own page asks the wider question — everything you logged as well as
  // everything you're credited on — so a record you filed and forgot to put
  // your name on is still somewhere you can find it. `mine` is a superset of
  // `credits`, so one fetch answers both halves.
  const [rows, photoOf] = await Promise.all([
    listUseCases(
      isMe ? { mine: profile.identity } : { credits: profile.identity },
    ),
    authorPhotos([
      { userId: profile.identity.userId, personId: profile.personId },
    ]),
  ]);
  const credited = rows.filter((r) => creditsIdentity(r, profile.identity));
  const loggedOnly = isMe
    ? rows.filter((r) => !creditsIdentity(r, profile.identity))
    : [];

  const photo = photoOf({
    userId: profile.identity.userId,
    personId: profile.personId,
  });

  const casebookHref = profile.personId
    ? `/use-cases?person=${profile.personId}`
    : "/use-cases?mine=1";

  const role = [
    profile.title,
    profile.lead?.teams.map((t) => t.name).join(", ") || null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="space-y-16 md:space-y-20">
      <header className="relative overflow-hidden rounded-3xl bg-wash px-6 py-10 md:px-10 md:py-12">
        <Orbit
          satellites={2}
          className="pointer-events-none absolute -right-52 top-1/2 hidden w-[40rem] -translate-y-1/2 opacity-60 lg:block"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-6">
          <div className="flex min-w-0 flex-wrap items-center gap-5 md:gap-7">
            <Avatar
              name={profile.name}
              image={photo}
              size="xl"
              className="bg-paper! shadow-card"
            />
            <div className="min-w-0">
              <p className="eyebrow text-accent-deep">
                {profile.lead
                  ? `AI Lead · ${DEPARTMENT_LABELS[profile.lead.department]}`
                  : "At Clever"}
              </p>
              <h1 className="mt-2 font-serif text-4xl leading-[1.1] tracking-tight text-ink md:text-5xl">
                {profile.name}
              </h1>
              {role && (
                <p className="mt-2 text-[1.0625rem] text-ink-muted">{role}</p>
              )}
              {profile.email && (
                <p className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                  <a
                    href={`mailto:${profile.email}`}
                    className="text-accent-deep underline-offset-2 hover:underline"
                  >
                    {profile.email}
                  </a>
                  {profile.lead?.emailUnverified && (
                    <span className="rounded-full bg-paper px-2 py-0.5 text-xs font-medium text-accent-deep">
                      unverified
                    </span>
                  )}
                </p>
              )}
            </div>
          </div>
          {isMe && (
            <Link href="/profile" className="btn-secondary">
              MCP &amp; API
            </Link>
          )}
        </div>
      </header>

      <Section
        eyebrow={isMe ? "Your work" : "Their work"}
        title={
          isMe ? "What you built" : `What ${firstName(profile.name)} built`
        }
        description={
          credited.length === 0
            ? isMe
              ? "Nothing credits you yet."
              : `Nothing credits ${firstName(profile.name)} yet.`
            : isMe
              ? "Every use case that names you as owner or author."
              : `Every use case that names ${firstName(profile.name)} as owner or author.`
        }
        action={
          credited.length > 0 ? (
            <Link
              href={casebookHref}
              className="font-medium text-accent-deep hover:underline"
            >
              Filter and search these in the casebook →
            </Link>
          ) : undefined
        }
      >
        {credited.length === 0 ? (
          <p className="max-w-md text-ink-muted">
            {isMe ? (
              <>
                Built something with AI, however small?{" "}
                <Link
                  href="/use-cases/new"
                  className="font-medium text-accent-deep underline underline-offset-2"
                >
                  Log it in five minutes.
                </Link>
              </>
            ) : (
              <>
                Credit is typed by hand on each record, so a record of theirs
                may simply not name them yet.
              </>
            )}
          </p>
        ) : (
          <RecordList rows={credited} />
        )}
      </Section>

      {loggedOnly.length > 0 && (
        <Section
          title="Logged by you, credited to someone else"
          description="You filed these, but they name someone else as owner or author. They count toward that person, not you — they are here so you can still find them."
        >
          <RecordList rows={loggedOnly} />
        </Section>
      )}
    </div>
  );
}

/**
 * The person's records as casebook rows. A confirmed win carries the warm
 * edge and, when it saves time, the hours chip — the same signal the
 * casebook uses. Order is the casebook's, not a ranking.
 */
function RecordList({ rows }: { rows: UseCaseRow[] }) {
  return (
    <ul className="card divide-y divide-hairline overflow-hidden">
      {rows.map((uc) => {
        const confirmed = uc.status === "confirmed_positive_roi";
        const hours = confirmed ? hoursSavedPerYear(uc) : null;
        const where = [
          uc.department ? DEPARTMENT_LABELS[uc.department] : null,
          uc.teamName,
        ]
          .filter((x, i, a) => x && a.indexOf(x) === i)
          .join(" · ");
        return (
          <li key={uc.id} className="relative">
            {confirmed && (
              <span
                aria-hidden
                className="absolute inset-y-0 left-0 w-1 bg-highlight"
              />
            )}
            <Link
              href={`/use-cases/${uc.id}`}
              className="group block px-5 py-4 transition-colors hover:bg-surface md:px-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
                <span className="min-w-0 font-serif text-xl leading-snug tracking-tight text-ink group-hover:text-accent-deep">
                  {uc.title}
                </span>
                <span className="flex shrink-0 flex-wrap items-center gap-2">
                  {!uc.inProgram && <CommunityBadge />}
                  <StatusBadge status={uc.status} />
                </span>
              </div>
              <p className="mt-1.5 line-clamp-2 max-w-3xl text-sm leading-relaxed text-ink-muted">
                {uc.description}
              </p>
              {(hours != null || where) && (
                <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5">
                  {hours != null && (
                    <span className="inline-flex items-center rounded-full bg-highlight-wash px-2.5 py-0.5 text-xs font-semibold text-highlight-deep">
                      about {fmtRoundHours(hours)} hours a year
                    </span>
                  )}
                  {where && (
                    <span className="text-xs text-ink-faint">{where}</span>
                  )}
                </div>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

const firstName = (name: string) => name.split(" ")[0];
