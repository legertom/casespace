"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { resolveFeedbackAction } from "@/server/actions-feedback";

interface Item {
  id: string;
  message: string;
  path: string | null;
  errorRef: string | null;
  errorDetail: string | null;
  resolvedAt: Date | null;
  createdAt: string;
  reporterName: string | null;
}

export function FeedbackItem({ item }: { item: Item }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const resolved = !!item.resolvedAt;

  return (
    <li className={`card p-5 ${resolved ? "bg-surface shadow-none" : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-ink-faint">
          <span className="font-medium text-ink-muted">
            {item.reporterName ?? "Someone"}
          </span> · {item.createdAt}
          {item.path && <span> · {item.path}</span>}
          {item.errorRef && <span> · ref {item.errorRef}</span>}
        </p>
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              await resolveFeedbackAction(item.id, !resolved);
              router.refresh();
            })
          }
          className="btn-secondary px-3 py-1 text-xs disabled:opacity-60"
        >
          {resolved ? "Reopen" : "Mark resolved"}
        </button>
      </div>
      <p className={`mt-2 whitespace-pre-line text-sm leading-relaxed ${resolved ? "text-ink-muted" : "text-ink"}`}>
        {item.message}
      </p>
      {item.errorDetail && (
        <p className="mt-3 break-words rounded-md border border-hairline bg-surface px-3 py-2 font-mono text-xs text-ink-muted">
          {item.errorDetail}
        </p>
      )}
    </li>
  );
}
