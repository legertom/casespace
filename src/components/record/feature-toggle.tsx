"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ErrorNote } from "@/components/error-note";
import type { ActionResult } from "@/server/actions";
import { setFeaturedAction } from "@/server/actions-showcase";

/**
 * Feature this record in the home page's spotlight — admin only, enforced
 * by the action. Order on the home page is the order records were featured.
 */
export function FeatureToggle({
  id,
  featured,
}: {
  id: string;
  featured: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<ActionResult | null>(null);

  function toggle(next: boolean) {
    setError(null);
    startTransition(async () => {
      const res = await setFeaturedAction(id, next);
      if (res.error) setError(res);
      else router.refresh();
    });
  }

  return (
    <div className="text-sm">
      <label className="flex items-start gap-2">
        <input
          type="checkbox"
          checked={featured}
          disabled={pending}
          onChange={(e) => toggle(e.target.checked)}
          className="mt-0.5 accent-[var(--color-accent)]"
        />
        <span className={featured ? "" : "text-ink-muted"}>
          Feature on the home page
        </span>
      </label>
      <p className="mt-1 text-xs text-ink-muted">
        {featured
          ? "In the spotlight, in the order you featured it. Up to six at a time."
          : "Puts it in the home page spotlight, after the ones already there."}
      </p>
      {error && <ErrorNote result={error} className="mt-1" />}
    </div>
  );
}
