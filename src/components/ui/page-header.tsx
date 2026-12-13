/**
 * The top of every page: an optional eyebrow, the title, a lede, and the
 * page's actions on the right. One spelling of a page title, so the type
 * scale changes in one place.
 */
export function PageHeader({
  eyebrow,
  title,
  lede,
  actions,
  children,
  size = "lg",
}: {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  lede?: React.ReactNode;
  actions?: React.ReactNode;
  children?: React.ReactNode;
  /** lg for a page, md for a sub-page that sits under a SubNav. */
  size?: "lg" | "md";
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
      <div className="min-w-0 max-w-3xl">
        {eyebrow && <p className="eyebrow text-accent">{eyebrow}</p>}
        <h1
          className={`font-serif tracking-tight text-ink ${
            size === "lg" ? "text-4xl md:text-[2.75rem]" : "text-3xl"
          } ${eyebrow ? "mt-2" : ""} leading-[1.1]`}
        >
          {title}
        </h1>
        {lede && (
          <div className="mt-3 max-w-prose text-[1.0625rem] leading-relaxed text-ink-muted">
            {lede}
          </div>
        )}
        {children}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
    </header>
  );
}
