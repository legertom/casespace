"use server";

import { generateText, Output } from "ai";
import {
  AI_NOT_CONFIGURED_MESSAGE,
  MODELS,
  aiConfigured,
  gatewayOptions,
} from "@/lib/ai/config";
import {
  proposalChangesSchema,
  proposalPatchToUpdateInput,
  proposalSchema,
  proposalToCreateInput,
  type Proposal,
} from "@/lib/ai/proposal";
import { recordAiUsage } from "@/lib/ai/usage";
import { requireUser } from "@/lib/current-user";
import { computeGapFlags } from "@/lib/gap-flags";
import { canCreateUseCase } from "@/lib/permissions";
import { parseRoiWorksheet } from "@/lib/roi-worksheet";
import type { Department } from "@/lib/domain";
import type { UseCaseCreateInput, UseCaseUpdateInput } from "@/lib/use-case-input";
import type { ActionResult } from "./actions";
import { recordProposed } from "./coach-events";
import { failure } from "./guards";
import {
  createUseCase,
  resolveTeamId,
  updateUseCase,
} from "./use-case-service";

export interface ParseNotesResult extends ActionResult {
  proposal?: Proposal;
  gaps?: string[];
  /** Ties the draft to what eventually saves — see coach_events. */
  proposalRef?: string;
}

/**
 * Door 2 — parse freeform notes into a pre-filled draft with gap flags.
 * Extraction only pre-fills what it can defend; the human reviews before
 * anything saves.
 */
export async function parseNotesAction(notes: string): Promise<ParseNotesResult> {
  const user = await requireUser();
  if (!canCreateUseCase(user.role)) {
    return { error: "Only signed-in Clever employees can log use cases." };
  }
  if (!aiConfigured()) return { error: AI_NOT_CONFIGURED_MESSAGE };
  const trimmed = notes.trim();
  if (trimmed.length < 20) {
    return { error: "Paste a bit more — a sentence or two at minimum." };
  }

  // The ROI training module's "Copy for CaseSpace" text is a fixed format,
  // and a fixed format deserves a parser, not a model: its fields are read
  // exactly, in hours, with the module's dollar amounts dropped — and they
  // win over whatever the model makes of the same lines. See lib/roi-worksheet.
  const worksheet = parseRoiWorksheet(trimmed);

  try {
    const result = await generateText({
      model: MODELS.extract,
      output: Output.object({ schema: proposalSchema }),
      instructions: `Extract a use-case record from the notes for Clever's AI Enablement casebook.
Rules:
- Only fill fields the notes actually support. Leave everything else null/empty.
- NEVER invent numbers, names, or dates. If ROI numbers aren't in the notes, leave them null and set roiStatus to "not_yet_measurable".
- ROI is in hours and counts, never money: no dollar amount goes in any field. "10 hours a month" is baselineValue 10 per baselinePeriod month with baselineUnit "hours"; a rate is a percentage.
- People fields take full names exactly as written in the notes.
- Departments: business_operations, product_design, engineering, people, css (customer support & services), mss (marketing, sales & school success), finance_legal. Only set one if the notes make it clear.
- "currentSteps" is the existing workflow as an ordered list, only if the notes describe it.
- Keep the description in plain language, 1–3 sentences.`,
      prompt: trimmed,
      providerOptions: gatewayOptions(user.id, "notes_parser"),
    });

    await recordAiUsage({
      userId: user.id,
      feature: "notes_parser",
      model: MODELS.extract,
      inputTokens: result.totalUsage.inputTokens,
      outputTokens: result.totalUsage.outputTokens,
    });

    const proposal: Proposal = { ...result.output, ...worksheet };
    const gaps = computeGapFlags(proposalToCreateInput(proposal));
    // The notes door has no accept-as-is button — every draft goes through the
    // review form — so the extraction is logged here and judged by the diff.
    const proposalRef = crypto.randomUUID();
    await recordProposed({
      proposalRef,
      userId: user.id,
      door: "notes",
      proposed: {
        ...proposalToCreateInput(proposal),
        teamName: proposal.team ?? null,
      },
    });
    return { proposal, gaps, proposalRef };
  } catch (err) {
    return failure(err);
  }
}

export interface AcceptResult extends ActionResult {
  id?: string;
}

/** The human clicked "Log it" on a proposal card — the one and only write path. */
export async function acceptProposalAction(
  raw: unknown,
  source: "wizard" | "notes" | "discovery",
): Promise<AcceptResult> {
  const user = await requireUser();
  const parsed = proposalSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: "That proposal is missing its required title or description." };
  }
  const input: UseCaseCreateInput = proposalToCreateInput(parsed.data);
  input.teamId = await resolveTeamId(parsed.data.team, parsed.data.department);
  try {
    const id = await createUseCase(
      { id: user.id, role: user.role },
      input,
      source,
    );
    return { id };
  } catch (err) {
    return failure(err);
  }
}

/** The human accepted a proposed edit. Only the proposed fields change. */
export async function acceptUpdateProposalAction(
  id: string,
  rawChanges: unknown,
): Promise<AcceptResult> {
  const user = await requireUser();
  // Not proposalSchema.partial(): that fills in empty lists the proposal
  // never named, and an empty list clears. See proposalChangesSchema.
  const parsed = proposalChangesSchema.safeParse(rawChanges);
  if (!parsed.success) return { error: "That proposal didn't validate." };
  const c = parsed.data;

  const patch: UseCaseUpdateInput = proposalPatchToUpdateInput(c);
  if ("team" in c)
    patch.teamId = await resolveTeamId(c.team, c.department ?? null);

  try {
    await updateUseCase({ id: user.id, role: user.role }, id, patch);
    return { id };
  } catch (err) {
    return failure(err);
  }
}
