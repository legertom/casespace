import { ImageResponse } from "next/og";
import { PALETTE } from "@/lib/palette";

/**
 * The card behind every link unfurl (Slack, iMessage, social). Applies to
 * all routes from the root segment, /signin included — which matters, since
 * anonymous fetches of any page land there. Colors come from lib/palette,
 * which mirrors globals.css.
 *
 * No live numbers: an unfurl is cached by whoever fetched it, so a count here
 * would go stale in a Slack channel for weeks. The goal stays the goal.
 */
export const alt =
  "CaseSpace — Clever's AI use-case casebook and program scoreboard";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          backgroundColor: PALETTE.paper,
          color: PALETTE.ink,
          overflow: "hidden",
        }}
      >
        {/* Clever's orbit motif, bottom right */}
        <div
          style={{
            position: "absolute",
            right: -260,
            bottom: -320,
            width: 900,
            height: 900,
            borderRadius: 9999,
            backgroundColor: PALETTE.wash,
            display: "flex",
          }}
        />
        {[520, 380, 240].map((d) => (
          <div
            key={d}
            style={{
              position: "absolute",
              right: 190 - d / 2,
              bottom: 130 - d / 2,
              width: d,
              height: d,
              borderRadius: 9999,
              border: `2px solid ${PALETTE.accent}`,
              opacity: 0.35,
              display: "flex",
            }}
          />
        ))}
        <div
          style={{
            position: "absolute",
            right: 178,
            bottom: 118,
            width: 24,
            height: 24,
            borderRadius: 9999,
            backgroundColor: PALETTE.accent,
            display: "flex",
          }}
        />
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            padding: "80px 96px",
            maxWidth: 900,
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: 26,
              letterSpacing: 3,
              textTransform: "uppercase",
              color: PALETTE.accent,
              fontWeight: 600,
            }}
          >
            Clever · AI Enablement
          </div>
          <div
            style={{
              marginTop: 18,
              fontSize: 104,
              fontWeight: 700,
              letterSpacing: -3,
              display: "flex",
            }}
          >
            CaseSpace
          </div>
          <div
            style={{
              marginTop: 8,
              width: 220,
              height: 8,
              borderRadius: 9999,
              backgroundColor: PALETTE.highlight,
              display: "flex",
            }}
          />
          <div
            style={{
              marginTop: 36,
              fontSize: 38,
              lineHeight: 1.35,
              color: PALETTE.inkMuted,
              display: "flex",
            }}
          >
            The AI workflows Clever has built, who built them, and the time
            they give back.
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
