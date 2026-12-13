import Link from "next/link";
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { requireUser } from "@/lib/current-user";
import { getDoc } from "@/server/docs";
import { PageHeader } from "@/components/ui/page-header";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const { slug } = await params;
  const doc = await getDoc(slug.join("/"));
  return { title: doc?.frontMatter.title ?? "Documentation" };
}

export default async function DocPage({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  await requireUser();
  const { slug } = await params;
  const doc = await getDoc(slug.join("/"));
  if (!doc) notFound();

  const { frontMatter } = doc;
  // The doc's own `# ` heading is the page title; front matter's title (the
  // tab title) is the fallback for a doc that opens without one.
  const { title, body } = splitTitle(doc.body);
  const section = slug.length > 1 ? sectionLabel(slug[0]) : null;

  return (
    <article className="max-w-3xl">
      <p className="text-sm text-ink-muted">
        <Link href="/docs" className="hover:text-accent-deep">
          All documentation
        </Link>
        {section && (
          <>
            <span aria-hidden className="mx-2 text-ink-faint">/</span>
            {section}
          </>
        )}
      </p>

      <div className="mt-6">
        <PageHeader size="md" title={title ?? frontMatter.title} />
      </div>

      <div className="post-md docs-md mt-8">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{body}</ReactMarkdown>
      </div>

      <footer className="mt-14 space-y-1 rounded-lg border border-hairline bg-surface px-5 py-4 text-sm text-ink-muted">
        {frontMatter.updated && <p>Last updated {frontMatter.updated}.</p>}
        {frontMatter.code.length > 0 && (
          <p>
            Described code:{" "}
            <span className="font-mono text-xs [overflow-wrap:anywhere]">
              {frontMatter.code.join(", ")}
            </span>
          </p>
        )}
        <p>
          Something wrong or missing?{" "}
          <Link
            href="/feedback"
            className="font-medium text-accent-deep hover:underline"
          >
            Tell us
          </Link>
          , or edit <span className="font-mono text-xs">docs/{doc.slug}.md</span>{" "}
          in the repo.
        </p>
      </footer>
    </article>
  );
}

/** A leading `# Title` line, lifted out so the page header can carry it. */
function splitTitle(markdown: string): { title: string | null; body: string } {
  const m = markdown.match(/^\s*#[ \t]+(.+?)[ \t#]*(?:\r?\n|$)/);
  if (!m) return { title: null, body: markdown };
  return { title: m[1], body: markdown.slice(m[0].length) };
}

/** "features" → "Features": the folder a doc lives in, for the breadcrumb. */
function sectionLabel(folder: string): string {
  return folder.charAt(0).toUpperCase() + folder.slice(1);
}
