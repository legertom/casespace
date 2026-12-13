"use client";

import { useState } from "react";

/**
 * Copies the whole program snapshot as text — for a slide deck, a doc, or an
 * AI assistant that cannot open CaseSpace. The text is rendered on the
 * server with the page, so what is copied is exactly what the page shows.
 *
 * Some browsers and embedded views refuse the clipboard. Then the button
 * opens the text at the bottom of the page and selects it, tries the older
 * copy command on the selection, and if that is refused too, leaves it
 * selected so ⌘C is all that's left to do.
 */
export function CopySnapshot({
  text,
  targetId,
}: {
  text: string;
  /** The <details> holding the same text in a <pre>, for the fallback. */
  targetId: string;
}) {
  const [state, setState] = useState<"idle" | "copied" | "selected">("idle");

  async function copy() {
    let next: "copied" | "selected" = "copied";
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      next = selectFallback(targetId) ? "copied" : "selected";
    }
    setState(next);
    setTimeout(() => setState("idle"), next === "copied" ? 4000 : 10000);
  }

  return (
    <div className="flex flex-col items-start gap-1.5 sm:items-end">
      <button type="button" onClick={copy} className="btn-primary">
        {state === "copied" ? "Copied" : "Copy it all as text"}
      </button>
      <p role="status" className="min-h-4 text-xs text-ink-muted">
        {state === "copied" &&
          "Ready to paste: every number, record and AI Lead below."}
        {state === "selected" &&
          "This browser won't let the page copy. The text is selected at the bottom of the page: press ⌘C (Ctrl+C) to copy it."}
      </p>
    </div>
  );
}

/** Open the text, select it, and try the older copy command. True if it copied. */
function selectFallback(targetId: string): boolean {
  const details = document.getElementById(targetId);
  const pre = details?.querySelector("pre");
  if (!(details instanceof HTMLDetailsElement) || !pre) return false;
  details.open = true;
  const range = document.createRange();
  range.selectNodeContents(pre);
  const selection = window.getSelection();
  selection?.removeAllRanges();
  selection?.addRange(range);
  pre.scrollIntoView({ block: "start", behavior: "smooth" });
  try {
    return document.execCommand("copy");
  } catch {
    return false;
  }
}
