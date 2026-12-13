import Link from "next/link";
import { getTableName } from "drizzle-orm";
import { getDb } from "@/db";
import { countBackupRows } from "@/db/backup";
import { SaveBackupNow } from "@/components/backup/save-backup-now";
import { BACKUP_TABLES, backupIsStale } from "@/lib/backup";
import { requireAdmin } from "@/lib/current-user";
import {
  backupStorageConfigured,
  listStoredBackups,
  type StoredBackup,
} from "@/server/backup-storage";

export const metadata = { title: "Backup" };

const WHAT: Record<string, string> = {
  use_cases: "The records themselves — every field, deleted ones included",
  use_case_authors: "Who is credited on each",
  use_case_urls: "Their links to tools, repos and artifacts",
  use_case_links: "Links between workflows",
  status_changes: "Every status move, with its note",
  field_changes: "The audit trail for owner, authors, gates and membership",
  use_case_comments: "Comments and replies",
  people: "The directory the records name people from",
  users: "Logins",
  user_emails: "Sign-in aliases",
  teams: "Teams",
  elt_orgs: "ELT orgs and their targets",
  ai_leads: "The AI Leads roster",
  ai_lead_teams: "Which teams each lead covers",
};

const SHOWN = 30;

const takenFmt = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "America/New_York",
  timeZoneName: "short",
});

function kilobytes(bytes: number): string {
  return `${Math.max(1, Math.round(bytes / 1024)).toLocaleString("en-US")} KB`;
}

export default async function BackupPage() {
  await requireAdmin();
  const counts = await countBackupRows(getDb());
  const configured = backupStorageConfigured();
  // Storage being unreachable must not take the page down with it — the
  // download above still works, and that is the moment it matters most.
  let stored: StoredBackup[] = [];
  let storageError = false;
  if (configured) {
    try {
      stored = await listStoredBackups();
    } catch (err) {
      console.error("stored backups could not be listed", err);
      storageError = true;
    }
  }
  const latest = stored[0]?.takenAt ?? null;
  const stale = configured && !storageError && backupIsStale(latest, new Date());
  // Records first on the page; the restore order puts what they refer to first.
  const names = BACKUP_TABLES.map((t) => getTableName(t));
  const from = names.indexOf("use_cases");
  const ordered = [...names.slice(from), ...names.slice(0, from)];

  return (
    <div className="max-w-3xl">
      <h1 className="font-serif text-4xl tracking-tight">Backup</h1>
      <p className="mt-2 max-w-prose text-ink-muted">
        A copy of every use case and everything needed to put it back: one zip,
        made from the database as it is right now. Keep it somewhere that
        isn&rsquo;t CaseSpace.
      </p>

      <a
        href="/api/backup"
        download
        className="mt-6 inline-block rounded-md bg-ink px-4 py-2.5 text-sm text-paper hover:bg-ink/85"
      >
        Download backup (.zip)
      </a>
      <p className="mt-3 max-w-prose text-sm text-ink-muted">
        Treat the file like the Wins report. It holds names, email addresses,
        and every status note — annual-ROI notes included.
      </p>

      <h2 className="mt-10 font-serif text-2xl tracking-tight">Saved automatically</h2>
      {!configured ? (
        <p className="mt-2 max-w-prose border-l-2 border-accent bg-accent-wash px-4 py-3 text-sm">
          Scheduled backups aren&rsquo;t set up here: there is no Blob store
          connected, so nothing is being saved on its own. The download above
          still works.
        </p>
      ) : (
        <>
          <p className="mt-2 max-w-prose text-sm text-ink-muted">
            Every day a backup is taken and kept in private storage, apart from
            the database. Nothing is ever deleted from it.
          </p>
          {storageError && (
            <p role="alert" className="mt-3 max-w-prose border-l-2 border-accent bg-accent-wash px-4 py-3 text-sm">
              The backup storage couldn&rsquo;t be reached just now, so the
              list below is missing. Try again in a minute.
            </p>
          )}
          {stale && (
            <p role="alert" className="mt-3 max-w-prose border-l-2 border-accent bg-accent-wash px-4 py-3 text-sm">
              {latest
                ? `The newest saved backup is from ${takenFmt.format(latest)} — a daily run has been missed.`
                : "Nothing has been saved yet."}{" "}
              Save one now, and check the cron job in Vercel if this is still
              here tomorrow.
            </p>
          )}
          <div className="mt-4">
            <SaveBackupNow />
          </div>
          {stored.length > 0 && (
            <>
              <ul className="mt-4 divide-y divide-hairline card">
                {stored.slice(0, SHOWN).map((b) => (
                  <li
                    key={b.name}
                    className="flex flex-wrap items-baseline justify-between gap-2 px-4 py-2.5 text-sm"
                  >
                    <span>
                      {takenFmt.format(b.takenAt)}
                      <span className="text-ink-faint"> · {kilobytes(b.size)}</span>
                    </span>
                    <a
                      href={`/api/backup/${b.name}`}
                      download
                      className="text-accent underline underline-offset-2"
                    >
                      Download
                    </a>
                  </li>
                ))}
              </ul>
              {stored.length > SHOWN && (
                <p className="mt-2 text-sm text-ink-faint">
                  The newest {SHOWN} of {stored.length}. Older ones are still
                  in the store.
                </p>
              )}
            </>
          )}
        </>
      )}

      <h2 className="mt-10 font-serif text-2xl tracking-tight">What&rsquo;s in it</h2>
      <p className="mt-2 max-w-prose text-sm text-ink-muted">
        <code>use-cases.csv</code> is every record on one line, with names
        instead of ids, for opening in a spreadsheet. The{" "}
        <code>data/</code> folder is one JSON file per table below, each row
        exactly as stored — that is what a restore replays.
      </p>
      <table className="mt-4 w-full text-sm">
        <thead>
          <tr className="border-b border-hairline-strong text-left text-ink-faint">
            <th className="py-2 pr-4 font-normal">Table</th>
            <th className="py-2 pr-4 font-normal">Holds</th>
            <th className="py-2 text-right font-normal">Rows now</th>
          </tr>
        </thead>
        <tbody>
          {ordered.map((name) => (
            <tr key={name} className="border-b border-hairline">
              <td className="py-2 pr-4 font-mono text-xs">{name}</td>
              <td className="py-2 pr-4 text-ink-muted">{WHAT[name] ?? ""}</td>
              <td className="py-2 text-right tabular-nums">{counts[name]}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2 className="mt-10 font-serif text-2xl tracking-tight">What isn&rsquo;t</h2>
      <p className="mt-2 max-w-prose text-sm text-ink-muted">
        Coach conversations and Discovery checkpoints, which are private to the
        people who had them; API tokens; What&rsquo;s New posts; feedback;
        usage logs; and settings the seed script re-creates. The zip&rsquo;s
        README lists each one and why.
      </p>

      <h2 className="mt-10 font-serif text-2xl tracking-tight">Rebuilding from one</h2>
      <p className="mt-2 max-w-prose text-sm text-ink-muted">
        There is no restore button, on purpose: putting a backup back is done
        from the repository, into an empty database, by someone who means to.{" "}
        <Link
          href="/docs/operations/backup"
          className="text-accent underline underline-offset-2"
        >
          The backup doc
        </Link>{" "}
        has the three commands.
      </p>
    </div>
  );
}
