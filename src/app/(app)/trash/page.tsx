import { notFound } from "next/navigation";
import { requireUser } from "@/lib/current-user";
import { canViewTrash } from "@/lib/permissions";
import { listTrashedUseCases } from "@/server/use-case-queries";
import { StatusBadge } from "@/components/status-badge";
import { RestoreButton } from "@/components/trash/restore-button";
import { PageHeader } from "@/components/ui/page-header";

export const metadata = { title: "Trash" };

// When matters here — "was that this morning?" — so the time is shown,
// Eastern, like every other date the program runs on.
const deletedFmt = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "America/New_York",
  timeZoneName: "short",
});

/**
 * Every deleted use case, newest first, with who deleted it and a Restore
 * button. Admin-only — the fourth read exception (canViewTrash); everyone
 * else gets a 404, as for any admin page.
 */
export default async function TrashPage() {
  const user = await requireUser();
  if (!canViewTrash(user.role)) notFound();

  const trashed = await listTrashedUseCases();

  return (
    <div>
      <PageHeader
        eyebrow="Run the program"
        title="Trash"
        lede={
          <p>
            Use cases somebody deleted. They are out of the casebook, every
            count, and search, but nothing in them is gone: restore one and
            it comes back exactly as it was, with its status, credit, links
            and comments. Only admins see this page.
          </p>
        }
      />

      <section className="mt-12">
        <h2 className="font-serif text-2xl tracking-tight text-ink md:text-[1.75rem]">
          Deleted use cases{" "}
          {trashed.length > 0 && (
            <span className="font-sans text-lg tracking-normal text-ink-faint">
              ({trashed.length})
            </span>
          )}
        </h2>
        {trashed.length === 0 ? (
          <p className="card mt-5 px-6 py-5 text-ink-muted">
            The trash is empty.
          </p>
        ) : (
          <ul className="card mt-5 divide-y divide-hairline">
            {trashed.map((uc) => (
              <li
                key={uc.id}
                className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 px-5 py-4"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-ink">{uc.title}</p>
                  <p className="mt-1 text-sm text-ink-faint">
                    Deleted {uc.deletedByName ? `by ${uc.deletedByName} ` : ""}
                    on {deletedFmt.format(uc.deletedAt)}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-ink-muted">
                    <StatusBadge status={uc.status} />
                    <span>{uc.inProgram ? "Program" : "Community"}</span>
                    {uc.ownerName && <span>Owner: {uc.ownerName}</span>}
                    {uc.teamName && <span>{uc.teamName}</span>}
                    {uc.createdByName && (
                      <span>Logged by {uc.createdByName}</span>
                    )}
                  </div>
                  {uc.description && (
                    <p className="mt-2 line-clamp-2 max-w-prose text-sm leading-relaxed text-ink-muted">
                      {uc.description}
                    </p>
                  )}
                </div>
                <RestoreButton id={uc.id} title={uc.title} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
