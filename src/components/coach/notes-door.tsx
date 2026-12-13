"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { proposalToCreateInput } from "@/lib/ai/proposal";
import { parseNotesAction } from "@/server/actions-ai";

export function NotesDoor() {
  const router = useRouter();
  const [notes, setNotes] = useState("");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        startTransition(async () => {
          const res = await parseNotesAction(notes);
          if (res.error) {
            setError(res.error);
            return;
          }
          if (res.proposal) {
            sessionStorage.setItem(
              "casespace-prefill",
              JSON.stringify({
                input: proposalToCreateInput(res.proposal),
                source: "notes",
                proposalRef: res.proposalRef,
                proposedTeamName: res.proposal.team ?? null,
              }),
            );
            router.push("/use-cases/new/review");
          }
        });
      }}
    >
      <label htmlFor="notes" className="eyebrow block">
        Your notes
      </label>
      <textarea
        id="notes"
        rows={12}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Paste anything — the messier the better. Names, tools, numbers, steps…"
        className="mt-2 w-full resize-y rounded-md border border-hairline-strong bg-paper px-3.5 py-3 text-sm leading-relaxed text-ink placeholder:text-ink-faint transition-colors focus:border-accent"
      />
      <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
        <button
          type="submit"
          disabled={pending || notes.trim().length < 20}
          className="btn-primary disabled:pointer-events-none disabled:opacity-60"
        >
          {pending ? "Reading your notes…" : "Parse into a draft"}
        </button>
        {pending && (
          <span className="text-sm text-ink-faint" role="status">
            Extracting only what the notes support — no invented numbers.
          </span>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-4 rounded-r-md border-l-2 border-accent bg-accent-wash px-4 py-3 text-sm text-ink">
          {error}
        </p>
      )}
    </form>
  );
}
