import { hasDollarFigure } from "@/lib/showcase";
import { etDateString, roiGaps, SUCCESS_MET_LABELS } from "@/lib/domain";
import { fmtDate } from "@/lib/format";
import {
  actualChange,
  actualRoi,
  BASELINE_PERIODS,
  baselineUnitFor,
  ELAPSED_TIME_NUDGE,
  expectedChange,
  expectedRoi,
  fmtMeasure,
  fmtPct,
  looksLikeElapsedTime,
  pctRemoved,
  ROI_STEP_TITLES,
  ROI_TRAINING_URL,
  roiStepFor,
  VALUE_TYPE_CHOICES,
  VALUE_TYPE_LABELS,
  type RoiStep,
} from "@/lib/roi";
import { isReadyToConfirm } from "@/lib/ready-to-confirm";
import { isScored } from "@/lib/roi-scored";
import type { UseCaseDetail } from "@/server/use-case-queries";
import { Empty } from "@/components/record/empty";
import { InlineField } from "@/components/record/inline-field";
import { OutcomeReadout } from "@/components/record/outcome-readout";
import { RoiReadout } from "@/components/record/roi-readout";
import { ConfirmedRoiBadge } from "@/components/status-badge";

/**
 * Success & ROI, as Kate's three steps: the plan before building, expected
 * ROI at launch, actual ROI on the revisit date. All three are always on the
 * page — the baseline is editable at every stage, which it was not when the
 * measurement fields hid behind "not yet measurable" — and the step that
 * matches the record's stage opens first.
 *
 * The readouts come from lib/roi, the same function the form and the Coach
 * use, in hours. Nothing here is on the ROI checklist except what always
 * was; the gap list for a Qualified record is unchanged.
 */
