/**
 * The brand palette as plain hex, for the places a CSS variable can't reach:
 * SVG drawn as attributes, Recharts props, and the social card rendered by
 * next/og. Every value mirrors a token in src/app/globals.css, and
 * palette.test.ts fails if the two drift apart.
 */
export const PALETTE = {
  paper: "#ffffff",
  surface: "#f7f9fc",
  wash: "#edf5ff",
  ink: "#0a1e46",
  inkMuted: "#474c5e",
  inkFaint: "#646a80",
  hairline: "#dce4f0",
  hairlineStrong: "#b8c5da",
  accent: "#1464ff",
  accentDeep: "#0044cc",
  accentWash: "#edf5ff",
  highlight: "#f7931e",
  highlightDeep: "#b5500b",
  highlightWash: "#fff3e6",
  flag: "#8f6a1e",
  flagWash: "#fdf6e7",
} as const;

/** The CSS custom property each palette entry mirrors. */
export const PALETTE_TOKENS: Record<keyof typeof PALETTE, string> = {
  paper: "--color-paper",
  surface: "--color-surface",
  wash: "--color-wash",
  ink: "--color-ink",
  inkMuted: "--color-ink-muted",
  inkFaint: "--color-ink-faint",
  hairline: "--color-hairline",
  hairlineStrong: "--color-hairline-strong",
  accent: "--color-accent",
  accentDeep: "--color-accent-deep",
  accentWash: "--color-accent-wash",
  highlight: "--color-highlight",
  highlightDeep: "--color-highlight-deep",
  highlightWash: "--color-highlight-wash",
  flag: "--color-flag",
  flagWash: "--color-flag-wash",
};
