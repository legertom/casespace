import { actualRoi, fmtPayback } from "@/lib/roi";
import {
  beforeAfterLine,
  fmtRoundHours,
  hoursSavedPerYear,
  openNetImpact,
} from "@/lib/showcase";
import type { UseCaseDetail } from "@/server/use-case-queries";

/**
 * The case-study band at the top of a confirmed record: what changed, in
 * the record's own measured terms. Everything here comes from the same
 * structured fields the ROI section below shows in full, so the two can
 * never disagree. The net-impact sentence appears only when it carries no
 * dollar figure (openNetImpact).
 */
export function RecordImpact({ uc }: { uc: UseCaseDetail }) {
  if (uc.status !== "confirmed_positive_roi") return null;
  const hours = hoursSavedPerYear(uc);
  const line = beforeAfterLine(uc);
  const roi = uc.valueType === "time_saved" ? actualRoi(uc) : null;
  const payback = roi?.ok ? roi.figures.paybackMonths : null;
  const sentence = openNetImpact(uc.netImpactStatement);

  if (hours == null && !line && !sentence) return null;

  return (
    <section
      aria-label="Impact"
      className="mt-8 overflow-hidden rounded-2xl bg-highlight-wash"
    >
      <div className="grid gap-px bg-highlight/20 sm:grid-cols-3">
        {hours != null && (
          <Figure value={fmtRoundHours(hours)} label="hours given back a year" />
        )}
        {line && <Figure value={line} label="before → after" small />}
        {payback != null && (
          <Figure value={fmtPayback(payback)} label="to pay back the build" small />
        )}
      </div>
      {sentence && (
        <p className="border-t border-highlight/20 px-6 py-5 font-serif text-lg leading-relaxed text-ink md:px-8">
          {sentence}
        </p>
      )}
    </section>
  );
}

function Figure({
  value,
  label,
  small = false,
}: {
  value: string;
  label: string;
  small?: boolean;
}) {
  return (
    <div className="bg-highlight-wash px-6 py-5 md:px-8">
      <p
        className={`font-serif leading-tight tracking-tight tabular-nums text-ink ${
          small ? "text-2xl" : "text-4xl"
        }`}
      >
        {value}
      </p>
      <p className="mt-1.5 text-sm text-highlight-deep">{label}</p>
    </div>
  );
}
