/**
 * A headline number: the figure big, an optional "of N" target beside it,
 * a label, an optional progress bar, and a note. Progress is a bar toward a
 * target, never a ranking — there is nothing here to compare people by.
 */
export function StatTile({
  value,
  of,
  label,
  note,
  progress,
  tone = "accent",
  className = "",
}: {
  value: React.ReactNode;
  of?: number;
  label: React.ReactNode;
  note?: React.ReactNode;
  /** 0–1, drawn as a bar toward `of`. */
  progress?: number;
  tone?: "accent" | "highlight" | "ink";
  className?: string;
}) {
  const bar =
    tone === "highlight"
      ? "bg-highlight"
      : tone === "ink"
        ? "bg-ink"
        : "bg-accent";
  return (
    <div className={`card p-6 ${className}`}>
      <p className="eyebrow">{label}</p>
      <p className="mt-3 flex items-baseline gap-2 font-serif text-5xl leading-none tracking-tight tabular-nums text-ink">
        {value}
        {of != null && (
          <span className="font-sans text-lg tracking-normal text-ink-faint">
            of {of}
          </span>
        )}
      </p>
      {progress != null && (
        <div
          className="mt-5 h-1.5 overflow-hidden rounded-full bg-wash"
          role="presentation"
        >
          <div
            className={`h-full rounded-full ${bar}`}
            style={{ width: `${Math.min(1, Math.max(0, progress)) * 100}%` }}
          />
        </div>
      )}
      {note && <div className="mt-4 text-sm leading-relaxed text-ink-muted">{note}</div>}
    </div>
  );
}
