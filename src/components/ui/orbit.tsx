/**
 * Clever's orbit motif: tilted rings around a solid centre, with a few
 * satellites. Decorative only — aria-hidden, and it never carries data.
 */
export function Orbit({
  className = "",
  satellites = 3,
}: {
  className?: string;
  satellites?: number;
}) {
  const rings = [
    { rx: 300, ry: 92 },
    { rx: 230, ry: 70 },
    { rx: 160, ry: 49 },
    { rx: 92, ry: 28 },
  ];
  const dots = [
    { cx: 300 * Math.cos(-0.5), cy: 92 * Math.sin(-0.5) },
    { cx: 230 * Math.cos(2.4), cy: 70 * Math.sin(2.4) },
    { cx: 160 * Math.cos(0.9), cy: 49 * Math.sin(0.9) },
    { cx: 300 * Math.cos(3.6), cy: 92 * Math.sin(3.6) },
  ].slice(0, satellites);
  return (
    <svg
      aria-hidden
      viewBox="-320 -110 640 220"
      className={className}
      fill="none"
    >
      <g transform="rotate(-12)">
        {rings.map((r, i) => (
          <ellipse
            key={i}
            rx={r.rx}
            ry={r.ry}
            stroke="var(--color-accent)"
            strokeOpacity={0.18 + i * 0.12}
            strokeWidth={1.5}
          />
        ))}
        <circle r={10} fill="var(--color-accent)" />
        {dots.map((d, i) => (
          <circle
            key={i}
            cx={d.cx}
            cy={d.cy}
            r={i === 0 ? 7 : 5}
            fill={i === 0 ? "var(--color-highlight)" : "var(--color-accent)"}
          />
        ))}
      </g>
    </svg>
  );
}

/** The app's mark: a ring and a satellite, sized to sit beside the wordmark. */
export function OrbitMark({ className = "size-6" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 32 32" className={className} fill="none">
      <ellipse
        cx="16"
        cy="16"
        rx="13"
        ry="6.5"
        transform="rotate(-24 16 16)"
        stroke="var(--color-accent)"
        strokeWidth="2.2"
      />
      <circle cx="16" cy="16" r="4.2" fill="var(--color-accent)" />
      <circle cx="27" cy="10.6" r="2.6" fill="var(--color-highlight)" />
    </svg>
  );
}

/** "CaseSpace", with the mark. Always the capital S. */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <OrbitMark />
      <span className="font-serif text-xl font-semibold tracking-tight text-ink">
        CaseSpace
      </span>
    </span>
  );
}
