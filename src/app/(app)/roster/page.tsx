import { requireUser } from "@/lib/current-user";
import {
  DEPARTMENTS,
  DEPARTMENT_LABELS,
  type Department,
} from "@/lib/domain";
import {
  listLeadMonthlySyncs,
  listPeopleLite,
  listRoster,
  listTeams,
} from "@/server/reference";
import { authorPhotos } from "@/server/showcase-queries";
import { PersonLink } from "@/components/person-link";
import { AddLeadForm, LeadRowAdmin } from "@/components/roster/roster-admin";
import { Avatar } from "@/components/ui/avatar";
import { PageHeader } from "@/components/ui/page-header";

export const metadata = { title: "AI Leads" };

type Lead = Awaited<ReturnType<typeof listRoster>>[number];

export default async function RosterPage() {
  const user = await requireUser();
  const isAdmin = user.role === "admin";
  const [roster, allTeams, people, monthlySyncs] = await Promise.all([
    listRoster(),
    listTeams(),
    isAdmin ? listPeopleLite() : Promise.resolve([]),
    isAdmin ? listLeadMonthlySyncs() : Promise.resolve([]),
  ]);
  const photoOf = await authorPhotos(roster);

  return (
    <div>
      <PageHeader
        eyebrow="The people"
        title="The AI Leads"
        lede={
          <>
            {roster.length} leads across {DEPARTMENTS.length} departments —
            each building two workflows for their function.
          </>
        }
      />

      <div className="mt-12 space-y-14">
        {DEPARTMENTS.map((d) => {
          const leads = roster.filter((l) => l.department === d);
          if (leads.length === 0) return null;
          return (
            <section key={d} aria-labelledby={`dept-${d}`}>
              <h2
                id={`dept-${d}`}
                className="font-serif text-2xl leading-tight tracking-tight text-ink md:text-[1.75rem]"
              >
                {DEPARTMENT_LABELS[d]}
              </h2>
              {isAdmin ? (
                // Admins get rows wide enough for the editing controls.
                <ul className="card mt-5 divide-y divide-hairline">
                  {leads.map((l) => (
                    <li key={l.id} className="px-5 py-4 md:px-6">
                      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
                        <LeadIdentity lead={l} image={photoOf(l)} size="md" />
                        <LeadMarkers lead={l} showEmail={false} />
                      </div>
                      <div className="md:pl-[3.375rem]">
                        <LeadRowAdmin
                          lead={{
                            id: l.id,
                            email: l.email,
                            emailUnverified: l.emailUnverified,
                            state: l.state,
                            department: l.department as Department,
                            teams: l.teams,
                            completedSyncMonths: monthlySyncs
                              .filter((sync) => sync.leadId === l.id)
                              .map((sync) => sync.month),
                          }}
                          allTeams={
                            allTeams as {
                              id: string;
                              name: string;
                              department: Department;
                            }[]
                          }
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {leads.map((l) => (
                    <li key={l.id} className="card flex flex-col p-5">
                      <LeadIdentity lead={l} image={photoOf(l)} size="lg" />
                      <div className="mt-4 border-t border-hairline pt-3">
                        <LeadMarkers lead={l} showEmail />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>

      {isAdmin && (
        <div className="mt-14">
          <AddLeadForm
            people={people}
            allTeams={
              allTeams as { id: string; name: string; department: Department }[]
            }
          />
        </div>
      )}
    </div>
  );
}

/** Face, name (linked to their profile when we know who they are), and teams. */
function LeadIdentity({
  lead,
  image,
  size,
}: {
  lead: Lead;
  image: string | null;
  size: "md" | "lg";
}) {
  const teams = lead.teams.map((t) => t.name).join(", ");
  return (
    <div className="flex min-w-0 items-center gap-3.5">
      <Avatar name={lead.name} image={image} size={size} />
      <div className="min-w-0">
        <p className="font-serif text-lg leading-snug tracking-tight text-ink">
          <PersonLink name={lead.name} personId={lead.personId} />
        </p>
        {teams && (
          <p className="mt-0.5 text-sm leading-snug text-ink-muted">{teams}</p>
        )}
      </div>
    </div>
  );
}

/** Email (for everyone but admins, who edit it below), and the row's state words. */
function LeadMarkers({ lead, showEmail }: { lead: Lead; showEmail: boolean }) {
  const hasMarkers =
    (showEmail && lead.emailUnverified) ||
    lead.state !== "assigned" ||
    Boolean(lead.userId);
  if (!showEmail && !hasMarkers) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-ink-muted">
      {showEmail && (
        <a
          href={`mailto:${lead.email}`}
          className="min-w-0 text-accent-deep underline-offset-2 [overflow-wrap:anywhere] hover:underline"
        >
          {lead.email}
        </a>
      )}
      {showEmail && lead.emailUnverified && (
        <span className="rounded-full bg-accent-wash px-2 py-0.5 text-xs font-medium text-accent-deep">
          unverified
        </span>
      )}
      {lead.state !== "assigned" && (
        <span className="rounded-full bg-flag-wash px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-flag">
          {lead.state}
        </span>
      )}
      {lead.userId && (
        <span
          className="inline-flex items-center gap-1.5 text-xs text-st-launched"
          title="This lead has signed in; their login is linked."
        >
          <span aria-hidden className="size-1.5 rounded-full bg-st-launched" />
          linked
        </span>
      )}
    </div>
  );
}
