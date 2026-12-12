"use client";

import { Flag } from "lucide-react";
import { useState } from "react";
import { fileReport } from "@/app/actions";
import type { ReportTarget } from "@/lib/types";
import { ActionError, useAction } from "./auth";
import { Sheet } from "./sheet";

export function ReportButton({ type, id, label = "Report" }: { type: ReportTarget; id: string; label?: string }) {
  const { run, pending, error } = useAction();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [sent, setSent] = useState(false);

  return (
    <>
      <button
        type="button"
        className="btn btn-sm"
        onClick={() => run(async () => ({ ok: true }), () => { setSent(false); setReason(""); setOpen(true); })}
      >
        <Flag size={14} aria-hidden /> {label}
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Report a problem">
        {sent ? (
          <p role="status">Thanks. An admin will review this.</p>
        ) : (
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); run(() => fileReport(type, id, reason), () => setSent(true)); }}>
            <label className="block">
              <span className="label">What happened?</span>
              <textarea className="field" rows={3} required minLength={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
            </label>
            <p className="text-sm text-muted">If someone is in danger now, call 112.</p>
            <ActionError error={error} />
            <button className="btn btn-primary w-full" disabled={pending}>Send report</button>
          </form>
        )}
      </Sheet>
    </>
  );
}
