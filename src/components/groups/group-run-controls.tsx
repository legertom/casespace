"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteMeetingGroupRunAction } from "@/server/actions-live-groups";

export function GroupRunControls({ id, showPrint = true }: { id: string; showPrint?: boolean }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function deleteRun() {
    setDeleting(true);
    setError(null);
    try {
      const result = await deleteMeetingGroupRunAction(id);
      if (result.error) { setError(result.error); setDeleting(false); return; }
      router.push("/groups");
      router.refresh();
    } catch {
      setError("Could not delete this attempt.");
      setDeleting(false);
    }
  }
  return <div className="flex flex-wrap items-center gap-3 print:hidden">
    {showPrint && <button type="button" onClick={() => window.print()} className="btn-secondary">Print or save PDF</button>}
    {!confirming ? <button type="button" onClick={() => { setConfirming(true); setError(null); }} className="btn-secondary text-flag hover:border-flag hover:bg-flag-wash hover:text-flag">Delete attempt</button>
      : <span role="group" aria-label="Confirm deletion" className="flex flex-wrap items-center gap-2 rounded-md bg-flag-wash px-3 py-2 text-sm text-ink">
        <span>Delete this attempt and its report permanently?</span>
        <button type="button" disabled={deleting} onClick={() => setConfirming(false)} className="btn-secondary px-3 py-1.5">Cancel</button>
        <button type="button" disabled={deleting} onClick={deleteRun} className="rounded-md border border-flag bg-paper px-3 py-1.5 font-medium text-flag hover:bg-flag hover:text-paper disabled:opacity-50">{deleting ? "Deleting…" : "Delete permanently"}</button>
      </span>}
    {error && <span role="alert" className="text-sm text-flag">{error}</span>}
  </div>;
}
