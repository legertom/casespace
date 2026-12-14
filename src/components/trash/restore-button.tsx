"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ErrorNote } from "@/components/error-note";
import type { ActionResult } from "@/server/actions";
import { restoreUseCaseAction } from "@/server/actions";

/**
 * Restore one record from the trash, then open it — so the admin sees it is
 * back, with "Restored from the trash" at the top of its Activity. Admin-only,
 * enforced by the action.
 */
export function RestoreButton({ id, title }: { id: string; title: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<ActionResult | null>(null);

  function restore() {
    setError(null);
    startTransition(async () => {
      const res = await restoreUseCaseAction(id);
      if (res.error) setError(res);
      else router.push(`/use-cases/${id}`);
    });
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <button
        type="button"
        onClick={restore}
        disabled={pending}
        aria-label={`Restore ${title}`}
        className="btn-secondary whitespace-nowrap px-3.5 py-1.5"
      >
        {pending ? "Restoring…" : "Restore"}
      </button>
      {error && <ErrorNote result={error} className="max-w-xs text-left" />}
    </div>
  );
}
