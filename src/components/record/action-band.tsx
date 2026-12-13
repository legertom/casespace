import type { ReactNode } from "react";

/**
 * The record's next step, as a band at the top of the page with one big
 * button: Move to Launched before launch, Score the ROI after it. One
 * drawing so the two always look alike. No hooks, so a server component
 * (the ROI band) and a client one (the Launched button) can both use it.
 */
export const BIG_BUTTON = "px-8 py-4 text-lg font-semibold";

export function ActionBand({
  label,
  title,
  children,
  actions,
  footer,
}: {
  /** The region's accessible name. */
  label: string;
  title: string;
  /** The explanation under the title. */
  children: ReactNode;
  actions: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <section
      aria-label={label}
      className="mt-8 rounded-lg border border-accent/25 bg-accent-wash p-5 md:p-6"
    >
      <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between md:gap-8">
        <div className="max-w-2xl">
          <p className="text-lg font-semibold text-ink">{title}</p>
          <p className="mt-1 text-sm leading-relaxed text-ink-muted">
            {children}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>
      </div>
      {footer && <div className="mt-4">{footer}</div>}
    </section>
  );
}
