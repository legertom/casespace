import Link from "next/link";
import { DEPARTMENT_LABELS, STATUS_LABELS } from "@/lib/domain";
import { offersRoiButton, roiCoachAction } from "@/lib/roi";
import { isReadyToConfirm } from "@/lib/ready-to-confirm";
import type { UseCaseDetail } from "@/server/use-case-queries";
import { InlineField } from "@/components/record/inline-field";
import {
  CommunityBadge,
  ReadyToConfirmBadge,
  StatusBadge,
} from "@/components/status-badge";
import { Coachmark } from "@/components/coachmark";
import { AvatarStack, type AvatarPerson } from "@/components/ui/avatar";
import { PersonLinks } from "@/components/person-link";
import { LaunchButton } from "@/components/record/launch-button";
import { ActionBand, BIG_BUTTON } from "@/components/record/action-band";

/**
 * Breadcrumb, title, badges, and the record-level actions — plus the
 * editing hint and the gate-rejection note, which only editors see.
 */
export function RecordHeader({
  uc,
  record,
  editable,
  mine,
  faces,
  canLaunch = false,
}: {
  uc: UseCaseDetail;
  record: { id: string; title: string };
  editable: boolean;
  /** The credited authors' faces, in credit order. */
  faces: AvatarPerson[];
  /** The viewer owns, authored, or logged this record — not merely an admin who can edit it. */
  mine: boolean;
  /** offersLaunchButton, decided by the page — the server re-checks the move. */
  canLaunch?: boolean;
}) {
  // Score the ROI with the Coach, or have it reviewed for confirmation —
  // one door, labelled by what the record still needs. See lib/roi.
  const roiAction = roiCoachAction(uc, editable);
  // The ROI nudge is for the person whose record it is: an admin who can edit
  // everything would otherwise meet it on every unscored record they open.
  const nudgeRoi = roiAction === "score" && mine;
  // The record's next step as a big band under the title: Move to Launched
  // before launch, Score the ROI once it is live with no number yet. Both
  // are for the record's own people. While one shows, the small buttons in
  // the row drop their hint bubbles, which would otherwise sit on the band,
  // and the row's Score button steps aside for the band's.
  const roiBand = offersRoiButton(uc, { mine, editable });
  const band = canLaunch || roiBand;

  const discovery = (
    <Link
      href={`/coach?intent=discovery&useCase=${uc.id}`}
      className="btn-secondary"
    >
      Work this problem with Coach
    </Link>
  );

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-5">
        <div className="min-w-0 max-w-3xl">
          <p className="text-sm text-ink-muted">
            <Link href="/use-cases" className="hover:text-accent-deep">
              Use cases
            </Link>
            <span aria-hidden className="mx-2 text-ink-faint">/</span>
            {uc.department ? (
              <Link
                href={`/use-cases?department=${uc.department}`}
                className="hover:text-accent-deep"
              >
                {DEPARTMENT_LABELS[uc.department]}
              </Link>
            ) : (
              "Unassigned"
            )}
            {uc.teamName && uc.teamName !== (uc.department ? DEPARTMENT_LABELS[uc.department] : null) && (
              <>
                <span aria-hidden className="mx-2 text-ink-faint">/</span>
                {uc.teamName}
              </>
            )}
          </p>
          <InlineField
            record={record}
            field="title"
            label="Title"
            value={uc.title}
            editor={{ kind: "text" }}
            canEdit={editable}
            required
          >
            <h1 className="mt-2 font-serif text-4xl leading-[1.1] tracking-tight md:text-5xl">
              {uc.title}
            </h1>
          </InlineField>
          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <StatusBadge status={uc.status} />
            {/* Shown to everyone: it is derived from the status and checklist
                the page already shows everyone, and it tells the record's own
                people that the ball is in Kate's court. */}
            {isReadyToConfirm(uc) && <ReadyToConfirmBadge />}
            {!uc.inProgram && <CommunityBadge />}
            {uc.rejectionReason && editable && (
              <span className="text-sm text-flag">
                Rejected at the gate — see note below
              </span>
            )}
          </div>
          {uc.authors.length > 0 && (
            <div className="mt-5 flex items-center gap-3">
              <AvatarStack people={faces} size="md" max={5} />
              <p className="text-sm text-ink-muted">
                Built by{" "}
                <span className="font-medium text-ink">
                  <PersonLinks people={uc.authors} />
                </span>
              </p>
            </div>
          )}
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          {/* Open to anyone who can see the record, unlike the two beside it:
              thinking about somebody else's problem with them is not an edit,
              and the checkpoint it produces is the thinker's own note. Its
              hint steps aside while the ROI one is showing — two marks on one
              row point at nothing. */}
          {nudgeRoi || band ? (
            discovery
          ) : (
            <Coachmark id="work-this-problem" note="Feeling stuck? Try this button">
              {discovery}
            </Coachmark>
          )}
          {roiAction === "score" && !roiBand && (band ? (
            <Link href={`/coach?review=${uc.id}`} className="btn-primary">
              Score the ROI with the Coach
            </Link>
          ) : (
            <Coachmark
              id={`score-roi-${uc.id}`}
              note="Not scored yet. The Coach walks you through Kate's three steps and drafts the record for you to confirm."
            >
              <Link
                href={`/coach?review=${uc.id}`}
                className="btn-primary"
              >
                Score the ROI with the Coach
              </Link>
            </Coachmark>
          ))}
          {roiAction === "review" && (
            <Link
              href={`/coach?review=${uc.id}`}
              className="btn-secondary"
            >
              Review the ROI for confirmation
            </Link>
          )}
          {editable && (
            <Link
              href={`/use-cases/${uc.id}/edit`}
              className="btn-secondary"
            >
              Edit everything
            </Link>
          )}
        </div>
      </div>

      {canLaunch && <LaunchButton id={uc.id} current={uc.status} />}
      {roiBand && (
        <ActionBand
          label="Score the ROI"
          title="Has it paid off?"
          actions={
            <Link
              href={`/coach?review=${uc.id}`}
              className={`btn-primary ${BIG_BUTTON}`}
            >
              Score the ROI with the Coach
            </Link>
          }
        >
          It&apos;s {STATUS_LABELS[uc.status]}, but nobody has worked out its
          ROI yet. The Coach takes you through Kate&apos;s three steps (before,
          after, and what it took to build) and drafts the numbers for you to
          confirm. Kate can&apos;t confirm it until they&apos;re in.
        </ActionBand>
      )}

      {editable && (
        <p className="mt-6 rounded-md bg-surface px-3 py-2 text-sm text-ink-muted">
          Click any field to edit it in place. Highlight any text to ask the
          Coach about it.
        </p>
      )}

      {uc.rejectionReason && editable && (
        <div className="mt-6 max-w-2xl rounded-r-md border-l-2 border-flag bg-flag-wash px-4 py-3">
          <p className="text-sm">
            <strong>Rejected at the Qualified gate.</strong>{" "}
            {uc.rejectionReason}
          </p>
        </div>
      )}
    </>
  );
}
