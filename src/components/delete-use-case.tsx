"use client";

import { useId, useState, useTransition } from "react";
import type { ActionResult } from "@/server/actions";
import { deleteUseCaseAction } from "@/server/actions";
import { DELETE_CONFIRMATION_WORD, isDeleteConfirmed } from "@/lib/trash";
import { ErrorNote } from "./error-note";

/**
 * The last thing on a record page, below Activity: a red panel with a red
 * button, and a box that wants the word "delete" typed before it will go.
 * Deliberately at the bottom and deliberately slow. It is a soft delete (an
 * admin can restore from /trash), but to the person clicking it the record is
 * gone, and it should feel that way.
 *
 * The word is checked again on the server (lib/trash), so the box is a rule,
 * not just a decoration.
 */
export function DeleteUseCase({ id, title }: { id: string; title: string }) {
  const [confirming, setConfirming] = useState(false);
  const [typed, setTyped] = useState("");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<ActionResult | null>(null);
  const headingId = useId();
  const inputId = useId();
  const confirmed = isDeleteConfirmed(typed);

  function cancel() {
    setConfirming(false);
    setTyped("");
    setError(null);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!confirmed || pending) return;
    setError(null);
    startTransition(async () => {
      const res = await deleteUseCaseAction(id, typed);
      if (res?.error) setError(res);
    });
  }

  return (
    <section
      aria-labelledby={headingId}
      className="rounded-lg border border-danger/30 bg-danger-wash/40 p-5"
    >
      <h2 id={headingId} className="font-serif text-xl tracking-tight text-ink">
        Delete this use case
      </h2>
      <p className="mt-1.5 max-w-prose text-sm leading-relaxed text-ink-muted">
        It leaves the casebook, every count, and search straight away, along
        with its links and comments. If it was a mistake, an admin can
        restore it from the trash.
      </p>

      {!confirming ? (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="mt-4 inline-flex items-center justify-center rounded-md bg-danger px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-danger-deep"
        >
          Delete use case
        </button>
      ) : (
        <form onSubmit={submit} className="mt-4 max-w-md space-y-3">
          <label htmlFor={inputId} className="block text-sm text-ink">
            To delete <strong className="font-medium">{title}</strong>, type{" "}
            <kbd className="rounded border border-hairline-strong bg-paper px-1.5 py-0.5 font-mono text-[0.8125rem] text-danger">
              {DELETE_CONFIRMATION_WORD}
            </kbd>{" "}
            below.
          </label>
          <input
            id={inputId}
            type="text"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            autoFocus
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            disabled={pending}
            placeholder={DELETE_CONFIRMATION_WORD}
            className="w-full rounded-md border border-hairline-strong bg-paper px-3 py-2 text-sm text-ink placeholder:text-ink-faint/60 focus:border-danger"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={!confirmed || pending}
              className="inline-flex items-center justify-center rounded-md bg-danger px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-danger-deep disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-danger"
            >
              {pending ? "Deleting…" : "Delete this use case"}
            </button>
            <button
              type="button"
              onClick={cancel}
              disabled={pending}
              className="btn-secondary px-4 py-2"
            >
              Keep it
            </button>
          </div>
          {error && <ErrorNote result={error} />}
        </form>
      )}
    </section>
  );
}
