"use client";

import { useState, useTransition } from "react";
import {
  addFeelingReply,
  deleteFeeling,
  deleteFeelingReply,
  shareFeeling,
  toggleReaction,
} from "@/actions/feelings";
import { MOODS, timeAgo } from "@/lib/utils";

export type FeelingItem = {
  id: number;
  mood: string;
  body: string;
  authorLabel: string;
  createdAt: string;
  reactions: number;
  reacted: boolean;
  replies: { id: number; body: string; anonName: string; createdAt: string }[];
};

type Props = {
  schoolName: string;
  counselorName: string | null;
  counselorEmail: string | null;
  isStaff: boolean;
  feelings: FeelingItem[];
};

export default function FeelingsClient({ schoolName, counselorName, counselorEmail, isStaff, feelings }: Props) {
  const [mood, setMood] = useState("anxious");
  const [body, setBody] = useState("");
  const [anonymous, setAnonymous] = useState(true);
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const shown = filter === "all" ? feelings : feelings.filter((f) => f.mood === filter);

  function share() {
    setError("");
    startTransition(async () => {
      const res = await shareFeeling({ mood, body, anonymous });
      if (res.ok) setBody("");
      else setError(res.error ?? "Something went wrong.");
    });
  }

  return (
    <div>
      <div className="page-hero px-6 py-6 sm:px-8">
        <h1 className="flex items-center gap-3 text-3xl font-semibold sm:text-4xl">
          <span>💬</span> Feelings corner
        </h1>
        <p className="mt-1 text-sm sm:text-base">
          A safe, anonymous space for {schoolName}. Share, support and give kind advice.
        </p>
      </div>

      <div className="mx-auto max-w-4xl space-y-5 px-5 py-6 sm:px-8">
        <section className="card">
          <h2 className="text-xl font-semibold">Need to talk to someone now?</h2>
          <p className="mt-3 leading-7 text-white/70">
            If you feel unsafe or need real help, contact{" "}
            <b className="text-white">{counselorName ?? "a teacher"}</b>
            {counselorName ? " (Student support)" : ""} at {schoolName}, or ask any teacher. This page is peer support,
            not emergency help.
          </p>
          {counselorEmail && (
            <a href={`mailto:${counselorEmail}`} className="btn btn-ghost mt-4">
              ✉ Email the counselor
            </a>
          )}
        </section>

        <section className="card">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-semibold">Share a feeling</h2>
            <span className="text-sm text-white/50">No judgement. Be kind.</span>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-[200px_1fr]">
            <div>
              <label htmlFor="mood" className="label">
                Mood
              </label>
              <select id="mood" value={mood} onChange={(e) => setMood(e.target.value)} className="input">
                {MOODS.map((m) => (
                  <option key={m.key} value={m.key}>
                    {m.emoji} {m.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="feel" className="label">
                What&apos;s on your mind?
              </label>
              <textarea
                id="feel"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={3}
                maxLength={1000}
                placeholder="Write what you feel. No names, no bullying."
                className="input resize-y"
              />
            </div>
          </div>
          <label className="mt-4 flex cursor-pointer items-center gap-3 text-[15px]">
            <input
              type="checkbox"
              checked={anonymous}
              onChange={(e) => setAnonymous(e.target.checked)}
              className="h-5 w-5 accent-blue-600"
            />
            Post anonymously (your username will be hidden)
          </label>
          {error && <p className="mt-3 text-sm text-red-300">{error}</p>}
          <div className="mt-4 flex justify-end">
            <button
              type="button"
              onClick={share}
              disabled={pending || body.trim().length < 3}
              className="btn btn-blue !px-6 !py-3 !text-base"
            >
              {pending ? "Sharing…" : "Share feeling"}
            </button>
          </div>
        </section>

        <section className="card">
          <h2 className="text-xl font-semibold">Filter by mood</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={`chip ${filter === "all" ? "chip-active" : ""}`} onClick={() => setFilter("all")}>
              🌈 All
            </button>
            {MOODS.map((m) => (
              <button
                key={m.key}
                type="button"
                className={`chip ${filter === m.key ? "chip-active" : ""}`}
                onClick={() => setFilter(m.key)}
              >
                {m.emoji} {m.label}
              </button>
            ))}
          </div>
        </section>

        {shown.length === 0 && (
          <div className="card text-center text-white/60">
            Nothing here yet. Be the first to share how you feel 💛
          </div>
        )}
        {shown.map((f) => (
          <FeelingCard key={f.id} f={f} isStaff={isStaff} />
        ))}
      </div>
    </div>
  );
}

function FeelingCard({ f, isStaff }: { f: FeelingItem; isStaff: boolean }) {
  const [open, setOpen] = useState(false);
  const [reply, setReply] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const mood = MOODS.find((m) => m.key === f.mood) ?? MOODS[0];

  function run(fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) {
    setError("");
    startTransition(async () => {
      const res = await fn();
      if (res.ok) after?.();
      else setError(res.error ?? "Something went wrong.");
    });
  }

  return (
    <article className="card !p-0 overflow-hidden">
      <div className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className={`rounded-full px-3 py-1 font-medium ${mood.badge}`}>
              {mood.emoji} {mood.label}
            </span>
            <span className="text-white/65">🎭 {f.authorLabel}</span>
            <span className="text-white/45">• {timeAgo(f.createdAt)}</span>
          </div>
          {isStaff && (
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                if (window.confirm("Delete this post?")) run(() => deleteFeeling(f.id));
              }}
              className="cursor-pointer text-sm font-medium text-red-400 hover:text-red-300"
            >
              🗑 Delete
            </button>
          )}
        </div>

        <p className="mt-4 whitespace-pre-wrap break-words text-[17px] leading-7">{f.body}</p>

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            disabled={pending}
            onClick={() => run(() => toggleReaction(f.id))}
            className={`chip !px-4 !py-2 ${f.reacted ? "!border-brand !bg-brand/20 !text-brand" : ""}`}
          >
            🤗 Me too · {f.reactions}
          </button>
          <button type="button" onClick={() => setOpen((o) => !o)} className="chip !px-4 !py-2" aria-expanded={open}>
            💬 Give advice ({f.replies.length})
          </button>
        </div>
        {error && <p className="mt-3 text-sm text-red-300">{error}</p>}
      </div>

      {open && (
        <div className="space-y-3 border-t border-white/5 bg-black/10 p-5">
          {f.replies.length === 0 && <p className="text-sm text-white/50">No advice yet. Be the first to help.</p>}
          {f.replies.map((r) => (
            <div key={r.id} className="rounded-xl bg-ink px-4 py-3">
              <div className="flex items-center justify-between gap-2 text-sm text-white/55">
                <span>
                  🎭 {r.anonName} <span className="text-white/40">• {timeAgo(r.createdAt)}</span>
                </span>
                {isStaff && (
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => run(() => deleteFeelingReply(r.id))}
                    className="cursor-pointer font-medium text-red-400 hover:text-red-300"
                  >
                    🗑 Delete
                  </button>
                )}
              </div>
              <p className="mt-1 whitespace-pre-wrap break-words">{r.body}</p>
            </div>
          ))}
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              run(() => addFeelingReply(f.id, reply), () => setReply(""));
            }}
          >
            <input
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              placeholder="Write kind advice (posted anonymously)…"
              maxLength={800}
              className="input"
            />
            <button type="submit" disabled={pending || reply.trim().length < 2} className="btn btn-blue">
              Send
            </button>
          </form>
        </div>
      )}
    </article>
  );
}
