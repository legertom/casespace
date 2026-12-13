"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createPatAction, revokePatAction } from "@/server/actions-pats";

interface PatRow {
  id: string;
  name: string;
  tokenPrefix: string;
  lastUsedAt: string | null;
  createdAt: string;
  revoked: boolean;
}

export function PatManager({ tokens }: { tokens: PatRow[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [name, setName] = useState("");
  const [freshToken, setFreshToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <div>
      {freshToken && (
        <div className="mb-6 rounded-lg border border-accent/30 bg-wash p-4">
          <p className="text-sm font-semibold text-ink">
            Your new token — shown once, never again.
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <code className="break-all rounded-md border border-hairline bg-paper px-2.5 py-1.5 font-mono text-sm text-ink">
              {freshToken}
            </code>
            <button
              type="button"
              className="btn-secondary px-3 py-1.5"
              onClick={async () => {
                await navigator.clipboard.writeText(freshToken);
                setCopied(true);
              }}
            >
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
        </div>
      )}

      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setError(null);
          setCopied(false);
          startTransition(async () => {
            const res = await createPatAction(name);
            if (res.error) setError(res.error);
            else if (res.token) {
              setFreshToken(res.token);
              setName("");
              router.refresh();
            }
          });
        }}
      >
        <label className="text-sm">
          <span className="block font-medium text-ink">New token name</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Claude Code on my laptop"
            className="mt-1.5 w-64 max-w-full rounded-md border border-hairline-strong bg-paper px-3 py-2 text-sm placeholder:text-ink-faint focus:border-accent"
          />
        </label>
        <button
          type="submit"
          disabled={pending || !name.trim()}
          className="btn-primary disabled:opacity-60"
        >
          Create token
        </button>
        {error && (
          <p role="alert" className="w-full text-sm text-flag">
            {error}
          </p>
        )}
      </form>

      {tokens.length > 0 && (
        <table className="mt-8 w-full text-sm">
          <thead>
            <tr className="border-b border-hairline text-left">
              <th className="eyebrow py-2 pr-4">Name</th>
              <th className="eyebrow py-2 pr-4">Token</th>
              <th className="eyebrow py-2 pr-4">Last used</th>
              <th className="py-2" />
            </tr>
          </thead>
          <tbody>
            {tokens.map((t) => (
              <tr
                key={t.id}
                className={`border-b border-hairline last:border-0 ${t.revoked ? "text-ink-faint line-through" : ""}`}
              >
                <td className="py-3 pr-4 font-medium">{t.name}</td>
                <td className="py-3 pr-4">
                  <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-xs">{t.tokenPrefix}…</code>
                </td>
                <td className="py-3 pr-4 text-ink-muted">
                  {t.revoked ? "revoked" : t.lastUsedAt ?? "never"}
                </td>
                <td className="py-3 text-right">
                  {!t.revoked && (
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() =>
                        startTransition(async () => {
                          await revokePatAction(t.id);
                          router.refresh();
                        })
                      }
                      className="text-ink-muted underline-offset-2 hover:text-flag hover:underline"
                    >
                      Revoke
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
