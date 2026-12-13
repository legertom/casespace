/**
 * A titled block of a page. The heading level is h2 unless told otherwise;
 * the description sits under it in muted text, and an action (a "See all"
 * link, a toggle) rides on the right.
 */
export function Section({
  title,
  description,
  action,
  eyebrow,
  id,
  className = "",
  children,
  label,
}: {
  title?: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  eyebrow?: React.ReactNode;
  id?: string;
  className?: string;
  children?: React.ReactNode;
  /** aria-label when there is no visible title. */
  label?: string;
}) {
  return (
    <section id={id} aria-label={title ? undefined : label} className={className}>
      {(title || action) && (
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <div className="min-w-0">
            {eyebrow && <p className="eyebrow mb-1.5">{eyebrow}</p>}
            {title && (
              <h2 className="font-serif text-2xl leading-tight tracking-tight text-ink md:text-[1.75rem]">
                {title}
              </h2>
            )}
            {description && (
              <div className="mt-1.5 max-w-prose text-ink-muted">{description}</div>
            )}
          </div>
          {action && <div className="shrink-0 text-sm">{action}</div>}
        </div>
      )}
      {children && <div className={title || action ? "mt-6" : ""}>{children}</div>}
    </section>
  );
}
