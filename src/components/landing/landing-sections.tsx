import type { ReactNode } from "react";
import { Orbit } from "@/components/ui/orbit";
import { STATUSES, STATUS_LABELS, type UcStatus } from "@/lib/domain";

/*
 * The sign-in page's story: what CaseSpace is, what it does, how it works
 * and the rules it keeps. Static on purpose — /signin is the one page an
 * anonymous visitor (or a scraper, or a link preview) can read, so nothing
 * here comes from the database: no counts, no records, no names.
 */

// ---------------------------------------------------------------- pillars

const PILLARS = [
  {
    icon: <IconPencil />,
    title: "Capture",
    body: "Log a workflow in five minutes: talk it through with the Coach, paste your notes, or fill in a form.",
  },
  {
    icon: <IconGauge />,
    title: "Prove",
    body: "Measure the before and after in hours. The program confirms the result, so the numbers hold up.",
  },
  {
    icon: <IconMegaphone />,
    title: "Share",
    body: "Confirmed wins show on the home page and in a weekly post, with the names of the people who built them.",
  },
];

export function LandingPillars() {
  return (
    <section aria-labelledby="pillars-title" className="border-y border-hairline bg-paper">
      <h2 id="pillars-title" className="sr-only">
        What CaseSpace does
      </h2>
      <div className="mx-auto grid max-w-6xl divide-y divide-hairline px-6 md:grid-cols-3 md:divide-x md:divide-y-0">
        {PILLARS.map((p) => (
          <div key={p.title} className="flex gap-4 py-8 md:px-8 md:first:pl-0 md:last:pr-0">
            <IconTile>{p.icon}</IconTile>
            <div>
              <h3 className="font-serif text-xl tracking-tight">{p.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                {p.body}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

// --------------------------------------------------------------- features

const FEATURES = [
  {
    icon: <IconBook />,
    title: "The casebook",
    body: "Every AI workflow as a record: what it does, the tools behind it, where to find it and who to ask. Search it, filter by department or stage, and borrow what works.",
  },
  {
    icon: <IconSparkle />,
    title: "The Coach",
    body: "An AI guide that interviews you and drafts the record, then helps you score the ROI. It proposes; you confirm. Nothing saves without a person.",
  },
  {
    icon: <IconClock />,
    title: "ROI you can check",
    body: "A simple method in hours: a baseline, an expectation, then the actual. Before → after, payback and hours a year are computed, never typed in.",
  },
  {
    icon: <IconChart />,
    title: "A live scoreboard",
    body: "The whole pipeline from first idea to confirmed result, coverage by team, and what needs attention this week. Counts and percentages, never dollars.",
  },
  {
    icon: <IconNews />,
    title: "What's New, every week",
    body: "A weekly post written from what shipped and what moved, so a win reaches the whole company instead of one Slack thread.",
  },
  {
    icon: <IconPlug />,
    title: "Works where you work",
    body: "Comments and @mentions on every record, a bell when something needs you, and an MCP server and REST API to log work from your editor or Claude.",
  },
];

export function LandingFeatures() {
  return (
    <section
      id="features"
      aria-labelledby="features-title"
      className="scroll-mt-20 py-24"
    >
      <div className="mx-auto max-w-6xl px-6">
        <SectionHead
          eyebrow="Features"
          id="features-title"
          title="Everything an AI program needs, in one place."
          lede="CaseSpace is where AI work at Clever gets written down, measured and seen — built for the people doing it, not as paperwork on top of it."
        />
        <ul className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <li key={f.title} className="card p-7 transition-shadow hover:shadow-lift">
              <IconTile>{f.icon}</IconTile>
              <h3 className="mt-5 font-serif text-xl tracking-tight">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">{f.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

// ----------------------------------------------------------- how it works

const STEPS = [
  {
    title: "Log it",
    body: "Start with whatever you have. Two required fields and five minutes; everything else can wait until the work is real.",
  },
  {
    title: "Build and measure",
    body: "Move the record through the stages as the work happens. Write down the before, then come back for the after.",
  },
  {
    title: "Confirm and share",
    body: "The program reviews the evidence. Confirmed wins join the showcase, credited to the people who built them.",
  },
];

/** Status dots, in pipeline order — the same tokens the app uses. */
const STAGE_DOT: Record<UcStatus, string> = {
  in_discovery: "bg-st-discovery",
  approved_by_fl: "bg-st-approved",
  under_construction: "bg-st-construction",
  in_testing: "bg-st-testing",
  launched: "bg-st-launched",
  qualified: "bg-st-qualified",
  confirmed_positive_roi: "bg-st-confirmed",
};

export function LandingHowItWorks() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-title"
      className="scroll-mt-20 bg-surface py-24"
    >
      <div className="mx-auto max-w-6xl px-6">
        <SectionHead
          eyebrow="How it works"
          id="how-title"
          title="From a first idea to a result everyone can see."
        />
        <ol className="mt-14 grid gap-10 md:grid-cols-3 md:gap-8">
          {STEPS.map((s, i) => (
            <li key={s.title} className="relative">
              <span className="flex items-center gap-4">
                <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-accent font-serif text-lg text-paper shadow-card">
                  {i + 1}
                </span>
                {i < STEPS.length - 1 && (
                  <span aria-hidden className="hidden h-px flex-1 bg-hairline-strong md:block" />
                )}
              </span>
              <h3 className="mt-5 font-serif text-2xl tracking-tight">{s.title}</h3>
              <p className="mt-2 max-w-sm leading-relaxed text-ink-muted">{s.body}</p>
            </li>
          ))}
        </ol>

        <div className="card mt-16 p-6 sm:p-8">
          <p className="eyebrow">Seven stages</p>
          <ol className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-3">
            {STATUSES.map((s, i) => (
              <li key={s} className="flex items-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-full bg-paper px-3 py-1.5 text-sm ring-1 ring-hairline">
                  <span aria-hidden className={`size-2 rounded-full ${STAGE_DOT[s]}`} />
                  {STATUS_LABELS[s]}
                </span>
                {i < STATUSES.length - 1 && (
                  <span aria-hidden className="text-ink-faint">→</span>
                )}
              </li>
            ))}
          </ol>
          <p className="mt-5 max-w-2xl text-sm leading-relaxed text-ink-muted">
            Anyone can move their own work through the first five. The last
            two — Qualified and Confirmed — are the program&rsquo;s call, made
            on the evidence, which is why a confirmed result means something.
          </p>
        </div>
      </div>
    </section>
  );
}

// --------------------------------------------------------------- audience

const AUDIENCES = [
  {
    title: "For the people building",
    body: "Your work, credited by name. The Coach does the typing, and you keep a record of what you built and what it changed.",
  },
  {
    title: "For leaders",
    body: "See where AI is working across departments, with evidence in hours rather than anecdotes — and where it needs a hand.",
  },
  {
    title: "For everyone at Clever",
    body: "Browse what colleagues have built, find a workflow you can reuse, and get a feel for where to start.",
  },
];

export function LandingAudiences() {
  return (
    <section aria-labelledby="who-title" className="py-24">
      <div className="mx-auto max-w-6xl px-6">
        <SectionHead
          eyebrow="Who it's for"
          id="who-title"
          title="Built for everyone who touches the work."
        />
        <div className="mt-14 grid gap-5 md:grid-cols-3">
          {AUDIENCES.map((a, i) => (
            <div
              key={a.title}
              className={`rounded-2xl p-7 ${i === 0 ? "bg-wash" : "card"}`}
            >
              <h3 className="font-serif text-xl tracking-tight">{a.title}</h3>
              <p className="mt-2 leading-relaxed text-ink-muted">{a.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ------------------------------------------------------------- principles

const PRINCIPLES = [
  {
    title: "Hours, not dollars",
    body: "Impact is measured in time given back. Dollar figures stay off open pages.",
  },
  {
    title: "AI drafts, people decide",
    body: "The Coach proposes records and edits. A person confirms every one.",
  },
  {
    title: "Names on work, not leaderboards",
    body: "Everyone who built something is credited. Nobody is ranked, scored or badged.",
  },
  {
    title: "Open to everyone at Clever",
    body: "Every record and its status is visible to every signed-in employee.",
  },
];

export function LandingPrinciples() {
  return (
    <section
      id="principles"
      aria-labelledby="principles-title"
      className="scroll-mt-20 px-6"
    >
      <div className="relative isolate mx-auto max-w-6xl overflow-hidden rounded-3xl bg-ink px-6 py-16 text-paper sm:px-12 md:py-20">
        <Orbit
          satellites={2}
          className="pointer-events-none absolute -right-40 -top-20 -z-10 w-[44rem] opacity-25"
        />
        <p className="eyebrow text-paper/70">Principles</p>
        <h2
          id="principles-title"
          className="mt-3 max-w-2xl font-serif text-3xl leading-tight tracking-tight md:text-4xl"
        >
          A few rules CaseSpace doesn&rsquo;t bend.
        </h2>
        <dl className="mt-12 grid gap-x-10 gap-y-8 sm:grid-cols-2">
          {PRINCIPLES.map((p) => (
            <div key={p.title} className="border-t border-paper/15 pt-5">
              <dt className="font-serif text-xl tracking-tight">{p.title}</dt>
              <dd className="mt-1.5 leading-relaxed text-paper/75">{p.body}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

// ----------------------------------------------------------------- shared

function SectionHead({
  eyebrow,
  id,
  title,
  lede,
}: {
  eyebrow: string;
  id: string;
  title: string;
  lede?: string;
}) {
  return (
    <div className="max-w-2xl">
      <p className="eyebrow text-accent-deep">{eyebrow}</p>
      <h2
        id={id}
        className="mt-3 text-balance font-serif text-3xl leading-tight tracking-tight md:text-4xl"
      >
        {title}
      </h2>
      {lede && (
        <p className="mt-4 text-lg leading-relaxed text-ink-muted">{lede}</p>
      )}
    </div>
  );
}

function IconTile({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent-wash text-accent-deep">
      {children}
    </span>
  );
}

// ------------------------------------------------------------------ icons
// 24px stroke icons, drawn here so the page needs no icon library.

function Svg({ children }: { children: ReactNode }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className="size-5"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

function IconPencil() {
  return (
    <Svg>
      <path d="M4 20h4L19 9l-4-4L4 16v4Z" />
      <path d="m13.5 6.5 4 4" />
    </Svg>
  );
}
function IconGauge() {
  return (
    <Svg>
      <path d="M4 18a8 8 0 1 1 16 0" />
      <path d="m12 14 4-5" />
      <circle cx="12" cy="14" r="1.2" />
    </Svg>
  );
}
function IconMegaphone() {
  return (
    <Svg>
      <path d="M4 10v4h3l7 4V6L7 10H4Z" />
      <path d="M17.5 9.5a3.5 3.5 0 0 1 0 5" />
    </Svg>
  );
}
function IconBook() {
  return (
    <Svg>
      <path d="M5 4.5h9a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3V4.5Z" />
      <path d="M5 17a3 3 0 0 1 3-3h9" />
      <path d="M9 8.5h5" />
    </Svg>
  );
}
function IconSparkle() {
  return (
    <Svg>
      <path d="M11 4c.6 4.2 2.8 6.4 7 7-4.2.6-6.4 2.8-7 7-.6-4.2-2.8-6.4-7-7 4.2-.6 6.4-2.8 7-7Z" />
      <path d="M19 3v3M17.5 4.5h3" />
    </Svg>
  );
}
function IconClock() {
  return (
    <Svg>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8v4l2.5 2.5" />
    </Svg>
  );
}
function IconChart() {
  return (
    <Svg>
      <path d="M4 20h16" />
      <path d="M7 16v-4M12 16V7M17 16v-6" />
    </Svg>
  );
}
function IconNews() {
  return (
    <Svg>
      <rect x="4" y="5" width="16" height="14" rx="2" />
      <path d="M8 9h8M8 12.5h8M8 16h5" />
    </Svg>
  );
}
function IconPlug() {
  return (
    <Svg>
      <path d="M9 4v4M15 4v4" />
      <path d="M7 8h10v3a5 5 0 0 1-10 0V8Z" />
      <path d="M12 16v4" />
    </Svg>
  );
}
