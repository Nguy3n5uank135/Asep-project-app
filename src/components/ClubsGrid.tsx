"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { createClub } from "@/actions/clubs";
import Modal from "@/components/Modal";

export type ClubCard = { id: number; emoji: string; name: string; description: string; members: number };

const EMOJIS = ["🎭", "♟️", "🎨", "⚽", "🎵", "🔬", "📚", "💻", "🌱", "🏀", "🎤", "📷"];

export default function ClubsGrid({
  schoolName,
  clubs,
  canCreate,
}: {
  schoolName: string;
  clubs: ClubCard[];
  canCreate: boolean;
}) {
  const [creating, setCreating] = useState(false);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-3 text-3xl font-semibold">
            <span>🎭</span> Clubs at {schoolName}
          </h2>
          <p className="mt-1 text-white/60">Open a club to see its posts, events and matches, and sign up from inside.</p>
        </div>
        {canCreate && (
          <button type="button" className="btn btn-primary" onClick={() => setCreating(true)}>
            ＋ Create club
          </button>
        )}
      </div>

      <div className="mt-6 grid gap-5 md:grid-cols-2">
        {clubs.length === 0 && <div className="card text-white/60 md:col-span-2">No clubs yet.</div>}
        {clubs.map((c) => (
          <div key={c.id} className="flex flex-col justify-between rounded-2xl border-l-4 border-blue-500 bg-card p-6">
            <div>
              <h3 className="flex items-center gap-3 text-2xl font-medium">
                <span className="text-2xl">{c.emoji}</span> {c.name}
              </h3>
              <p className="mt-2 text-[15px] leading-6 text-white/70">{c.description || "A club at your school."}</p>
            </div>
            <div className="mt-5 flex items-center justify-between">
              <span className="text-sm text-white/55">👥 {c.members} member{c.members === 1 ? "" : "s"}</span>
              <Link href={`/club/${c.id}`} className="btn btn-ghost !px-6">
                Open
              </Link>
            </div>
          </div>
        ))}
      </div>

      {creating && <CreateClubModal onClose={() => setCreating(false)} />}
    </div>
  );
}

function CreateClubModal({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [emoji, setEmoji] = useState(EMOJIS[0]);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function submit() {
    setError("");
    startTransition(async () => {
      const res = await createClub({ name, description, emoji });
      if (res.ok) onClose();
      else setError(res.error ?? "Something went wrong.");
    });
  }

  return (
    <Modal title="Create a club" onClose={onClose}>
      <div className="space-y-4">
        <div>
          <label className="label">Icon</label>
          <div className="flex flex-wrap gap-2">
            {EMOJIS.map((e) => (
              <button
                key={e}
                type="button"
                onClick={() => setEmoji(e)}
                className={`flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-xl ${
                  emoji === e ? "bg-brand/25 ring-2 ring-brand" : "bg-white/5 hover:bg-white/10"
                }`}
              >
                {e}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label htmlFor="cname" className="label">
            Club name
          </label>
          <input id="cname" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} className="input" placeholder="e.g. Science Club" />
        </div>
        <div>
          <label htmlFor="cdesc" className="label">
            Description
          </label>
          <textarea id="cdesc" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} maxLength={300} className="input resize-y" placeholder="What does the club do?" />
        </div>
        {error && <p className="text-sm text-red-300">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary" onClick={submit} disabled={pending || name.trim().length < 3}>
            {pending ? "Creating…" : "Create club"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