export function RecordRoi({
  uc,
  record,
  editable,
}: {
  uc: UseCaseDetail;
  record: { id: string; title: string };
  editable: boolean;
}) {
  const netImpactHasDollars = hasDollarFigure(uc.netImpactStatement);
  const confirmed = uc.status === "confirmed_positive_roi";
  const gaps = roiGaps(uc);
  const open = roiStepFor({
    status: uc.status,
    revisitOn: uc.revisitOn,
    today: etDateString(new Date()),
    postValue: uc.postValue,
  });
  const expected = expectedRoi(uc);
  const actual = actualRoi(uc);
  const expChange = expectedChange(uc);
  const actChange = actualChange(uc);
  const timeSaved = uc.valueType === "time_saved";
  const outcome = uc.valueType === "outcome";
  const freeUnit = baselineUnitFor(uc.valueType) === null;
  const per = timeSaved && uc.baselinePeriod ? ` per ${uc.baselinePeriod}` : "";
  const removed = pctRemoved(uc.baselineValue, uc.expectedValue);
  /** "1 hour per month", "2 hours per month", "55%", "5.5 days per case". */
  const withUnit = (v: number) => {
    const unit = uc.baselineUnit ?? "";
    const u = unit === "hours" && v === 1 ? "hour" : unit;
    return `${fmtMeasure(v, u)}${per}`.trim();
  };

  return (
    // The "scored" bell lands here — see openNotificationAction.
    <section id="roi" className="scroll-mt-6">
      <h2 className="font-serif text-2xl leading-tight tracking-tight text-ink md:text-[1.75rem]">Success &amp; ROI</h2>
      <p className="mt-1.5 max-w-prose text-sm leading-relaxed text-ink-muted">
        Kate&rsquo;s method in three steps. Hours, counts and rates, never
        dollars.{" "}
        <a
          href={ROI_TRAINING_URL}
          target="_blank"
          rel="noopener"
          className="text-accent-deep underline underline-offset-2"
        >
          The training
        </a>{" "}
        walks through the same three, and the Coach button above walks
        through them with you.
      </p>

      <div className="mt-5 max-w-prose space-y-3">
        {/* ---------- 1 · before you build */}
        <StepBox n={1} open={open === 1}>
          <InlineField
            record={record}
            field="valueType"
            label="Kind of value"
            value={uc.valueType}
            editor={{
              kind: "select",
              options: VALUE_TYPE_CHOICES.map((v) => ({
                value: v,
                label: VALUE_TYPE_LABELS[v],
              })),
              empty: "Not sure yet",
            }}
            canEdit={editable}
          >
            <Line k="Value">
              {uc.valueType ? (
                VALUE_TYPE_LABELS[uc.valueType]
              ) : (
                <Empty>not chosen yet — time saved, an outcome, or revenue</Empty>
              )}
            </Line>
          </InlineField>
          <InlineField
            record={record}
            field="successCriterion"
            label="Success criterion"
            value={uc.successCriterion}
            editor={{ kind: "textarea", rows: 3 }}
            canEdit={editable}
          >
            <Line k="How we'll know">
              {uc.successCriterion ?? <Empty>none defined yet</Empty>}
            </Line>
          </InlineField>
          {(uc.baselineMetric || editable) && (
            <InlineField
              record={record}
              field="baselineMetric"
              label="What is measured"
              value={uc.baselineMetric}
              editor={{ kind: "text" }}
              canEdit={editable}
            >
              <Line k="Measuring">
                {uc.baselineMetric ?? (
                  <Empty>what you measure before and after</Empty>
                )}
              </Line>
            </InlineField>
          )}
          {editable && timeSaved && looksLikeElapsedTime(uc.baselineMetric) && (
            // A nudge, not a block: the value-type field above is the switch.
            <p role="note" className="rounded-r-md border-l-2 border-flag bg-flag-wash px-3 py-2 text-xs text-ink">
              {ELAPSED_TIME_NUDGE} Change &ldquo;Value&rdquo; above to
              Outcome and give it a unit.
            </p>
          )}
          {(uc.baselineValue !== null || editable) && (
            <InlineField
              record={record}
              field="baselineValue"
              label="Baseline value"
              value={uc.baselineValue}
              editor={{ kind: "number" }}
              canEdit={editable}
            >
              <Line k="Baseline">
                {uc.baselineValue !== null ? (
                  withUnit(uc.baselineValue)
                ) : (
                  <Empty>what it takes today, by hand</Empty>
                )}
                {uc.baselineEstimated === true
                  ? " (estimated)"
                  : uc.baselineEstimated === false
                    ? " (measured)"
                    : ""}
              </Line>
            </InlineField>
          )}
          {freeUnit && (uc.baselineUnit || editable) && (
            <InlineField
              record={record}
              field="baselineUnit"
              label="Unit"
              value={uc.baselineUnit}
              editor={{ kind: "text" }}
              canEdit={editable}
            >
              <Line k="Unit">
                {uc.baselineUnit ?? (
                  <Empty>
                    {outcome
                      ? "days per case, % of tickets… — with its basis"
                      : "hours, tickets, %…"}
                  </Empty>
                )}
              </Line>
            </InlineField>
          )}
          {timeSaved && (uc.baselinePeriod || editable) && (
            <InlineField
              record={record}
              field="baselinePeriod"
              label="Baseline period"
              value={uc.baselinePeriod}
              editor={{
                kind: "select",
                options: BASELINE_PERIODS.map((p) => ({ value: p, label: p })),
                empty: "—",
              }}
              canEdit={editable}
            >
              <Line k="Per">
                {uc.baselinePeriod ?? <Empty>week, month, quarter, or year</Empty>}
              </Line>
            </InlineField>
          )}
          {(uc.baselineEstimated !== null || editable) && (
            <InlineField
              record={record}
              field="baselineEstimated"
              label="Measured or estimated"
              value={uc.baselineEstimated}
              editor={{
                kind: "tri",
                yes: "Estimated — the calendar heuristic",
                no: "Measured",
                unset: "Not said",
              }}
              canEdit={editable}
            >
              <Line k="Basis">
                {uc.baselineEstimated === true
                  ? "Estimated. A stated estimate beats a missing baseline."
                  : uc.baselineEstimated === false
                    ? "Measured."
                    : <Empty>measured, or an estimate?</Empty>}
              </Line>
            </InlineField>
          )}
          {(uc.measurementMethod || editable) && (
            <InlineField
              record={record}
              field="measurementMethod"
              label="Measurement method"
              value={uc.measurementMethod}
              editor={{ kind: "textarea", rows: 2 }}
              canEdit={editable}
            >
              <Line k="Method">
                {uc.measurementMethod ?? (
                  <Empty>
                    how both numbers are captured — the same way both times
                  </Empty>
                )}
              </Line>
            </InlineField>
          )}
        </StepBox>

        {/* ---------- 2 · at launch */}
        <StepBox n={2} open={open === 2}>
          {(uc.buildHours !== null || editable) && (
            <InlineField
              record={record}
              field="buildHours"
              label="Hours spent building"
              value={uc.buildHours}
              editor={{ kind: "number" }}
              canEdit={editable}
            >
              <Line k="Build effort">
                {uc.buildHours !== null ? (
                  `~${uc.buildHours} ${uc.buildHours === 1 ? "hour" : "hours"} (estimated)`
                ) : (
                  <Empty>not estimated yet</Empty>
                )}
              </Line>
            </InlineField>
          )}
          {(uc.expectedValue !== null || editable) && (
            <InlineField
              record={record}
              field="expectedValue"
              label="Expected after launch"
              value={uc.expectedValue}
              editor={{ kind: "number" }}
              canEdit={editable}
            >
              <Line k="Expected after">
                {uc.expectedValue !== null ? (
                  `${withUnit(uc.expectedValue)}${
                    timeSaved && removed !== null
                      ? ` — ${fmtPct(removed)} of that time removed`
                      : ""
                  }`
                ) : (
                  <Empty>what it should take once the workflow is in place</Empty>
                )}
              </Line>
            </InlineField>
          )}
          {(uc.maintenanceHoursPerYear !== null || editable) && (
            <InlineField
              record={record}
              field="maintenanceHoursPerYear"
              label="Maintenance, hours a year"
              value={uc.maintenanceHoursPerYear}
              editor={{ kind: "number" }}
              canEdit={editable}
            >
              <Line k="Maintenance">
                {uc.maintenanceHoursPerYear !== null ? (
                  `${uc.maintenanceHoursPerYear} hours a year, from year two`
                ) : (
                  <Empty>none counted — fine if it is only a few hours</Empty>
                )}
              </Line>
            </InlineField>
          )}
          {timeSaved && <RoiReadout result={expected} label="Expected" />}
          {outcome && (
            <OutcomeReadout change={expChange} unit={uc.baselineUnit} label="Expected" />
          )}
          <InlineField
            record={record}
            field="revisitOn"
            label="Revisit date"
            value={uc.revisitOn}
            editor={{ kind: "date" }}
            canEdit={editable}
          >
            <Line k="Revisit">
              {uc.revisitOn ? (
                `${fmtDate(uc.revisitOn)} — about three runs after launch is the earliest worth measuring.`
              ) : (
                <Empty>no revisit date set. Never fake a number; set a date instead.</Empty>
              )}
            </Line>
          </InlineField>
        </StepBox>

        {/* ---------- 3 · on the revisit date */}
        <StepBox n={3} open={open === 3}>
          {(uc.postValue !== null || editable) && (
            <InlineField
              record={record}
              field="postValue"
              label="Actual, after launch"
              value={uc.postValue}
              editor={{ kind: "number" }}
              canEdit={editable}
            >
              <Line k="Actual after">
                {uc.postValue !== null ? (
                  withUnit(uc.postValue)
                ) : (
                  <Empty>not measured yet — same method as the baseline</Empty>
                )}
              </Line>
            </InlineField>
          )}
          {timeSaved && (
            <RoiReadout result={actual} label="Actual" compare={expected} />
          )}
          {outcome && actChange && (
            <OutcomeReadout
              change={actChange}
              unit={uc.baselineUnit}
              label="Actual"
              compare={expChange}
            />
          )}
          {/* Dollars stay off open pages. A net-impact sentence that carries
              one is withheld from everyone who can't edit it — server-side, so
              the figure never reaches their HTML — and flagged to those who
              can, so it gets reworded in hours. */}
          {netImpactHasDollars && !editable ? (
            <Line k="Net impact">
              <Empty>
                withheld here — it mentions a dollar figure, and dollars stay
                off open pages
              </Empty>
            </Line>
          ) : (
            (uc.netImpactStatement || editable) && (
              <InlineField
                record={record}
                field="netImpactStatement"
                label="Net impact statement"
                value={uc.netImpactStatement}
                editor={{ kind: "textarea", rows: 3 }}
                canEdit={editable}
              >
                <Line k="Net impact">
                  {uc.netImpactStatement ?? (
                    <Empty>
                      one plain sentence of net impact, in{" "}
                      {outcome ? "the measure's own unit" : "hours and counts"}
                    </Empty>
                  )}
                  {netImpactHasDollars && (
                    <span className="mt-1 block text-xs text-flag">
                      Mentions a dollar figure, so only the record&rsquo;s
                      editors see it. Reword it in hours and everyone will.
                    </span>
                  )}
                </Line>
              </InlineField>
            )
          )}
          <InlineField
            record={record}
            field="successCriterionMet"
            label="Whether the success criterion is met"
            value={uc.successCriterionMet}
            editor={{
              kind: "select",
              options: (["not_yet", "yes", "no"] as const).map((v) => ({
                value: v,
                label: SUCCESS_MET_LABELS[v],
              })),
            }}
            canEdit={editable}
          >
            <Line k="Success criterion">
              {SUCCESS_MET_LABELS[uc.successCriterionMet]}
            </Line>
          </InlineField>
          <InlineField
            record={record}
            field="isPositive"
            label="Whether the outcome is positive"
            value={uc.isPositive}
            editor={{
              kind: "tri",
              yes: "Positive, attributable to the AI workflow",
              no: "Not positive",
              unset: "Not yet assessed",
            }}
            canEdit={editable}
          >
            <Line k="Outcome">
              {uc.isPositive === true
                ? "Positive, attributable to the AI workflow"
                : uc.isPositive === false
                  ? "Not positive"
                  : "Not yet assessed"}
            </Line>
          </InlineField>
          <InlineField
            record={record}
            field="roiStatus"
            label="Where the measurement stands"
            value={uc.roiStatus}
            editor={{
              kind: "select",
              options: [
                { value: "not_yet_measurable", label: "Not measurable yet" },
                { value: "in_progress", label: "Measuring now" },
                { value: "complete", label: "Measured" },
              ],
            }}
            canEdit={editable}
          >
            <Line k="Measurement">
              {uc.roiStatus === "not_yet_measurable"
                ? "not measurable yet"
                : uc.roiStatus === "in_progress"
                  ? "measuring now"
                  : "measured"}
            </Line>
          </InlineField>

          {uc.status === "qualified" && gaps.length > 0 && (
            <div className="border-t border-hairline pt-3">
              <p className="text-sm font-medium text-ink">
                Standing between this record and Confirmed Positive ROI:
              </p>
              <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-sm text-ink-muted">
                {gaps.map((g) => (
                  <li key={g}>{g}</li>
                ))}
              </ul>
            </div>
          )}
          {confirmed ? (
            <p className="border-t border-hairline pt-3 text-sm text-ink">
              <ConfirmedRoiBadge /> — confirmed
              {uc.roiConfirmedAt ? ` ${fmtDate(uc.roiConfirmedAt)}` : ""}.
              The annual-ROI note is in the activity below and rolls up
              into the end-of-year wins report.
            </p>
          ) : isReadyToConfirm(uc) ? (
            // It is already on the admins' bell and dashboard — asking for an
            // @mention here would have people chase a decision already queued.
            <p className="border-t border-hairline pt-3 text-xs text-ink-faint">
              Ready to confirm &mdash; nothing left to do here. It&rsquo;s
              waiting on Kate, whose confirmation is what counts toward the
              15.
            </p>
          ) : isScored(uc) ? (
            // Worded as what happens, not as what happened: a record scored
            // before 2026-12-02 never rang, and this must stay true for it.
            <p className="border-t border-hairline pt-3 text-xs text-ink-faint">
              The program&rsquo;s admins are notified whenever these numbers
              go in or change, so there is no need to chase. Kate&rsquo;s
              confirmation is what counts toward the 15.
            </p>
          ) : (
            uc.postValue !== null && (
              <p className="border-t border-hairline pt-3 text-xs text-ink-faint">
                Measured? Tell Kate: @mention her in a comment below so she
                can confirm positive ROI. Her confirmation is what counts
                toward the 15.
              </p>
            )
          )}
        </StepBox>
      </div>
    </section>
  );
}

function StepBox({
  n,
  open,
  children,
}: {
  n: RoiStep;
  open: boolean;
  children: React.ReactNode;
}) {
  return (
    <details
      open={open}
      className="group/step rounded-lg border border-hairline bg-surface transition-shadow open:bg-paper open:shadow-card"
    >
      <summary className="cursor-pointer select-none rounded-lg px-4 py-3 text-sm font-medium text-ink hover:text-accent-deep">
        <span className="mr-2.5 inline-flex size-6 items-center justify-center rounded-full bg-wash align-middle text-xs font-semibold tabular-nums text-accent-deep group-open/step:bg-accent group-open/step:text-white">
          {n}
        </span>
        {ROI_STEP_TITLES[n]}
      </summary>
      <div className="space-y-3 border-t border-hairline px-4 pb-4 pt-4 text-sm">
        {children}
      </div>
    </details>
  );
}

function Line({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="font-medium text-ink">{k}</dt>
      <dd className="mt-0.5 text-ink-muted">{children}</dd>
    </div>
  );
}
