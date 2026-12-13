import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { posts } from "@/db/schema";
import { requireUser } from "@/lib/current-user";
import { etDateString } from "@/lib/domain";
import { fmtDate } from "@/lib/format";
import { postExcerpt } from "@/lib/post-excerpt";
import { priorWeekStart } from "@/lib/weeks";
import { PostArticle } from "@/components/whats-new/post-article";
import { RegenerateButton } from "@/components/whats-new/post-controls";
import { PageHeader } from "@/components/ui/page-header";

export const metadata = { title: "What's New" };

/**
 * The archive: newest post in full, every earlier week beneath it as a card
 * with a generous excerpt, each linking to its permanent address at
 * /whats-new/<weekStart>.
 */
export default async function WhatsNewPage({
  searchParams,
}: {
  searchParams: Promise<{ post?: string }>;
}) {
  const user = await requireUser(); // open to every role; drafting/editing is admin-only
  const isAdmin = user.role === "admin";
  const { post: postParam } = await searchParams;
  const db = getDb();

  // The old selection URLs (?post=<uuid>) keep working as redirects.
  if (postParam) {
    const [byId] = await db
      .select({ weekStart: posts.weekStart })
      .from(posts)
      .where(eq(posts.id, postParam));
    redirect(byId ? `/whats-new/${byId.weekStart}` : "/whats-new");
  }

  const all = await db.select().from(posts).orderBy(desc(posts.weekStart));
  const [latest, ...earlier] = all;

  const lastWeek = priorWeekStart(etDateString(new Date()));
  const lastWeekMissing = !all.some((p) => p.weekStart === lastWeek);

  return (
    <div className="max-w-3xl">
      <PageHeader
        eyebrow="The weekly note"
        title="What’s New"
        lede="The weekly program note, drafted every Monday morning."
        actions={
          isAdmin && lastWeekMissing ? (
            <RegenerateButton
              weekStart={lastWeek}
              label="Draft last week's post"
            />
          ) : undefined
        }
      />

      {latest ? (
        <div className="card relative mt-10 overflow-hidden px-6 py-8 md:px-10 md:py-10">
          <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-accent" />
          <PostArticle post={latest} isAdmin={isAdmin} titleAs="h2" />
        </div>
      ) : (
        <div className="mt-10 max-w-md rounded-lg border border-dashed border-hairline-strong p-6">
          <p className="font-serif text-xl tracking-tight">Nothing published yet.</p>
          <p className="mt-2 text-ink-muted">
            The first post drafts itself next Monday morning
            {isAdmin ? <> &mdash; or draft last week&rsquo;s now.</> : "."}
          </p>
        </div>
      )}

      {earlier.length > 0 && (
        <section aria-labelledby="earlier-weeks" className="mt-16">
          <h2
            id="earlier-weeks"
            className="font-serif text-2xl leading-tight tracking-tight text-ink md:text-[1.75rem]"
          >
            Earlier weeks
          </h2>
          <ul className="mt-6 space-y-5">
            {earlier.map((p) => (
              <li key={p.id}>
                <article className="card group relative p-6 transition-shadow hover:shadow-lift md:p-7">
                  <p className="eyebrow">Week of {fmtDate(p.weekStart)}</p>
                  <h3 className="mt-1.5 font-serif text-2xl leading-snug tracking-tight text-ink">
                    <Link
                      href={`/whats-new/${p.weekStart}`}
                      className="group-hover:text-accent-deep"
                    >
                      {p.title}
                    </Link>
                  </h3>
                  <p className="mt-3 whitespace-pre-line leading-relaxed text-ink-muted">
                    {postExcerpt(p.body)}
                  </p>
                  <p className="mt-4 text-sm">
                    <Link
                      href={`/whats-new/${p.weekStart}`}
                      className="font-medium text-accent-deep hover:underline"
                    >
                      Read the week →
                    </Link>
                  </p>
                </article>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
