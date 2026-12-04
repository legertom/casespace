import {
  fmtOutcomeChange,
  type OutcomeChange,
} from "@/lib/roi";

/**
 * An outcome case's result, as the form, the record page and the proposal
 * card show it: the change in the measure's own unit. The sibling of
 * RoiReadout, and deliberately without its arithmetic — an outcome never
 * becomes hours saved, so there is no ROI percentage to show.
 *
 * No hooks, so it renders from server and client components alike.
 */
export function OutcomeReadout({
  change,
  unit,
  label,
  compare,
  className,
}: {
  change: OutcomeChange | null;
  unit: string | null | undefined;
  label: "Expected" | "Actual";
  /** The plan, shown beside an actual so the two can be read together. */
  compare?: OutcomeChange | null;
  className?: string;
}) {
  if (!change) {
    return (
      <p className={`text-xs text-ink-faint ${className ?? ""}`}>
        {label} change: not worked out yet. Needs the baseline and the{" "}
        {label === "Expected" ? "expected" : "measured"} value, in the same
        unit.
      </p>
    );
  }
  return (
    <div
      className={`rounded-md border border-hairline bg-paper p-3 text-sm ${className ?? ""}`}
    >
      <p className="text-xs font-semibold uppercase tracking-wide text-ink-faint">
        {label} change
      </p>
      <p
        className={`mt-1 text-lg font-medium ${change.onPlan === false ? "text-flag" : ""}`}
      >
        {fmtOutcomeChange(change, unit)}
      </p>
      {compare && (
        <p className="mt-1 text-xs text-ink-muted">
          Expected was {fmtOutcomeChange(compare, unit)}.
        </p>
      )}
      {change.onPlan === false && (
        <p className="mt-2 text-xs text-ink-muted">
          It didn&rsquo;t move the way the plan said. That&rsquo;s a result,
          not a failure: report it as measured.
        </p>
      )}
      <p className="mt-2 text-xs text-ink-faint">
        An outcome is reported as the change in its own measure. There&rsquo;s
        no hours ROI: days a case stays open aren&rsquo;t hours anyone spent.
        Build hours stay on the record as the cost it&rsquo;s weighed against.
      </p>
    </div>
  );
}
