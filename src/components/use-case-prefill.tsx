"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import type { ActionResult, ProposalLearning } from "@/server/actions";
import { computeGapFlags } from "@/lib/gap-flags";
import type { UseCaseCreateInput } from "@/lib/use-case-input";
import type { Department } from "@/lib/domain";
import { UseCaseForm, type EltOrgOption, type TeamOption } from "./use-case-form";
import type { PersonOption } from "./people-picker";

interface Props {
  people: PersonOption[];
  teams: TeamOption[];
  eltOrgs: EltOrgOption[];
  /** The signed-in user's own team, used only where the handoff left team blank. */
  defaultTeam?: TeamOption | null;
  onSubmit: (
    input: UseCaseCreateInput,
    source: "form" | "wizard" | "notes" | "discovery",
    learning?: ProposalLearning,
  ) => Promise<ActionResult>;
}

interface PrefillPayload {
  input: Partial<UseCaseCreateInput>;
  source?: "wizard" | "notes" | "discovery";
  /** Ties what saves here back to what the AI proposed — see coach_events. */
  proposalRef?: string;
  /** The team the proposal named, before any picker resolved it to an id. */
  proposedTeamName?: string | null;
}

/**
 * The review screen the AI doors converge on: the full form, pre-filled, with
 * gap flags on top.
 *
 * The handoff lives in sessionStorage, which the server can't see, so this
 * renders in the browser only. Rendered on the server too, the HTML would hold
 * the blank form while the first client render held the pre-filled one — a
 * hydration mismatch. A full page load leaves this spot empty until React
 * hydrates; arriving by client-side navigation (how both doors get here)
 * shows the form on the first render.
 */
export function PrefillUseCaseForm(props: Props) {
  const inBrowser = useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );
  return inBrowser ? <PrefillReview {...props} /> : null;
}

/** Being in the browser never changes, so there is nothing to listen to. */
function subscribeToNothing() {
  return () => {};
}

/**
 * Reads the handoff from sessionStorage exactly once, as it mounts: the form
 * takes its initial values on mount, so the payload must be in hand first.
 */
function PrefillReview({
  people,
  teams,
  eltOrgs,
  defaultTeam,
  onSubmit,
}: Props) {
  const [payload] = useState<PrefillPayload | null>(() => {
    try {
      const raw = sessionStorage.getItem("casespace-prefill");
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object"
        ? "input" in parsed
          ? (parsed as PrefillPayload)
          : { input: parsed as Partial<UseCaseCreateInput> }
        : null;
    } catch {
      return null;
    }
  });

  const handoff = payload?.input ?? {};
  const source = payload?.source ?? "wizard";
  // Fall back to the user's own team, but never override what the handoff
  // named — and never pair it with a department it doesn't belong to.
  const useDefaultTeam =
    defaultTeam != null &&
    !handoff.teamId &&
    (!handoff.department || handoff.department === defaultTeam.department);
  const initial: Partial<UseCaseCreateInput> = useDefaultTeam
    ? {
        ...handoff,
        department: defaultTeam.department,
        teamId: defaultTeam.id,
      }
    : handoff;
  const gaps = payload ? computeGapFlags(initial) : [];

  return (
    <div>
      {payload ? (
        <div className="mb-6 max-w-3xl rounded-lg border border-accent/20 bg-wash p-5 md:px-6">
          <p className="text-sm font-semibold text-ink">
            Review before saving — nothing is logged yet.
          </p>
          {gaps.length > 0 ? (
            <>
              <p className="mt-1 text-sm text-ink-muted">
                Gaps worth closing while you&rsquo;re here:
              </p>
              <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-sm text-ink-muted marker:text-accent">
                {gaps.map((g) => (
                  <li key={g}>{g}</li>
                ))}
              </ul>
            </>
          ) : (
            <p className="mt-1 text-sm text-ink-muted">
              No gaps flagged. Read it over and save.
            </p>
          )}
          <p className="mt-3 text-sm text-ink-muted">
            Prefer to fill the holes conversationally?{" "}
            <Link
              href="/coach?intent=wizard"
              className="font-medium text-accent-deep underline underline-offset-2"
            >
              Hand it to the Coach.
            </Link>
          </p>
        </div>
      ) : (
        <p className="mb-6 max-w-3xl rounded-lg bg-surface px-5 py-3 text-sm text-ink-muted">
          Nothing handed off — starting a blank form.
        </p>
      )}
      <UseCaseForm
        people={people}
        teams={teams}
        eltOrgs={eltOrgs}
        initial={initial}
        mode="create"
        submitLabel="Log use case"
        // What the human changed on the way through is the clearest read we
        // get on how well the AI door guessed, so the proposal rides along to
        // be diffed against what actually saves.
        onSubmit={(input) =>
          onSubmit(
            input,
            source,
            payload?.proposalRef
              ? {
                  proposalRef: payload.proposalRef,
                  proposed: handoff,
                  proposedTeamName: payload.proposedTeamName ?? null,
                }
              : undefined,
          )
        }
      />
    </div>
  );
}
