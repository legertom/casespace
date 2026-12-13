import "server-only";
import { headers } from "next/headers";

/**
 * The deployment's origin, from the request — NEXT_PUBLIC_APP_URL overrides.
 * For links that leave the page as text (a copied snapshot, an MCP config)
 * and so must carry the host with them.
 */
export async function appOrigin(): Promise<string> {
  if (process.env.NEXT_PUBLIC_APP_URL) return process.env.NEXT_PUBLIC_APP_URL;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? "http";
  return `${proto}://${host}`;
}
