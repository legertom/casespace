import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { requireUser } from "@/lib/current-user";
import { countDocs, getDocsIndex } from "@/server/docs";
import { PageHeader } from "@/components/ui/page-header";

export const metadata = { title: "Documentation" };

/**
 * The index is docs/README.md itself, links rewritten to /docs routes — so
 * the page a reader browses and the page GitHub shows are the same file, and
 * a doc can't be listed in one and missing from the other. Its `# ` heading
 * becomes the page header; everything under it renders as written.
 */
export default async function DocsIndexPage() {
  await requireUser();
  const [index, total] = await Promise.all([getDocsIndex(), countDocs()]);
  const { title, body } = splitTitle(index);

  return (
    <div>
      <PageHeader eyebrow="Documentation" title={title ?? "Documentation"}>
        <p className="mt-3 max-w-prose text-sm text-ink-faint">
          {total} pages, kept in the repo under{" "}
          <span className="font-mono">docs/</span> and rendered here — a doc
          updated in a pull request is live the moment it deploys.
        </p>
      </PageHeader>
      <div className="post-md docs-md mt-10">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{body}</ReactMarkdown>
      </div>
    </div>
  );
}

/** A leading `# Title` line, lifted out so the page header can carry it. */
function splitTitle(markdown: string): { title: string | null; body: string } {
  const m = markdown.match(/^\s*#[ \t]+(.+?)[ \t#]*(?:\r?\n|$)/);
  if (!m) return { title: null, body: markdown };
  return { title: m[1], body: markdown.slice(m[0].length) };
}
