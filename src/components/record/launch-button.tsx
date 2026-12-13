"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { STATUS_LABELS, type UcStatus } from "@/lib/domain";
import type { ActionResult } from "@/server/actions";
import { setStatusAction } from "@/server/actions";
import { ErrorNote } from "@/components/error-note";
import { ActionBand, BIG_BUTTON } from "@/components/record/action-band";

/**
 * The big "Move to Launched" band at the top of a record page — the one move
 * most people make, so it does not hide in the sidebar's status dropdown.
 * Who sees it is offersLaunchButton (lib/permissions); the server re-checks
 * the move through the same setStatusAction the dropdown uses, so the status
 * log and the ROI bells stay exactly as they were.
 *
 * Two clicks, not one: a button this size gets hit by accident, and a status
 * change is a line in the record's history.
 */
export function LaunchButton({
  id,
  current,
}: {
  id: string;
  current: UcStatus;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<ActionResult | null>(null);

  function launch() {
    setError(null);
    startTransition(async () => {
      const res = await setStatusAction(id, "launched");
      if (res.error) setError(res);
      else router.refresh();
    });
  }

  return (
    <ActionBand
      label="Move to Launched"
      title={asking ? "Is it in use now?" : "Is it live?"}
      actions={
        asking ? (
          <>
            <button
              type="button"
              onClick={launch}
              disabled={pending}
              className={`btn-primary ${BIG_BUTTON} disabled:opacity-60`}
            >
              {pending ? "Moving…" : "Yes, it's launched"}
            </button>
            <button
              type="button"
              onClick={() => setAsking(false)}
              disabled={pending}
              className="btn-secondary px-6 py-4 text-lg"
            >
              Not yet
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setAsking(true)}
            className={`btn-primary ${BIG_BUTTON}`}
          >
            Move to Launched
          </button>
        )
      }
      footer={error && <ErrorNote result={error} />}
    >
      {asking
        ? "Launched means people are using it for real work, not just testing it. Kate reviews launched workflows for the Qualified gate next."
        : `It's at ${STATUS_LABELS[current]} now. Once people are using it, move it to Launched. That puts it in line for Kate's Qualified review.`}
    </ActionBand>
  );
}
