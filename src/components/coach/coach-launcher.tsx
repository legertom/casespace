"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { onAskCoach } from "@/lib/coach-bus";
import { CoachChat } from "./coach-chat";
import { CoachIcon } from "./coach-icon";

/**
 * The floating Coach: available on every page, one persistent panel
 * conversation per browser (survives navigation via a stable chat id).
 */
export function CoachLauncher() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [chatId, setChatId] = useState<string | null>(null);
  const [seed, setSeed] = useState<{ text: string; nonce: number } | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // "Ask the Coach" from anywhere on the page opens the panel with the text
  // waiting in the composer.
  useEffect(
    () =>
      onAskCoach(({ text }) => {
        setOpen(true);
        setSeed({ text, nonce: Date.now() });
      }),
    [],
  );

  useEffect(() => {
    const key = "casespace-coach-panel-chat";
    let id = localStorage.getItem(key);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(key, id);
    }
    setChatId(id);
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    if (open) {
      document.addEventListener("keydown", onKey);
      return () => document.removeEventListener("keydown", onKey);
    }
  }, [open]);

  // The full-page Coach replaces the panel.
  if (pathname === "/coach") return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={open ? "Close the Coach" : "Open the Coach"}
        className="fixed bottom-5 right-5 z-40 flex items-center gap-2.5 rounded-full bg-ink py-2 pl-2 pr-4 text-sm font-semibold text-paper shadow-lift ring-1 ring-paper/10 transition-all hover:-translate-y-0.5 hover:bg-accent-deep"
      >
        <span
          aria-hidden
          className="flex size-7 items-center justify-center rounded-full bg-accent text-paper"
        >
          <CoachIcon className="size-3.5" />
        </span>
        {open ? "Close" : "Coach"}
      </button>

      {open && chatId && (
        <div
          ref={panelRef}
          role="dialog"
          aria-label="CaseSpace Coach"
          className="fixed bottom-20 right-5 z-40 flex h-[36rem] max-h-[calc(100vh-7rem)] w-[26rem] max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-xl border border-hairline bg-paper shadow-lift"
        >
          <div className="flex items-center justify-between gap-3 bg-ink px-4 py-3 text-paper">
            <p className="flex shrink-0 items-center gap-2 whitespace-nowrap font-serif text-[1.0625rem] tracking-tight">
              <span
                aria-hidden
                className="flex size-6 items-center justify-center rounded-full bg-accent"
              >
                <CoachIcon className="size-3" />
              </span>
              The Coach
            </p>
            <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1 text-xs font-medium">
              <button
                type="button"
                className="text-paper/75 hover:text-paper hover:underline hover:underline-offset-2"
                onClick={() => {
                  const id = crypto.randomUUID();
                  localStorage.setItem("casespace-coach-panel-chat", id);
                  setChatId(id);
                }}
              >
                New chat
              </button>
              {/* Discovery starts on the full page rather than in here. The
                  panel is one persistent conversation per browser, and
                  working a problem through wants both the room and a chat of
                  its own — turning this into a mode switcher would be the
                  wrong shape for a 26rem box. */}
              <Link
                href="/coach?intent=discovery"
                className="text-paper/75 hover:text-paper hover:underline hover:underline-offset-2"
                onClick={() => setOpen(false)}
              >
                Work through an idea ↗
              </Link>
              <Link
                href="/coach"
                className="text-paper/75 hover:text-paper hover:underline hover:underline-offset-2"
                onClick={() => setOpen(false)}
              >
                Full page ↗
              </Link>
            </div>
          </div>
          <CoachChat key={chatId} chatId={chatId} seed={seed ?? undefined} compact />
        </div>
      )}
    </>
  );
}
