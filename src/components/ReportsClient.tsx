"use client";

import { useState, useTransition } from "react";
import { resolveReport } from "@/actions/reports";
import { timeAgo } from "@/lib/utils";

export type ReportItem = {
  id: number;
  status: string;
  resolution: string;
  resolvedByName: string | null;
  reason: string;
  note: string;
  snapshot: string;
  contextLabel: string;
  authorName: string;
  authorId: number | null;
  authorWarnCount: number | null;
  authorRole: string;
  reporterName: string;
  targetDeleted: boolean;
  createdAt: string;
};

const resolutionText: Record<string, string> = {
  deleted_warned: "🗑 Post deleted and author warned",
  resolved: "✓ Marked resolved",
  dismissed: "Dismissed",
};

export default function ReportsClient({ reports, isHead }: { reports: ReportItem[]; isHead: boolean }) {
  const [tab, setTab] = useState<"open" | "resolved">("open");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<number | null>(null);
  const [, startTransition] = useTransition();

  const open = reports.filter((r) => r.status === "open");
  const closed = reports.filter((r) => r.status !== "open");
  const list = tab === "open" ? open : closed;

  function act(id: number, action: "delete_warn" | "resolved" | "dismissed") {
    if (action === "delete_warn" && !window.confirm("Delete this post and warn its author?")) return;
    setError("");
    setBusy(id);
    startTransition(async () => {
      const res = await resolveReport(id, action);
      if (!res.ok) setError(res.error ?? "Something went wrong.");
      setBusy(null);
    });
  }

  return (
    <div className="mx-auto max-w-4xl px-5 py-6 sm:px-8">
      <h1 className="flex items-center gap-3 text-3xl font-semibold sm:text-4xl">
        <span>🚩</span> Reports
      </h1>
      <p className="mt-1 text-sm text-white/60">
        {isHead
          ? "You see every report in your school, including reports about teachers."
          : "You see reports about student posts. Reports about teachers go to the head teacher."}
      </p>

      <div className="mt-5 flex gap-3">
        <button
          type="button"
          onClick={() => setTab("open")}
          className={`btn !px-6 !py-2.5 !text-base ${tab === "open" ? "btn-primary" : "btn-ghost !bg-panel"}`}
        >
          Open ({open.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("resolved")}
          className={`btn !px-6 !py-2.5 !text-base ${tab === "resolved" ? "btn-primary" : "btn-ghost !bg-panel"}`}
        >
          Resolved ({closed.length})
        </button>
      </div>

      {error && <p className="mt-4 rounded-xl bg-red-500/10 px-4 py-2 text-sm text-red-300">{error}</p>}

      <div className="mt-5 space-y-5">
        {list.length === 0 && (
          <div className="card text-center text-white/60">
            {tab === "open" ? "🎉 No open reports. Everything is calm." : "Nothing has been resolved yet."}
          </div>
        )}
        {list.map((r) => (
          <article key={r.id} className="rounded-3xl bg-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="rounded-full bg-red-600 px-3 py-0.5 text-sm font-medium">{r.reason}</span>
                <span className="text-sm text-white/60">in {r.contextLabel}</span>
              </div>
              <span className="text-sm text-white/60">
                reported by @{r.reporterName} · {timeAgo(r.createdAt)}
              </span>
            </div>

            <div className="mt-3 rounded-xl bg-ink p-4">
              <p className="text-sm text-white/60">
                Post by @{r.authorName}
                {r.authorRole !== "student" && (
                  <span className="ml-2 rounded-full bg-brand/20 px-2 py-0.5 text-xs text-brand">
                    {r.authorRole === "head" ? "Head" : "Teacher"}
                  </span>
                )}
              </p>
              <p className="mt-1 break-words text-[17px]">{r.snapshot}</p>
              {r.targetDeleted && <p className="mt-2 text-xs italic text-white/45">This post has already been deleted.</p>}
            </div>

            {r.note && <p className="mt-3 text-white/80">📝 “{r.note}”</p>}

            <p
              className={`mt-3 inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm ${
                (r.authorWarnCount ?? 0) > 0 ? "bg-amber-400/15 text-amber-200" : "bg-white/5 text-white/60"
              }`}
            >
              ⚠️ @{r.authorName} has been warned{" "}
              <b>
                {r.authorWarnCount ?? 0} time{r.authorWarnCount === 1 ? "" : "s"}
              </b>{" "}
              before
            </p>

            {r.status === "open" ? (
              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={busy === r.id}
                  onClick={() => act(r.id, "delete_warn")}
                  className="btn !rounded-xl bg-red-600 !px-5 !py-3 !text-base text-white hover:bg-red-500"
                >
                  🗑 Delete post and warn the author
                </button>
                <button
                  type="button"
                  disabled={busy === r.id}
                  onClick={() => act(r.id, "resolved")}
                  className="btn btn-teal !rounded-xl !px-5 !py-3 !text-base"
                >
                  ✓ Mark resolved
                </button>
                <button
                  type="button"
                  disabled={busy === r.id}
                  onClick={() => act(r.id, "dismissed")}
                  className="btn btn-ghost !rounded-xl !px-5 !py-3 !text-base"
                >
                  Dismiss
                </button>
              </div>
            ) : (
              <p className="mt-4 text-sm text-white/60">
                {resolutionText[r.resolution] ?? "Closed"}
                {r.resolvedByName ? ` by @${r.resolvedByName}` : ""}
              </p>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
