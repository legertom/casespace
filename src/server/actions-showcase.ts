"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/db/client";
import { appSettings } from "@/db/schema";
import { FEATURED_SETTING_KEY, toggleFeatured } from "@/lib/showcase";
import type { ActionResult } from "./actions";
import { failure, requireAdminActor } from "./guards";
import { getFeaturedIds } from "./showcase-queries";

/**
 * Feature a record on the home page, or stop featuring it. Admin-only — a
 * program control like the Qualified gate, enforced here rather than by
 * hiding the checkbox. Stored in app_settings, so it needs no migration and
 * a build that predates the showcase simply never reads it.
 */
export async function setFeaturedAction(
  id: string,
  featured: boolean,
): Promise<ActionResult> {
  const gate = await requireAdminActor();
  if (gate.denied) return gate.denied;
  try {
    const next = toggleFeatured(await getFeaturedIds(), id, featured);
    await getDb()
      .insert(appSettings)
      .values({ key: FEATURED_SETTING_KEY, value: next })
      .onConflictDoUpdate({ target: appSettings.key, set: { value: next } });
  } catch (err) {
    return failure(err);
  }
  revalidatePath("/");
  revalidatePath(`/use-cases/${id}`);
  return {};
}
