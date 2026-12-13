import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import { auth, devLoginEnabled, googleConfigured, signIn } from "@/auth";
import { Orbit, OrbitMark, Wordmark } from "@/components/ui/orbit";
import { LandingMock } from "@/components/landing/landing-mock";
import {
  LandingAudiences,
  LandingFeatures,
  LandingHowItWorks,
  LandingPillars,
  LandingPrinciples,
} from "@/components/landing/landing-sections";

export const metadata = {
  title: "Sign in",
  description:
    "CaseSpace is Clever's casebook of AI workflows: what each one does, who built it, and the time it gives back.",
};

async function signInWithGoogle() {
  "use server";
  await signIn("google", { redirectTo: "/" });
}

async function signInWithDevEmail(formData: FormData) {
  "use server";
  const email = String(formData.get("email") ?? "");
  try {
    await signIn("dev-login", { email, redirectTo: "/" });
  } catch (err) {
    if (err instanceof AuthError) {
      redirect("/signin?error=AccessDenied");
    }
    throw err;
  }
}

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await auth();
  if (session?.user) redirect("/");
  const { error } = await searchParams;

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="sticky top-0 z-30 border-b border-hairline/70 bg-paper/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-6">
          <Wordmark />
          <nav
            aria-label="On this page"
            className="hidden items-center gap-8 text-sm text-ink-muted md:flex"
          >
            <a href="#features" className="hover:text-ink">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-ink">
              How it works
            </a>
            <a href="#principles" className="hover:text-ink">
              Principles
            </a>
          </nav>
          <a href="#sign-in" className="btn-primary">
            Sign in
          </a>
        </div>
      </header>

      <main>
        {/* Hero: what CaseSpace is, with a picture of it. */}
        <section aria-labelledby="landing-title" className="relative isolate overflow-hidden">
          <div
            aria-hidden
            className="absolute inset-x-0 top-0 -z-10 h-[44rem] bg-gradient-to-b from-wash via-wash/60 to-paper"
          />
          <Orbit className="pointer-events-none absolute -right-72 -top-28 -z-10 hidden w-[60rem] opacity-40 lg:block" />
          <div className="mx-auto grid max-w-6xl items-center gap-16 px-6 pb-28 pt-14 md:pt-20 lg:grid-cols-[1.05fr_1fr] lg:gap-12 lg:pb-32">
            <div>
              <p className="eyebrow text-accent-deep">Clever&rsquo;s AI casebook</p>
              <h1
                id="landing-title"
                className="mt-5 text-balance font-serif text-[2.75rem] leading-[1.04] tracking-tight sm:text-6xl"
              >
                See every way Clever is putting AI{" "}
                <span className="underline decoration-highlight decoration-[3px] underline-offset-[10px]">
                  to work
                </span>
                .
              </h1>
              <p className="mt-7 max-w-xl text-lg leading-relaxed text-ink-muted">
                CaseSpace captures each AI workflow people build at Clever —
                what it does, who built it and the time it gives back — and
                turns them into a casebook the whole company can learn from.
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-3">
                {googleConfigured ? (
                  <form action={signInWithGoogle}>
                    <button type="submit" className="btn-primary px-5 py-3 text-base">
                      <GoogleMark />
                      Sign in with Google
                    </button>
                  </form>
                ) : (
                  <a href="#sign-in" className="btn-primary px-5 py-3 text-base">
                    Sign in
                  </a>
                )}
                <a href="#how-it-works" className="btn-secondary px-5 py-3 text-base">
                  See how it works
                </a>
              </div>
              <p className="mt-4 text-sm text-ink-faint">
                For Clever employees · sign in with your clever.com Google
                account
              </p>
              {error && <AccessDenied className="mt-6 max-w-xl" />}
            </div>
            <LandingMock />
          </div>
        </section>

        <LandingPillars />
        <LandingFeatures />
        <LandingHowItWorks />
        <LandingAudiences />
        <LandingPrinciples />

        {/* The door itself. */}
        <section
          id="sign-in"
          aria-labelledby="signin-form-title"
          className="scroll-mt-20 px-6 py-24"
        >
          <div className="relative isolate mx-auto max-w-3xl overflow-hidden rounded-3xl bg-wash px-6 py-14 text-center sm:px-12">
            <Orbit
              satellites={2}
              className="pointer-events-none absolute -bottom-24 -left-48 -z-10 w-[36rem] opacity-50"
            />
            <OrbitMark className="mx-auto size-10" />
            <h2
              id="signin-form-title"
              className="mt-5 font-serif text-3xl tracking-tight md:text-4xl"
            >
              See what Clever is building.
            </h2>
            <p className="mx-auto mt-3 max-w-md text-ink-muted">
              Sign in with your clever.com Google account. Every record is
              open to everyone at Clever.
            </p>

            {error && <AccessDenied className="mx-auto mt-6 max-w-md text-left" />}

            <div className="mx-auto mt-8 max-w-sm space-y-6">
              {googleConfigured ? (
                <form action={signInWithGoogle}>
                  <button type="submit" className="btn-primary w-full py-3 text-base">
                    <GoogleMark />
                    Sign in with Google
                  </button>
                </form>
              ) : (
                <p className="rounded-lg border border-hairline bg-paper px-4 py-3 text-left text-sm text-ink-muted">
                  Google sign-in isn&rsquo;t configured yet — set{" "}
                  <code className="text-ink">AUTH_GOOGLE_ID</code> and{" "}
                  <code className="text-ink">AUTH_GOOGLE_SECRET</code>.
                </p>
              )}

              {devLoginEnabled && (
                <form
                  action={signInWithDevEmail}
                  className="border-t border-hairline-strong/50 pt-6 text-left"
                >
                  <label htmlFor="dev-email" className="block text-sm text-ink-muted">
                    Dev sign-in (local only) — any allowed email
                  </label>
                  <div className="mt-2 flex gap-2">
                    <input
                      id="dev-email"
                      name="email"
                      type="email"
                      required
                      placeholder="you@clever.com"
                      className="min-w-0 flex-1 rounded-md border border-hairline-strong bg-paper px-3 py-2 text-sm placeholder:text-ink-faint focus:border-accent"
                    />
                    <button type="submit" className="btn-secondary">
                      Enter
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-hairline bg-surface">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-6 py-8 text-sm text-ink-muted sm:flex-row sm:items-center sm:justify-between">
          <span className="flex items-center gap-2">
            <OrbitMark className="size-5" />
            <span>
              <span className="font-medium text-ink">CaseSpace</span> ·
              Clever&rsquo;s casebook of AI workflows
            </span>
          </span>
          <span className="text-ink-faint">
            Internal to Clever. Sign-in requires a clever.com Google account.
          </span>
        </div>
      </footer>
    </div>
  );
}

/** Shown at the hero and at the sign-in box, so it is seen wherever you are. */
function AccessDenied({ className = "" }: { className?: string }) {
  return (
    <p
      role="alert"
      className={`rounded-r-md border-l-2 border-flag bg-flag-wash px-4 py-3 text-sm text-ink ${className}`}
    >
      That email doesn&rsquo;t have access. Sign in with your clever.com
      account, or ask a CaseSpace admin to add your address.
    </p>
  );
}

/** Google's "G", in its own colours, as Google's sign-in guidelines ask. */
function GoogleMark() {
  return (
    <span className="mr-1 inline-flex size-5 items-center justify-center rounded-full bg-paper">
      <svg aria-hidden viewBox="0 0 48 48" className="size-3.5">
        <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5Z" />
        <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7Z" />
        <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44Z" />
        <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5Z" />
      </svg>
    </span>
  );
}
