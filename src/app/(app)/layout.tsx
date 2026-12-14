import Link from "next/link";
import { requireUser } from "@/lib/current-user";
import { signOut } from "@/auth";
import { aiConfigured } from "@/lib/ai/config";
import {
  canCreateUseCase,
  canViewCoachLearnings,
  canViewTrash,
  canViewWins,
} from "@/lib/permissions";
import { VIEW_AS_LABELS, VIEW_AS_PROSE, VIEW_AS_ROLES } from "@/lib/view-as";
import { startViewAsAction, stopViewAsAction } from "@/server/actions-view-as";
import { CoachLauncher } from "@/components/coach/coach-launcher";
import { HoverMenu } from "@/components/hover-menu";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { Avatar } from "@/components/ui/avatar";
import { OrbitMark, Wordmark } from "@/components/ui/orbit";
import { PrimaryNav } from "@/components/ui/primary-nav";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  const isRealAdmin = user.realRole === "admin";

  async function doSignOut() {
    "use server";
    await signOut({ redirectTo: "/signin" });
  }

  const adminLinks = [
    canViewWins(user.role) && { href: "/wins", label: "Wins" },
    canViewCoachLearnings(user.role) && { href: "/learnings", label: "Coach learnings" },
    user.role === "admin" && { href: "/groups", label: "Saved groups" },
    user.role === "admin" && { href: "/feedback", label: "Feedback" },
    user.role === "admin" && { href: "/backup", label: "Backup" },
    canViewTrash(user.role) && { href: "/trash", label: "Trash" },
  ].filter((x): x is { href: string; label: string } => !!x);

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-ink focus:px-3 focus:py-2 focus:text-paper"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-30 border-b border-hairline bg-paper/95 backdrop-blur supports-[backdrop-filter]:bg-paper/85">
        <div className="mx-auto flex h-16 max-w-6xl items-stretch justify-between gap-6 px-6">
          <div className="flex items-stretch gap-6">
            <Link href="/" className="flex items-center" aria-label="CaseSpace home">
              <Wordmark />
            </Link>
            <PrimaryNav variant="bar" />
          </div>
          <div className="flex items-center gap-3 md:gap-4">
            {canCreateUseCase(user.role) && (
              <Link href="/use-cases/new" className="btn-primary hidden md:inline-flex">
                Log a use case
              </Link>
            )}
            <HoverMenu
              className="relative lg:hidden"
              triggerLabel="Open menu"
              triggerClassName="flex cursor-pointer items-center justify-center rounded-md border border-hairline p-2 text-ink-muted hover:text-ink"
              panelClassName="absolute right-0 z-40 mt-2 w-60 rounded-lg border border-hairline bg-paper p-3 shadow-lift"
              trigger={
                <svg
                  aria-hidden
                  viewBox="0 0 20 20"
                  className="size-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                >
                  <path d="M3 5.5h14M3 10h14M3 14.5h14" />
                </svg>
              }
            >
              <div>
                <PrimaryNav variant="stack" />
                {canCreateUseCase(user.role) && (
                  <Link href="/use-cases/new" className="btn-primary mt-3 w-full md:hidden">
                    Log a use case
                  </Link>
                )}
              </div>
            </HoverMenu>
            <NotificationBell
              userId={user.id}
              isAdmin={user.role === "admin"}
            />
            {/* The name is a link to your own profile, and hovering it opens
                the menu — so the commonest destination costs a click, not a
                click plus a read of five other options. */}
            <HoverMenu
              className="relative"
              href="/people/me"
              trigger={
                <span className="flex items-center gap-2">
                  <Avatar name={user.name} image={user.image} size="sm" />
                  <span className="hidden xl:inline">{user.name}</span>
                </span>
              }
              triggerClassName="block text-sm font-medium text-ink-muted hover:text-ink"
              panelClassName="absolute right-0 z-40 mt-2 w-64 rounded-lg border border-hairline bg-paper p-4 shadow-lift"
            >
              <div>
                <p className="truncate text-sm font-medium">{user.name}</p>
                <p className="truncate text-sm text-ink-muted">{user.primaryEmail}</p>
                <p className="eyebrow mt-1">
                  {user.viewingAs
                    ? `${user.realRole} · viewing as ${VIEW_AS_LABELS[user.viewingAs]}`
                    : user.role}
                </p>
                {adminLinks.length > 0 && (
                  <div className="mt-3 border-t border-hairline pt-3 text-sm">
                    <p className="eyebrow">Run the program</p>
                    {adminLinks.map((l) => (
                      <Link key={l.href} href={l.href} className="block py-1 hover:text-accent">
                        {l.label}
                      </Link>
                    ))}
                  </div>
                )}
                {isRealAdmin && (
                  <div className="mt-3 border-t border-hairline pt-3 text-sm">
                    <p className="eyebrow">View as</p>
                    {VIEW_AS_ROLES.map((r) => (
                      <form key={r} action={startViewAsAction.bind(null, r)}>
                        <button
                          type="submit"
                          disabled={user.viewingAs === r}
                          className="py-1 hover:text-accent disabled:text-ink-faint disabled:hover:text-ink-faint"
                        >
                          {VIEW_AS_LABELS[r]}
                          {user.viewingAs === r && " (current)"}
                        </button>
                      </form>
                    ))}
                    {user.viewingAs && (
                      <form action={stopViewAsAction}>
                        <button type="submit" className="py-1 hover:text-accent">
                          Back to admin
                        </button>
                      </form>
                    )}
                  </div>
                )}
                <div className="mt-3 border-t border-hairline pt-3 text-sm">
                  <Link
                    href="/people/me"
                    className="block py-1 hover:text-accent"
                  >
                    My profile
                  </Link>
                  <Link href="/profile" className="block py-1 hover:text-accent">
                    MCP &amp; API
                  </Link>
                  <form action={doSignOut}>
                    <button type="submit" className="py-1 hover:text-accent">
                      Sign out
                    </button>
                  </form>
                </div>
              </div>
            </HoverMenu>
          </div>
        </div>
      </header>
      {user.viewingAs && (
        <div className="border-b border-hairline bg-highlight-wash">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-6 py-2 text-sm text-ink">
            <p>
              Previewing as <strong>{VIEW_AS_PROSE[user.viewingAs]}</strong> —
              writes and admin surfaces are restricted to match.
            </p>
            <form action={stopViewAsAction}>
              <button type="submit" className="underline underline-offset-2">
                Back to admin
              </button>
            </form>
          </div>
        </div>
      )}
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-6 py-10 md:py-12">
        {children}
      </main>
      <footer className="border-t border-hairline bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-3 px-6 py-6 text-sm text-ink-muted">
          <p className="flex items-center gap-2">
            <OrbitMark className="size-5" />
            <span>
              <span className="font-medium text-ink">CaseSpace</span> · Clever&rsquo;s
              casebook of AI workflows
            </span>
          </p>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-1">
            <Link href="/use-cases" className="hover:text-ink">Use cases</Link>
            <Link href="/dashboard" className="hover:text-ink">Program</Link>
            <Link href="/whats-new" className="hover:text-ink">What&rsquo;s New</Link>
            <Link href="/docs" className="hover:text-ink">Docs</Link>
          </nav>
        </div>
      </footer>
      {aiConfigured() && <CoachLauncher />}
    </div>
  );
}
