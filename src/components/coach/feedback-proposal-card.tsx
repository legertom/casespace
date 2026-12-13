"use client";

import { useState, useTransition } from "react";
import {
  DISMISSED_FEEDBACK,
  FEEDBACK_FILED,
  settledLine,
} from "@/lib/ai/decision";
import {
  FEEDBACK_KIND_LABELS,
  type FeedbackProposal,
} from "@/lib/ai/feedback-proposal";
import { acceptFeedbackProposalAction } from "@/server/actions-feedback";
import { CoachIcon } from "./coach-icon";

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  if (value === null || value === undefined || value === "") return null;
  return (
    <div className="flex gap-2 text-sm">
      <dt className="w-28 shrink-0 text-ink-faint">{label}</dt>
      <dd className="min-w-0 break-words">{value}</dd>
    </div>
  );
}

export function FeedbackProposalCard({
  proposal,
  onDecision,
  settled,
}: {
  proposal: FeedbackProposal;
  onDecision: (outcome: string) => void;
  /** The outcome recorded when this card was decided in an earlier sitting. */
  settled?: string;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [filed, setFiled] = useState(false);
  const [decided, setDecided] = useState(false);

  const isFiled = filed || settled === FEEDBACK_FILED;
  const isDecided = decided || settled !== undefined;

  return (
    <div className="card my-3 overflow-hidden p-4">
      {/* The band names what this is before anything else on the card:
          a proposal, waiting on a person. */}
      <div className="-mx-4 -mt-4 flex items-center gap-2 border-b border-hairline bg-wash px-4 py-2.5">
        <CoachIcon className="size-3.5 shrink-0 text-accent" />
        <p className="eyebrow text-accent-deep">
          Product feedback — nothing files without you
        </p>
      </div>
      <h3 className="mt-3.5 font-serif text-lg leading-snug tracking-tight text-ink">{proposal.summary}</h3>
      <dl className="mt-3 space-y-1 border-t border-hairline pt-3">
        <Row label="What happened" value={proposal.whatHappened} />
        <Row label="Expected" value={proposal.expected} />
        <Row label="Where" value={proposal.area} />
        {/* Labelled as the Coach's own, on the card as in the filed message —
            an admin should never have to guess which part a person said. */}
        <Row
          label="Coach's read"
          value={proposal.kind ? FEEDBACK_KIND_LABELS[proposal.kind] : null}
        />
      </dl>

      {isFiled ? (
        <p className="mt-3 border-t border-hairline pt-3 text-sm">
          Filed. The program admins see it on the feedback page.
        </p>
      ) : isDecided ? (
        <p className="mt-3 border-t border-hairline pt-3 text-sm text-ink-faint">
          {settled ? settledLine(settled) : "Decision recorded."}
        </p>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2 border-t border-hairline pt-3">
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              setError(null);
              startTransition(async () => {
                const res = await acceptFeedbackProposalAction(proposal);
                if (res.error) setError(res.error);
                else {
                  setFiled(true);
                  setDecided(true);
                  onDecision(FEEDBACK_FILED);
                }
              });
            }}
            className="btn-primary disabled:pointer-events-none disabled:opacity-60"
          >
            {pending ? "Filing…" : "File it"}
          </button>
          <button
            type="button"
            onClick={() => {
              setDecided(true);
              onDecision(DISMISSED_FEEDBACK);
            }}
            className="btn-secondary ml-auto"
          >
            Dismiss
          </button>
        </div>
      )}
      {error && (
        <p
          role="alert"
          className="mt-3 rounded-r-md border-l-2 border-accent bg-accent-wash px-3 py-2 text-sm text-ink"
        >
          {error}
        </p>
      )}
    </div>
  );
}
