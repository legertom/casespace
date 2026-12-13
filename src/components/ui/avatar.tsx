/**
 * A person's face: their Google profile photo when they have signed in to
 * CaseSpace (users.image, refreshed at every sign-in), their initials
 * otherwise. Plain <img>, not next/image — the photos live on Google's CDN,
 * are tiny, and need no-referrer or Google answers 403.
 */
const SIZES = {
  xs: "size-6 text-[10px]",
  sm: "size-8 text-xs",
  md: "size-10 text-sm",
  lg: "size-14 text-base",
  xl: "size-20 text-xl",
} as const;

export type AvatarPerson = { name: string; image?: string | null };

export function initialsOf(name: string): string {
  const parts = name
    .replace(/\(.*?\)/g, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "?";
  const first = parts[0][0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1][0] ?? "") : "";
  return (first + last).toUpperCase();
}

export function Avatar({
  name,
  image,
  size = "md",
  className = "",
}: AvatarPerson & { size?: keyof typeof SIZES; className?: string }) {
  const cls = `${SIZES[size]} inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full ring-2 ring-paper ${className}`;
  if (image) {
    return (
      <img
        src={image}
        alt=""
        referrerPolicy="no-referrer"
        loading="lazy"
        className={`${cls} bg-wash object-cover`}
      />
    );
  }
  return (
    <span aria-hidden className={`${cls} bg-wash font-semibold text-accent-deep`}>
      {initialsOf(name)}
    </span>
  );
}

/** Overlapping faces, then "+N" when there are more than `max`. */
export function AvatarStack({
  people,
  max = 4,
  size = "sm",
}: {
  people: AvatarPerson[];
  max?: number;
  size?: keyof typeof SIZES;
}) {
  const shown = people.slice(0, max);
  const extra = people.length - shown.length;
  return (
    <span className="flex items-center -space-x-2">
      {shown.map((p, i) => (
        <Avatar key={`${p.name}-${i}`} name={p.name} image={p.image} size={size} />
      ))}
      {extra > 0 && (
        <span
          aria-hidden
          className={`${SIZES[size]} inline-flex items-center justify-center rounded-full bg-surface font-medium text-ink-muted ring-2 ring-paper`}
        >
          +{extra}
        </span>
      )}
    </span>
  );
}
