---
title: Look and feel
audience: everyone
updated: 2026-12-14
code:
  - src/app/globals.css
  - src/app/layout.tsx
  - src/lib/palette.ts
  - src/lib/pipeline-ramp.ts
  - src/components/ui/page-header.tsx
  - src/components/ui/section.tsx
  - src/components/ui/stat-tile.tsx
  - src/components/ui/avatar.tsx
  - src/components/ui/sub-nav.tsx
  - src/components/ui/orbit.tsx
  - src/components/ui/primary-nav.tsx
  - src/app/opengraph-image.tsx
---

# Look and feel

CaseSpace wears Clever's brand: white pages, Clever navy for text, Clever
Blue for action, a pale-blue wash for bands, and the orbit drawing Clever
uses on clever.com. One warm orange is reserved for confirmed positive ROI —
the one status the whole program is for. The name is always **CaseSpace**,
with a capital S.

## The palette

Every color is a token in `src/app/globals.css`. The token names are older
than the palette (they date from an earlier editorial look), and that is on
purpose: about 1,700 class usages read them, so the brand lives in one block
and nowhere else.

| Token | Value | Used for |
|---|---|---|
| `paper` | #ffffff | The page, and cards |
| `surface` | #f7f9fc | A quiet tint: hover rows, info boxes, the footer |
| `wash` | #edf5ff | Bands and panels — the hero, featured impact |
| `ink` | #0a1e46 | Text — Clever navy |
| `ink-muted` / `ink-faint` | #474c5e / #646a80 | Secondary text, labels |
| `hairline` / `hairline-strong` | #dce4f0 / #b8c5da | Borders and rules |
| `accent` / `accent-deep` | #1464ff / #0044cc | Clever Blue: buttons; the deep one for text links |
| `highlight` / `highlight-deep` / `highlight-wash` | #f7931e / #b5500b / #fff3e6 | Confirmed positive ROI, and the hero's underline |
| `flag` / `flag-wash` | #8f6a1e / #fdf6e7 | Errors, warnings and attention — amber, not alarm red |
| `danger` / `danger-deep` / `danger-wash` | #b42318 / #8a1a12 / #fef3f2 | The delete panel on a record, and nothing else. Never a number or a status |
| `st-*` | a blue ramp, then orange | Status dots, light to deep, confirmed in the highlight |

Every text color clears WCAG AA (4.5:1) on `paper`, `surface` and `wash` —
except plain `accent` on `wash` (4.45:1), which is why inline links use
`accent-deep`.

Where a CSS variable can't reach — SVG drawn as attributes, Recharts props,
the social card — colors come from `src/lib/palette.ts`, and a test fails if
it drifts from `globals.css`. The pipeline's sequential ramp lives in
`src/lib/pipeline-ramp.ts`.

## Type

Headlines and big numbers use the display face (`font-serif`); everything
else the body face. Clever's own faces are **ABC Arizona Mix** (headlines) and
**Messina Sans** (body). Both are licensed, so CaseSpace uses the closest free
stand-ins: Source Serif 4 and DM Sans.

**To switch to the real fonts:** put the licensed files in the repo, then in
`src/app/layout.tsx` replace the two `next/font/google` loaders with
`next/font/local` loaders that keep the same `variable` names
(`--font-display`, `--font-body`). Nothing else in the app names a font.

## Building blocks

- **Utility classes** in `globals.css`: `btn-primary` (the one thing a page
  wants), `btn-secondary`, `eyebrow` (the small caps label), `card`.
- **Components** in `src/components/ui/`: `PageHeader`, `Section`,
  `StatTile`, `Avatar` / `AvatarStack` (a person's Google photo, or their
  initials), `SubNav` (the Program tabs), `PrimaryNav`, and `Orbit` /
  `OrbitMark` / `Wordmark`.

## Rules that surprise people

**No Clever logo.** CaseSpace has its own wordmark and orbit mark rather than
Clever's logo, which belongs to the brand team. "Clever" appears in words,
not as the logo.

**Orange means confirmed, and nothing else.** It marks confirmed positive
ROI wherever it appears — the status chip, hours chips, impact bands, the
warm part of a bar — and the hero's underline. Using it for decoration
elsewhere would dilute the one signal it carries.

**Layout never ranks people.** Faces appear in credit order on a record and
alphabetically everywhere else. No surface sorts people by a number, puts
counts beside names, or gives anyone a badge. Recognition is names on work
— see [the program](program.md).

**Photos appear only after someone signs in.** CaseSpace saves a person's
Google photo at sign-in; until then they show as initials. That is why a
record can show some faces and some initials.

## Related

- [The program](program.md)
- [Home](../features/home.md)
