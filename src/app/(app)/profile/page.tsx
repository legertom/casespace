import { headers } from "next/headers";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { pats, userEmails } from "@/db/schema";
import { requireUser } from "@/lib/current-user";
import { fmtDate } from "@/lib/format";
import { PatManager } from "@/components/profile/pat-manager";

export const metadata = { title: "MCP & API" };

/** The deployment's origin, from the request — NEXT_PUBLIC_APP_URL overrides. */
async function appOrigin(): Promise<string> {
  if (process.env.NEXT_PUBLIC_APP_URL) return process.env.NEXT_PUBLIC_APP_URL;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? "http";
  return `${proto}://${host}`;
}

export default async function ProfilePage() {
  const user = await requireUser();
  const origin = await appOrigin();
  const db = getDb();
  const [aliases, tokens] = await Promise.all([
    db.select().from(userEmails).where(eq(userEmails.userId, user.id)),
    db
      .select()
      .from(pats)
      .where(eq(pats.userId, user.id))
      .orderBy(desc(pats.createdAt)),
  ]);

  return (
    <div className="max-w-2xl">
      <h1 className="font-serif text-4xl tracking-tight">MCP &amp; API</h1>
      <p className="mt-2 text-ink-muted">
        Filing from your editor, as {user.name} — signed in with{" "}
        {aliases.map((a) => a.email).join(" · ")}, role: {user.role}.{" "}
        <Link
          href="/people/me"
          className="text-accent underline underline-offset-2"
        >
          Your profile and use cases
        </Link>{" "}
        live elsewhere.
      </p>

      <section className="mt-12">
        <h2 className="font-serif text-2xl tracking-tight">Personal access tokens</h2>
        <p className="mt-2 text-ink-muted">
          File use cases from your editor — the API and MCP server authenticate
          with these. A token can do what you can do here, no more.
        </p>
        <div className="mt-6">
          <PatManager
            tokens={tokens.map((t) => ({
              id: t.id,
              name: t.name,
              tokenPrefix: t.tokenPrefix,
              lastUsedAt: t.lastUsedAt ? fmtDate(t.lastUsedAt) : null,
              createdAt: fmtDate(t.createdAt),
              revoked: Boolean(t.revokedAt),
            }))}
          />
        </div>
      </section>

      <section className="mt-12 space-y-4 text-sm leading-relaxed">
        <h2 className="font-serif text-2xl tracking-tight">Filing from anywhere</h2>
        <div>
          <h3 className="font-semibold">MCP (Claude Code, Cursor)</h3>
          <p className="mt-1 text-ink-muted">
            Add the server and log use cases mid-build with{" "}
            <code>log_use_case</code> — only a title and description required.
          </p>
          <pre className="mt-2 overflow-x-auto rounded-md border border-hairline bg-surface p-3 text-xs leading-relaxed">
            {`claude mcp add --transport http casespace \\
  ${origin}/api/mcp \\
  --header "Authorization: Bearer csp_…"`}
          </pre>
        </div>
        <div>
          <h3 className="font-semibold">REST</h3>
          <pre className="mt-2 overflow-x-auto rounded-md border border-hairline bg-surface p-3 text-xs leading-relaxed">
            {`curl -X POST ${origin}/api/v1/use-cases \\
  -H "Authorization: Bearer csp_…" -H "Content-Type: application/json" \\
  -d '{"title": "…", "description": "…"}'`}
          </pre>
          <p className="mt-1 text-ink-muted">
            Also: <code>GET /api/v1/use-cases</code>,{" "}
            <code>GET|PATCH /api/v1/use-cases/:id</code>,{" "}
            <code>GET /api/v1/roster</code>, <code>GET /api/v1/progress</code>.
          </p>
        </div>
      </section>
    </div>
  );
}
