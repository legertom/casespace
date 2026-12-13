import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import { auth, devLoginEnabled, googleConfigured, signIn } from "@/auth";
import { Orbit, Wordmark } from "@/components/ui/orbit";

export const metadata = { title: "Sign in" };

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
    <main className="min-h-screen bg-paper lg:grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      {/* The brand panel: what CaseSpace is, on Clever's pale-blue wash. */}
      <section
        aria-labelledby="signin-title"
        className="relative isolate overflow-hidden bg-wash px-6 pb-12 pt-8 sm:px-10 lg:flex lg:min-h-screen lg:flex-col lg:px-14 lg:py-12"
      >
        <Orbit className="pointer-events-none absolute -right-48 -top-14 -z-10 w-[34rem] opacity-60 sm:-right-40 sm:w-[42rem] lg:-bottom-16 lg:-right-64 lg:top-auto lg:w-[54rem] lg:opacity-90" />
        <Wordmark />
        <div className="mt-14 max-w-xl sm:mt-20 lg:my-auto lg:pb-10">
          <p className="eyebrow text-accent-deep">
            Clever · AI Enablement · H2 2026
          </p>
          <h1
            id="signin-title"
            className="mt-4 font-serif text-4xl leading-[1.08] tracking-tight text-ink sm:text-5xl"
          >
            Every AI workflow Clever has built, in one casebook.
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-ink-muted">
            CaseSpace is Clever&rsquo;s casebook of AI use cases — and the
            live scoreboard for the H2 2026 AI Enablement program.
          </p>
        </div>
      </section>

      {/* The door itself. */}
      <section
        aria-labelledby="signin-form-title"
        className="flex items-start justify-center px-6 py-12 sm:px-10 lg:items-center lg:py-12"
      >
        <div className="w-full max-w-sm">
          <h2
            id="signin-form-title"
            className="font-serif text-3xl tracking-tight text-ink"
          >
            Sign in
          </h2>
          <p className="mt-2 text-ink-muted">
            For Clever employees — sign in with a clever.com Google account.
          </p>

          {error && (
            <p
              role="alert"
              className="mt-6 rounded-r-md border-l-2 border-flag bg-flag-wash px-4 py-3 text-sm text-ink"
            >
              That email doesn&rsquo;t have access. Sign in with your clever.com
              account, or ask Tom to add your address to the allowlist.
            </p>
          )}

          <div className="mt-8 space-y-6">
            {googleConfigured ? (
              <form action={signInWithGoogle}>
                <button type="submit" className="btn-primary w-full py-2.5">
                  Sign in with Google
                </button>
              </form>
            ) : (
              <p className="rounded-lg border border-hairline bg-surface px-4 py-3 text-sm text-ink-muted">
                Google sign-in isn&rsquo;t configured yet — set{" "}
                <code className="text-ink">AUTH_GOOGLE_ID</code> and{" "}
                <code className="text-ink">AUTH_GOOGLE_SECRET</code>.
              </p>
            )}

            {devLoginEnabled && (
              <form
                action={signInWithDevEmail}
                className="border-t border-hairline pt-6"
              >
                <label
                  htmlFor="dev-email"
                  className="block text-sm text-ink-muted"
                >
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

          {/* The only prose an anonymous visitor (or a scraper) can read, so
              it says what the app actually is. */}
          <p className="mt-10 border-t border-hairline pt-6 text-sm leading-relaxed text-ink-faint">
            Inside: every documented AI workflow as a record with a named
            owner, its status in a seven-stage pipeline, and measured ROI
            evidence; a program dashboard tracking 45 documented use cases and
            15 with confirmed positive ROI; a weekly What&rsquo;s New post; and
            an AI Coach that drafts records a human confirms.
          </p>
        </div>
      </section>
    </main>
  );
}
