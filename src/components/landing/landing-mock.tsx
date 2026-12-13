import { CoachIcon } from "@/components/coach/coach-icon";

/**
 * The product shot on the sign-in page: an invented record, drawn in the
 * app's own styles. Everything in it is made up — /signin is public, so
 * nothing real (no record, name or number from the casebook) may appear.
 * Hidden from screen readers; the figcaption says what it shows.
 */
export function LandingMock() {
  return (
    <figure className="relative mx-auto w-full max-w-xl lg:max-w-none">
      <figcaption className="sr-only">
        Illustration: an example CaseSpace record showing what a workflow
        does, the team that built it, and its before-and-after in hours.
      </figcaption>

      <div aria-hidden className="relative">
        {/* The window */}
        <div className="overflow-hidden rounded-2xl border border-hairline bg-paper shadow-lift">
          <div className="flex items-center gap-3 border-b border-hairline bg-surface px-4 py-3">
            <span className="flex gap-1.5">
              <span className="size-2.5 rounded-full bg-hairline-strong" />
              <span className="size-2.5 rounded-full bg-hairline-strong" />
              <span className="size-2.5 rounded-full bg-hairline-strong" />
            </span>
            <span className="flex-1 truncate rounded-md bg-paper px-3 py-1 text-xs text-ink-faint ring-1 ring-hairline">
              CaseSpace / Use cases
            </span>
          </div>

          <div className="p-6 sm:p-8">
            <p className="flex items-center justify-between gap-3 text-xs text-ink-faint">
              <span>
                Use cases <span className="mx-1">/</span> Operations{" "}
                <span className="mx-1">/</span> Reporting
              </span>
              <span className="rounded-full bg-accent-wash px-2 py-0.5 text-[11px] font-semibold text-accent-deep">
                Example
              </span>
            </p>
            <p className="mt-2 font-serif text-2xl leading-tight tracking-tight sm:text-3xl">
              Weekly metrics assembler
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-highlight-wash px-2.5 py-0.5 text-xs font-semibold text-highlight-deep">
                <span className="size-1.5 rounded-full bg-highlight-deep" />
                Confirmed Positive ROI
              </span>
              <span className="flex items-center gap-2 text-xs text-ink-muted">
                <span className="flex -space-x-1.5">
                  <Initials>OP</Initials>
                  <Initials>RT</Initials>
                </span>
                Built by the Ops reporting team
              </span>
            </div>

            <div className="mt-6 grid grid-cols-3 gap-px overflow-hidden rounded-xl bg-highlight/20">
              <Figure value="160" label="hours a year" />
              <Figure value="4 → 1" label="hours a week" />
              <Figure value="6 wks" label="to pay back" />
            </div>

            <p className="mt-6 text-sm font-semibold text-ink">What it does</p>
            <p className="mt-1 text-sm leading-relaxed text-ink-muted">
              Pulls the week&rsquo;s numbers into the Monday deck, so nobody
              copies them by hand.
            </p>
            <div className="mt-3 space-y-2">
              <span className="block h-2 w-11/12 rounded-full bg-surface" />
              <span className="block h-2 w-3/4 rounded-full bg-surface" />
            </div>
          </div>
        </div>

        {/* The Coach, mid-conversation */}
        <div className="absolute -bottom-10 -left-8 hidden w-72 rounded-xl border border-hairline bg-paper p-4 shadow-lift sm:block lg:-left-14">
          <p className="flex items-center gap-2 text-xs font-semibold text-ink">
            <span className="inline-flex size-6 items-center justify-center rounded-full bg-ink text-paper">
              <CoachIcon className="size-3" />
            </span>
            Coach
          </p>
          <p className="mt-3 text-sm leading-snug text-ink">
            What did this take before AI, and who did it?
          </p>
          <p className="ml-auto mt-2 w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-accent px-3 py-2 text-sm leading-snug text-paper">
            About four hours every Monday, one analyst.
          </p>
          <p className="mt-3 text-[11px] text-ink-faint">
            Nothing saves until you approve it.
          </p>
        </div>

        {/* The pipeline, at a glance */}
        <div className="absolute -right-6 -top-8 hidden w-56 rounded-xl border border-hairline bg-paper p-4 shadow-lift sm:block lg:-right-10">
          <p className="eyebrow">The pipeline</p>
          <div className="mt-3 flex h-2.5 overflow-hidden rounded-full">
            <span className="w-[22%] bg-st-discovery" />
            <span className="w-[14%] bg-st-approved" />
            <span className="w-[16%] bg-st-construction" />
            <span className="w-[13%] bg-st-testing" />
            <span className="w-[15%] bg-st-launched" />
            <span className="w-[9%] bg-st-qualified" />
            <span className="w-[11%] bg-st-confirmed" />
          </div>
          <p className="mt-2 flex justify-between text-[11px] text-ink-faint">
            <span>First idea</span>
            <span>Confirmed ROI</span>
          </p>
        </div>
      </div>
    </figure>
  );
}

function Initials({ children }: { children: string }) {
  return (
    <span className="inline-flex size-7 items-center justify-center rounded-full bg-accent-wash text-[10px] font-semibold tracking-tight text-accent-deep ring-2 ring-paper">
      {children}
    </span>
  );
}

function Figure({ value, label }: { value: string; label: string }) {
  return (
    <div className="bg-highlight-wash px-3 py-3 sm:px-4">
      <p className="font-serif text-xl tabular-nums tracking-tight text-ink sm:text-2xl">
        {value}
      </p>
      <p className="mt-0.5 text-[11px] text-highlight-deep sm:text-xs">
        {label}
      </p>
    </div>
  );
}
