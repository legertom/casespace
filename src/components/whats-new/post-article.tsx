import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { fmtDate } from "@/lib/format";
import type { posts } from "@/db/schema";
import { RegenerateButton } from "@/components/whats-new/post-controls";
import { SharePostButton } from "@/components/whats-new/share-post";

type Post = typeof posts.$inferSelect;

/**
 * One post, rendered in full — the article page and the newest post on the
 * archive index share this so the two can't drift. `titleAs` keeps the
 * heading level right for where it sits ("h1" on the article page, "h2"
 * under the index's own h1), and sizes it to match: a page title on its own
 * page, a lead story on the index.
 */
export function PostArticle({
  post,
  isAdmin,
  titleAs: Title,
}: {
  post: Post;
  isAdmin: boolean;
  titleAs: "h1" | "h2";
}) {
  return (
    <article>
      <p className="eyebrow text-accent-deep">
        Week of {fmtDate(post.weekStart)}
      </p>
      <Title
        className={`mt-2 max-w-[28ch] font-serif leading-[1.1] tracking-tight text-ink ${
          Title === "h1" ? "text-4xl md:text-[2.75rem]" : "text-3xl md:text-4xl"
        }`}
      >
        <Link
          href={`/whats-new/${post.weekStart}`}
          className="hover:text-accent-deep"
        >
          {post.title}
        </Link>
      </Title>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <p className="text-sm text-ink-muted">
          Drafted by the program&rsquo;s writer
          {post.generatedAt ? ` on ${fmtDate(post.generatedAt)}` : ""}
          {post.editedAt ? ` · edited ${fmtDate(post.editedAt)}` : ""}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <>
              <Link
                href={`/whats-new/${post.weekStart}/edit`}
                className="btn-secondary"
              >
                Edit
              </Link>
              <RegenerateButton
                weekStart={post.weekStart}
                label="Regenerate draft"
                edited={post.editedAt !== null}
              />
            </>
          )}
          <SharePostButton weekStart={post.weekStart} />
        </div>
      </div>
      <div className="post-md mt-8 border-t border-hairline pt-8 text-[1.0625rem] text-ink">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{post.body}</ReactMarkdown>
      </div>
    </article>
  );
}
