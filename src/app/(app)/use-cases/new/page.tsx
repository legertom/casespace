import Link from "next/link";
import { redirect } from "next/navigation";
import { AI_NOT_CONFIGURED_MESSAGE, aiConfigured } from "@/lib/ai/config";
import { requireUser } from "@/lib/current-user";
import { canCreateUseCase } from "@/lib/permissions";
import { PageHeader } from "@/components/ui/page-header";

export const metadata = { title: "Log a use case" };

function CoachIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-6"
      aria-hidden
    >
      <path d="M21 11.5a8.38 8.38 0 0 1-8.5 8.5 8.5 8.5 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 8.5-8.5 8.38 8.38 0 0 1 8.5 8.5Z" />
      <path d="M8.5 11.5h.01M12.5 11.5h.01M16.5 11.5h.01" />
    </svg>
  );
}

function NotesIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-6"
      aria-hidden
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
      <path d="M14 2v6h6" />
      <path d="M8.5 13.5h7M8.5 17h4.5" />
    </svg>
  );
}

function FormIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-6"
      aria-hidden
    >
      <path d="M4 5.5 5.5 7 8 4.5" />
      <path d="M4 12.5 5.5 14 8 11.5" />
      <path d="M4.5 19.5h.01" />
      <path d="M12 6h8M12 13h8M12 20h8" />
    </svg>
  );
}

/**
 * One door. The whole card is the link; the button at its foot is a visual
 * cue, not a second control, so each door is one tab stop. `primary` marks
 * the door the page wants most — the Coach when it's awake, else the form.
 */
function Card({
  href,
  title,
  icon,
  cta,
  primary = false,
  children,
}: {
  href: string;
  title: string;
  icon: React.ReactNode;
  cta: string;
  primary?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`card group flex flex-col p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-accent hover:shadow-lift md:p-7 ${
        primary ? "border-accent/40 ring-1 ring-accent/15" : ""
      }`}
    >
      <span
        className={`flex size-12 shrink-0 items-center justify-center rounded-lg transition-colors ${
          primary
            ? "bg-accent text-paper"
            : "bg-accent-wash text-accent-deep group-hover:bg-accent group-hover:text-paper"
        }`}
      >
        {icon}
      </span>
      <h2 className="mt-5 font-serif text-2xl leading-snug tracking-tight text-ink group-hover:text-accent-deep">
        {title}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-ink-muted">{children}</p>
      <span className="mt-auto pt-6">
        <span
          className={
            primary
              ? "btn-primary group-hover:bg-accent-deep"
              : "btn-secondary group-hover:border-accent group-hover:text-accent-deep"
          }
        >
          {cta}
          <span
            aria-hidden
            className="transition-transform duration-200 group-hover:translate-x-0.5"
          >
            &rarr;
          </span>
        </span>
      </span>
    </Link>
  );
}

export default async function NewUseCasePage({
  searchParams,
}: {
  searchParams: Promise<{ prefill?: string }>;
}) {
  const user = await requireUser();
  if (!canCreateUseCase(user.role)) redirect("/use-cases");

  // The AI doors used to converge here as ?prefill=1; keep old links working.
  const { prefill } = await searchParams;
  if (prefill === "1") redirect("/use-cases/new/review");

  const ai = aiConfigured();

  return (
    <div>
      <PageHeader
        eyebrow="Log a use case"
        title="Three ways in, one record"
        lede="All of them land as the same record. Only a title and a description are required, so save early and come back as the work evolves. Everything stays editable."
      />

      <div
        className={`mt-10 grid gap-5 ${ai ? "lg:grid-cols-3" : "md:grid-cols-2"}`}
      >
        {ai ? (
          <>
            <Card
              href="/coach?intent=wizard"
              title="Walk me through it"
              icon={<CoachIcon />}
              cta="Start with the Coach"
              primary
            >
              A guided conversation with the Coach — one question at a time,
              and nothing saves until you approve it. Best if you&rsquo;re
              starting from a blank page.
            </Card>
            <Card
              href="/use-cases/from-notes"
              title="Start from your notes"
              icon={<NotesIcon />}
              cta="Paste your notes"
            >
              Paste what you already have: Granola notes, a doc excerpt, a
              Slack thread. The parser pre-fills every field it can defend
              and flags the gaps. Best if the story is already written down
              somewhere.
            </Card>
          </>
        ) : (
          <div className="rounded-lg border border-dashed border-hairline-strong bg-surface p-6 text-sm text-ink-muted md:p-7">
            <p className="font-medium text-ink">
              The Coach and the notes parser are asleep.
            </p>
            <p className="mt-1">{AI_NOT_CONFIGURED_MESSAGE}</p>
          </div>
        )}
        <Card
          href="/use-cases/new/form"
          title="Fill in the form myself"
          icon={<FormIcon />}
          cta="Open the form"
          primary={!ai}
        >
          Every field in one place, each one explained. No AI involved.
          Quickest if you already know the workflow cold — two required
          fields, five minutes.
        </Card>
      </div>

      <p className="mt-10 rounded-lg bg-surface px-5 py-4 text-sm text-ink-muted">
        Working in your editor? Log use cases over MCP or the REST API —
        setup and tokens live on{" "}
        <Link
          href="/profile"
          className="font-medium text-accent-deep underline underline-offset-2"
        >
          your profile
        </Link>
        .
      </p>
    </div>
  );
}
