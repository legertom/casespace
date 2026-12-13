import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import type { UIMessage } from "ai";
import { getDb } from "@/db/client";
import { coachChats } from "@/db/schema";
import { resolveChatIntent, sanitizeRecordId } from "@/lib/ai/coach-intent";
import { AI_NOT_CONFIGURED_MESSAGE, aiConfigured } from "@/lib/ai/config";
import { requireUser } from "@/lib/current-user";
import type { CoachIntent } from "@/lib/domain";
import { fmtDateShort } from "@/lib/format";
import { CoachChat } from "@/components/coach/coach-chat";
import { CoachIcon } from "@/components/coach/coach-icon";

export const metadata = { title: "Coach" };
export const maxDuration = 120;

export default async function CoachPage({
  searchParams,
}: {
  searchParams: Promise<{
    chat?: string;
    intent?: string;
    review?: string;
    useCase?: string;
  }>;
}) {
  const user = await requireUser();
  const raw = await searchParams;
  const { chat, intent } = raw;
  // Both of these end up inside the kickoff message, so a mailed link could
  // put arbitrary text into the conversation it opens. A non-UUID is treated
  // as absent — the page opens a plain chat instead. See sanitizeRecordId.
  const review = sanitizeRecordId(raw.review) ?? undefined;
  const useCase = sanitizeRecordId(raw.useCase) ?? undefined;
  const db = getDb();

  const recent = await db
    .select({
      id: coachChats.id,
      title: coachChats.title,
      updatedAt: coachChats.updatedAt,
    })
    .from(coachChats)
    .where(eq(coachChats.userId, user.id))
    .orderBy(desc(coachChats.updatedAt))
    .limit(12);

  let initialMessages: UIMessage[] | undefined;
  let chatId = chat;
  // A reopened chat carries its own intent and context forward. The URL that
  // opened it is long gone by then — /coach?chat=<id> says nothing about the
  // mode — so the row decides, here as in the route. See lib/ai/coach-intent.
  let storedIntent: CoachIntent | null = null;
  let storedUseCaseId: string | null = null;
  if (chatId) {
    const [row] = await db
      .select()
      .from(coachChats)
      .where(eq(coachChats.id, chatId));
    if (row && row.userId === user.id) {
      initialMessages = row.messages as UIMessage[];
      storedIntent = row.intent;
      storedUseCaseId = row.useCaseId;
    } else {
      chatId = undefined;
    }
  }
  if (!chatId) chatId = crypto.randomUUID();

  // `review` is its own door and brings a record with it. Of the rest, only
  // wizard and discovery are openable straight from a URL; anything else is a
  // plain question.
  const requestedIntent: CoachIntent = review
    ? "roi_review"
    : intent === "discovery" || intent === "wizard"
      ? intent
      : "qa";
  const chatIntent = resolveChatIntent(storedIntent, requestedIntent);
  // Mirrors the route: a chat that already exists keeps the record it was
  // opened from, and the URL only speaks for a brand-new one.
  const useCaseId = initialMessages
    ? (storedUseCaseId ?? undefined)
    : (useCase || undefined);

  // A conversation only kicks itself off when it is new. Discovery opens with
  // the smallest possible ask — the intimidating version of this prompt is one
  // that implies you should already know what you want built.
  const kickoff = initialMessages?.length
    ? undefined
    : review
      ? `Work through the ROI for use case ${review} with me. Read the record first. If its plan or its measurement is incomplete, walk me through Kate's method from wherever it stands — one question at a time — and propose the update when we're done. If it's complete, check it against the confirmation bar and produce the Kate-ready packet.`
      : chatIntent === "discovery"
        ? useCaseId
          ? `Help me work through the problem behind use case ${useCaseId}. Start with what I'm trying to get out of it. Don't assume the answer is to build more AI.`
          : "Help me work through an AI opportunity. Start with what I'm working on. Don't assume the answer is to build AI."
        : chatIntent === "wizard"
          ? "Walk me through logging a new use case."
          : undefined;

  return (
    <div className="grid h-[calc(100vh-9.5rem)] grid-cols-1 gap-6 lg:grid-cols-[16rem_1fr] lg:gap-8">
      <aside className="hidden min-h-0 flex-col rounded-xl bg-surface p-4 lg:flex">
        <div className="flex items-center gap-2.5 px-1">
          <span
            aria-hidden
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-ink text-paper"
          >
            <CoachIcon className="size-3.5" />
          </span>
          <h1 className="font-serif text-2xl tracking-tight text-ink">The Coach</h1>
        </div>
        <Link href="/coach" className="btn-primary mt-5 w-full">
          New conversation
        </Link>
        <div className="-mx-1 mt-6 min-h-0 flex-1 overflow-y-auto px-1">
          <h2 className="eyebrow px-2">
            Recent
          </h2>
          <ul className="mt-2 space-y-0.5">
            {recent.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/coach?chat=${c.id}`}
                  aria-current={c.id === chat ? "page" : undefined}
                  className={`block truncate rounded-md px-2.5 py-2 text-sm transition-colors ${c.id === chat ? "bg-paper font-medium text-ink shadow-card" : "text-ink-muted hover:bg-paper hover:text-ink"}`}
                >
                  {c.title}
                  <span className="ml-1.5 text-xs font-normal text-ink-faint">
                    {fmtDateShort(c.updatedAt)}
                  </span>
                </Link>
              </li>
            ))}
            {recent.length === 0 && (
              <li className="px-2.5 py-2 text-sm text-ink-faint">
                No conversations yet.
              </li>
            )}
          </ul>
        </div>
      </aside>

      <div className="min-h-0">
        {aiConfigured() ? (
          <div className="card h-full overflow-hidden">
            <CoachChat
              key={chatId}
              chatId={chatId}
              initialMessages={initialMessages}
              kickoff={kickoff}
              intent={chatIntent}
              useCaseId={useCaseId}
              isAdmin={user.role === "admin"}
            />
          </div>
        ) : (
          <div className="max-w-lg rounded-xl border border-dashed border-hairline-strong bg-surface p-8">
            <span
              aria-hidden
              className="flex size-10 items-center justify-center rounded-full bg-ink text-paper"
            >
              <CoachIcon className="size-4" />
            </span>
            <p className="mt-4 font-serif text-2xl tracking-tight text-ink">
              The Coach isn&rsquo;t awake yet.
            </p>
            <p className="mt-2 text-ink-muted">{AI_NOT_CONFIGURED_MESSAGE}</p>
            <p className="mt-4 text-sm text-ink-muted">
              Meanwhile, the{" "}
              <Link
                href="/use-cases/new/form"
                className="font-medium text-accent-deep underline underline-offset-2"
              >
                form door
              </Link>{" "}
              works without AI.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
