import Link from "next/link";
import { redirect } from "next/navigation";
import { AI_NOT_CONFIGURED_MESSAGE, aiConfigured } from "@/lib/ai/config";
import { requireUser } from "@/lib/current-user";
import { canCreateUseCase } from "@/lib/permissions";
import { NotesDoor } from "@/components/coach/notes-door";
import { PageHeader } from "@/components/ui/page-header";

export const metadata = { title: "Start from notes" };

export default async function FromNotesPage() {
  const user = await requireUser();
  if (!canCreateUseCase(user.role)) redirect("/use-cases");

  return (
    <div>
      <PageHeader
        eyebrow="Log a use case"
        title="Start from notes"
        lede={
          <>
            Paste whatever exists — meeting notes, a doc excerpt, a Slack
            thread, or the ROI training&rsquo;s &ldquo;Copy for CaseSpace&rdquo;
            text. The parser pre-fills every field it can defend and flags the
            gaps. You review everything before anything saves.
          </>
        }
      />
      {aiConfigured() ? (
        <div className="card mt-10 max-w-3xl p-6 md:p-8">
          <NotesDoor />
        </div>
      ) : (
        <div className="mt-10 max-w-3xl rounded-lg border border-dashed border-hairline-strong bg-surface p-5 text-sm text-ink-muted">
          {AI_NOT_CONFIGURED_MESSAGE} The{" "}
          <Link
            href="/use-cases/new/form"
            className="font-medium text-accent-deep underline underline-offset-2"
          >
            form door
          </Link>{" "}
          works without it.
        </div>
      )}
    </div>
  );
}
