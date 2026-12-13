import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { posts } from "@/db/schema";
import { requireUser } from "@/lib/current-user";
import { fmtDate } from "@/lib/format";
import { postExcerpt } from "@/lib/post-excerpt";
import { isWeekSlug } from "@/lib/weeks";
import { PostArticle } from "@/components/whats-new/post-article";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * A post's permanent address: /whats-new/<weekStart>. Legacy links carried
 * the row's uuid (`?post=` and the old edit route), so a uuid here looks
 * the post up and redirects to where it lives now.
 */
async function postForParam(week: string) {
  const db = getDb();
  if (UUID.test(week)) {
    const [byId] = await db.select().from(posts).where(eq(posts.id, week));
    redirect(byId ? `/whats-new/${byId.weekStart}` : "/whats-new");
  }
  if (!isWeekSlug(week)) notFound();
  const [post] = await db
    .select()
    .from(posts)
    .where(eq(posts.weekStart, week));
  if (!post) notFound();
  return post;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ week: string }>;
}): Promise<Metadata> {
  const { week } = await params;
  if (!isWeekSlug(week)) return {};
  const db = getDb();
  const [post] = await db
    .select({ title: posts.title, body: posts.body })
    .from(posts)
    .where(eq(posts.weekStart, week));
  if (!post) return {};
  return { title: post.title, description: postExcerpt(post.body, 200) };
}

export default async function PostPage({
  params,
}: {
  params: Promise<{ week: string }>;
}) {
  const user = await requireUser(); // reading is open to every role
  const { week } = await params;
  const post = await postForParam(week);

  const db = getDb();
  const neighbors = await db
    .select({ weekStart: posts.weekStart, title: posts.title })
    .from(posts)
    .orderBy(desc(posts.weekStart));
  const at = neighbors.findIndex((n) => n.weekStart === post.weekStart);
  const newer = at > 0 ? neighbors[at - 1] : null;
  const older = at < neighbors.length - 1 ? neighbors[at + 1] : null;

  return (
    <div className="max-w-3xl">
      <p className="text-sm text-ink-muted">
        <Link href="/whats-new" className="hover:text-accent-deep">
          What&rsquo;s New
        </Link>
        <span aria-hidden className="mx-2 text-ink-faint">/</span>
        Week of {fmtDate(post.weekStart)}
      </p>

      <div className="mt-6">
        <PostArticle
          post={post}
          isAdmin={user.role === "admin"}
          titleAs="h1"
        />
      </div>

      {(newer || older) && (
        <nav
          aria-label="More weeks"
          className="mt-16 grid gap-4 border-t border-hairline pt-8 sm:grid-cols-2"
        >
          {older ? (
            <Link
              href={`/whats-new/${older.weekStart}`}
              className="card group block p-5 transition-shadow hover:shadow-lift"
            >
              <span className="eyebrow">← {fmtDate(older.weekStart)}</span>
              <span className="mt-1.5 block truncate font-serif text-lg tracking-tight text-ink group-hover:text-accent-deep">
                {older.title}
              </span>
            </Link>
          ) : (
            <span className="hidden sm:block" />
          )}
          {newer && (
            <Link
              href={`/whats-new/${newer.weekStart}`}
              className="card group block p-5 text-right transition-shadow hover:shadow-lift"
            >
              <span className="eyebrow">{fmtDate(newer.weekStart)} →</span>
              <span className="mt-1.5 block truncate font-serif text-lg tracking-tight text-ink group-hover:text-accent-deep">
                {newer.title}
              </span>
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}
