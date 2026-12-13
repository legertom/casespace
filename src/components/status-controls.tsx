"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  STATUSES,
  STATUS_LABELS,
  canSetStatus,
  type Role,
  type UcStatus,
} from "@/lib/domain";
import type { ActionResult } from "@/server/actions";
import { rejectGateAction, setStatusAction } from "@/server/actions";
import { ErrorNote } from "./error-note";

interface Props {
  id: string;
  current: UcStatus;
  role: Role;
  /** canMoveUseCaseStatus, decided by the page — the server re-checks it. */
  canMove: boolean;
  /** Open items from the ROI checklist — warns (never blocks) on confirmation. */
  roiGaps?: string[];
}

export function StatusControls({ id, current, role, canMove, roiGaps = [] }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<ActionResult | null>(null);
  const [target, setTarget] = useState<UcStatus | "">("");
  const [note, setNote] = useState("");
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");

  const actorRole: Role = canMove ? role : "viewer";
  const options = STATUSES.filter((s) => canSetStatus(actorRole, current, s));
  if (options.length === 0 && role !== "admin") return null;

  const confirming = target === "confirmed_positive_roi";

  function apply() {
    if (!target) return;
    if (confirming && !note.trim()) return;
    setError(null);
    startTransition(async () => {
      const res = await setStatusAction(id, target as UcStatus, note.trim() || undefined);
      if (res.error) setError(res);
      else {
        setTarget("");
        setNote("");
        router.refresh();
      }
    });
  }

  function reject() {
    setError(null);
    startTransition(async () => {
      const res = await rejectGateAction(id, reason);
      if (res.error) setError(res);
      else {
        setRejecting(false);
        setReason("");
        router.refresh();
      }
    });
  }

  return (
    <div className="card space-y-4 p-5">
      <h2 className="eyebrow">Move it forward</h2>
      {options.length > 0 && (
        <div className="space-y-2">
          <select
            aria-label="New status"
            value={target}
            onChange={(e) => setTarget(e.target.value as UcStatus | "")}
            className="w-full rounded-md border border-hairline-strong bg-paper px-3 py-2 text-sm placeholder:text-ink-faint focus:border-accent"
          >
            <option value="">Change status…</option>
            {options.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
                {s === "qualified"
                  ? " (records Kate's approval)"
                  : s === "confirmed_positive_roi"
                    ? " (counts toward the 15)"
                    : ""}
              </option>
            ))}
          </select>
          {target && (
            <>
              {confirming ? (
                <>
                  {roiGaps.length > 0 && (
                    <div className="rounded-r-md border-l-2 border-flag bg-flag-wash px-3 py-2.5 text-sm">
                      <p className="font-medium text-ink">
                        Heads up — the ROI checklist still lists:
                      </p>
                      <ul className="mt-1 list-disc space-y-0.5 pl-5 text-ink-muted">
                        {roiGaps.map((g) => (
                          <li key={g}>{g}</li>
                        ))}
                      </ul>
                      <p className="mt-1 text-ink-muted">
                        You can still confirm — the call is yours.
                      </p>
                    </div>
                  )}
                  <label
                    htmlFor="annual-roi-note"
                    className="block text-sm font-medium text-ink"
                  >
                    Annual ROI (required)
                  </label>
                  <textarea
                    id="annual-roi-note"
                    placeholder="State the measured annual ROI — this line rolls up into the end-of-year wins report."
                    rows={3}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="w-full rounded-md border border-hairline-strong bg-paper px-3 py-2 text-sm placeholder:text-ink-faint focus:border-accent"
                  />
                </>
              ) : (
                <input
                  aria-label="Note (optional)"
                  placeholder="Note (optional)"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full rounded-md border border-hairline-strong bg-paper px-3 py-2 text-sm placeholder:text-ink-faint focus:border-accent"
                />
              )}
              <button
                type="button"
                onClick={apply}
                disabled={pending || (confirming && !note.trim())}
                className="btn-primary w-full disabled:opacity-60"
              >
                {pending ? "Applying…" : `Move to ${STATUS_LABELS[target as UcStatus]}`}
              </button>
            </>
          )}
        </div>
      )}

      {role === "admin" && (current === "launched" || current === "qualified") && (
        <div className="border-t border-hairline pt-4">
          {!rejecting ? (
            <button
              type="button"
              onClick={() => setRejecting(true)}
              className="text-sm text-ink-muted underline-offset-2 hover:text-flag hover:underline"
            >
              Reject at the Qualified gate…
            </button>
          ) : (
            <div className="space-y-2">
              <textarea
                aria-label="Rejection reason"
                placeholder="Why isn't this ready? The reason stays visible to its editors."
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full rounded-md border border-hairline-strong bg-paper px-3 py-2 text-sm placeholder:text-ink-faint focus:border-accent"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={reject}
                  disabled={pending || !reason.trim()}
                  className="rounded-md bg-flag px-3.5 py-1.5 text-sm font-medium text-white transition-colors hover:bg-ink disabled:opacity-60"
                >
                  Reject with reason
                </button>
                <button
                  type="button"
                  onClick={() => setRejecting(false)}
                  className="btn-secondary px-3.5 py-1.5"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {error && <ErrorNote result={error} />}
    </div>
  );
}
