import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { posts } from "@/db/schema";
import { requireAdmin } from "@/lib/current-user";
import { fmtDate } from "@/lib/format";
import { isWeekSlug } from "@/lib/weeks";
import { updatePostAction } from "@/server/actions-posts";
import { PageHeader } from "@/components/ui/page-header";

export const metadata = { title: "Edit post" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function EditPostPage({
  params,
}: {
  params: Promise<{ week: string }>;
}) {
  await requireAdmin();
  const { week } = await params;
  const db = getDb();

  // Old bookmarks reach this page as /whats-new/<uuid>/edit.
  if (UUID.test(week)) {
    const [byId] = await db.select().from(posts).where(eq(posts.id, week));
    redirect(byId ? `/whats-new/${byId.weekStart}/edit` : "/whats-new");
  }
  if (!isWeekSlug(week)) notFound();
  const [post] = await db
    .select()
    .from(posts)
    .where(eq(posts.weekStart, week));
  if (!post) notFound();
  const postId = post.id;

  async function save(formData: FormData) {
    "use server";
    await updatePostAction(postId, {
      title: String(formData.get("title") ?? ""),
      body: String(formData.get("body") ?? ""),
    });
    redirect(`/whats-new/${week}`);
  }

  return (
    <div className="max-w-3xl">
      <p className="text-sm text-ink-muted">
        <Link href="/whats-new" className="hover:text-accent-deep">
          What&rsquo;s New
        </Link>
        <span aria-hidden className="mx-2 text-ink-faint">/</span>
        <Link href={`/whats-new/${week}`} className="hover:text-accent-deep">
          Week of {fmtDate(post.weekStart)}
        </Link>
      </p>
      <div className="mt-6">
        <PageHeader
          size="md"
          title={<>Edit — week of {fmtDate(post.weekStart)}</>}
        />
      </div>
      <form action={save} className="card mt-8 space-y-6 p-6 md:p-8">
        <label className="block">
          <span className="text-sm font-medium text-ink">Headline</span>
          <input
            name="title"
            defaultValue={post.title}
            required
            className="mt-1.5 w-full rounded-md border border-hairline-strong bg-paper px-3 py-2 font-serif text-xl tracking-tight text-ink transition-colors focus:border-accent"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-ink">Body (markdown)</span>
          <textarea
            name="body"
            defaultValue={post.body}
            required
            rows={24}
            className="mt-1.5 w-full rounded-md border border-hairline-strong bg-surface px-3 py-2 font-mono text-sm leading-relaxed text-ink transition-colors focus:border-accent focus:bg-paper"
          />
        </label>
        <div className="flex gap-3 border-t border-hairline pt-6">
          <button type="submit" className="btn-primary">
            Save
          </button>
          <a href={`/whats-new/${week}`} className="btn-secondary">
            Cancel
          </a>
        </div>
      </form>
    </div>
  );
}
