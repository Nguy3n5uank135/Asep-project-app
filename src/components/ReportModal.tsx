"use client";

import { useState, useTransition } from "react";
import { reportItem } from "@/actions/posts";
import Modal from "@/components/Modal";
import { REPORT_REASONS } from "@/lib/utils";

export default function ReportModal({
  type,
  id,
  onClose,
}: {
  type: "post" | "club_post";
  id: number;
  onClose: () => void;
}) {
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [pending, startTransition] = useTransition();

  function submit() {
    setError("");
    startTransition(async () => {
      const res = await reportItem({ type, id, reason, note });
      if (res.ok) setSent(true);
      else setError(res.error ?? "Something went wrong.");
    });
  }

  return (
    <Modal title="Report this post" onClose={onClose}>
      {sent ? (
        <div className="text-center">
          <p className="text-4xl">💛</p>
          <p className="mt-3 text-lg font-medium">Thank you for speaking up.</p>
          <p className="mt-1 text-sm text-white/65">A teacher will look at your report soon.</p>
          <button type="button" onClick={onClose} className="btn btn-primary mt-5">
            Close
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <label htmlFor="reason" className="label">
              What is wrong?
            </label>
            <select id="reason" value={reason} onChange={(e) => setReason(e.target.value)} className="input">
              {REPORT_REASONS.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="note" className="label">
              Tell the teacher more (optional)
            </label>
            <textarea
              id="note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
              maxLength={400}
              className="input resize-y"
              placeholder="For example: it is about a specific person."
            />
          </div>
          {error && <p className="text-sm text-red-300">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="btn btn-ghost">
              Cancel
            </button>
            <button type="button" onClick={submit} disabled={pending} className="btn btn-danger">
              {pending ? "Sending…" : "🚩 Send report"}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
