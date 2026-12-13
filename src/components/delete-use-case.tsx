"use client";

import { useState, useTransition } from "react";
import type { ActionResult } from "@/server/actions";
import { deleteUseCaseAction } from "@/server/actions";
import { ErrorNote } from "./error-note";

export function DeleteUseCase({ id, title }: { id: string; title: string }) {
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<ActionResult | null>(null);

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="text-sm text-ink-muted underline-offset-2 hover:text-flag hover:underline"
      >
        Delete this use case
      </button>
    );
  }

  return (
    <div className="max-w-prose space-y-3 rounded-lg border border-flag/30 bg-flag-wash p-4 text-sm">
      <p className="text-ink">
        Remove <strong>{title}</strong> from the casebook? It&rsquo;s a soft
        delete — an admin can restore it from the database.
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const res = await deleteUseCaseAction(id);
              if (res?.error) setError(res);
            })
          }
          className="rounded-md bg-flag px-3.5 py-1.5 font-medium text-white transition-colors hover:bg-ink disabled:opacity-60"
        >
          {pending ? "Removing…" : "Yes, remove it"}
        </button>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="btn-secondary px-3.5 py-1.5"
        >
          Keep it
        </button>
      </div>
      {error && <ErrorNote result={error} className="mt-2" />}
    </div>
  );
}
