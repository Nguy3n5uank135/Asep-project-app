"use client";

import { useMemo, useState, useTransition } from "react";
import { getStudentDetail, kickUser, type StudentDetail } from "@/actions/panel";
import Modal from "@/components/Modal";
import { SCREEN_LIMIT_SECONDS, formatDuration, roleLabel } from "@/lib/utils";

export type PanelStudent = {
  id: number;
  name: string;
  username: string;
  className: string;
  seconds: number;
  warnCount: number;
};

const MAX_BAR = 4 * 60 * 60;

export default function TeacherPanelClient({ students }: { students: PanelStudent[] }) {
  const [sortByTime, setSortByTime] = useState(false);
  const [query, setQuery] = useState("");
  const [detail, setDetail] = useState<StudentDetail | null>(null);
  const [detailError, setDetailError] = useState("");
  const [kickTarget, setKickTarget] = useState<PanelStudent | null>(null);
  const [kickError, setKickError] = useState("");
  const [pending, startTransition] = useTransition();

  const total = students.length;
  const avg = total ? Math.round(students.reduce((a, s) => a + s.seconds, 0) / total) : 0;
  const over = students.filter((s) => s.seconds > SCREEN_LIMIT_SECONDS).length;

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = students.filter(
      (s) =>
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.username.toLowerCase().includes(q) ||
        s.className.toLowerCase().includes(q),
    );
    if (sortByTime) list = [...list].sort((a, b) => b.seconds - a.seconds);
    return list;
  }, [students, query, sortByTime]);

  function check(id: number) {
    setDetailError("");
    startTransition(async () => {
      const res = await getStudentDetail(id);
      if (res.ok) setDetail(res.data);
      else setDetailError(res.error);
    });
  }

  function confirmKick() {
    if (!kickTarget) return;
    startTransition(async () => {
      const res = await kickUser(kickTarget.id);
      if (res.ok) {
        setKickTarget(null);
        setKickError("");
      } else setKickError(res.error ?? "Something went wrong.");
    });
  }

  return (
    <div className="px-5 py-6 sm:px-8">
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat value={String(total)} label="Students" />
        <Stat value={formatDuration(avg)} label="Avg screen time today" />
        <Stat value={String(over)} label={`Over ${formatDuration(SCREEN_LIMIT_SECONDS)} today`} accent={over > 0} />
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setSortByTime((s) => !s)}
          className={`btn ${sortByTime ? "btn-primary" : "btn-ghost"}`}
          aria-pressed={sortByTime}
        >
          ⏱ Sort by screen time {sortByTime && "✓"}
        </button>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search students…"
          className="input !w-full sm:!w-72"
          aria-label="Search students"
        />
      </div>

      {detailError && <p className="mt-3 text-sm text-red-300">{detailError}</p>}

      <div className="mt-5 space-y-3">
        {shown.length === 0 && (
          <div className="card text-center text-white/60">
            {total === 0 ? "No students have signed up to your school yet. Share your school code with them!" : "No students match your search."}
          </div>
        )}
        {shown.map((s) => {
          const isOver = s.seconds > SCREEN_LIMIT_SECONDS;
          const pct = Math.min(100, (s.seconds / MAX_BAR) * 100);
          return (
            <div key={s.id} className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-2xl bg-panel px-5 py-4">
              <div className="flex min-w-[210px] flex-1 items-center gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-600 text-lg font-semibold">
                  {s.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-lg font-medium leading-tight">{s.name}</p>
                  <p className="truncate text-sm text-white/55">
                    @{s.username} • Class {s.className}
                    {s.warnCount > 0 && (
                      <span className="ml-2 rounded-full bg-amber-400/20 px-2 py-0.5 text-xs font-medium text-amber-300">
                        ⚠ warned {s.warnCount}×
                      </span>
                    )}
                  </p>
                </div>
              </div>

              <span className="rounded-xl bg-ink px-4 py-2 text-sm">Student</span>

              <div className="w-full min-w-[200px] sm:w-[280px]">
                <div className="flex items-center justify-between text-sm">
                  <span>{formatDuration(s.seconds)} today</span>
                  {isOver && <span className="font-medium text-brand">over limit</span>}
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-ink">
                  <div
                    className={`h-full rounded-full ${isOver ? "bg-brand" : "bg-teal"}`}
                    style={{ width: `${Math.max(pct, 3)}%` }}
                  />
                </div>
              </div>

              <div className="flex gap-2">
                <button type="button" className="btn btn-ghost" onClick={() => check(s.id)} disabled={pending}>
                  Check
                </button>
                <button
                  type="button"
                  className="btn btn-danger-ghost"
                  onClick={() => {
                    setKickError("");
                    setKickTarget(s);
                  }}
                >
                  Kick
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {detail && <DetailModal d={detail} onClose={() => setDetail(null)} />}

      {kickTarget && (
        <Modal title={`Kick ${kickTarget.name}?`} onClose={() => setKickTarget(null)}>
          <p className="text-sm leading-6 text-white/75">
            This removes <b>@{kickTarget.username}</b> from your school. Their account, posts and comments will be deleted.
            This cannot be undone.
          </p>
          {kickError && <p className="mt-3 text-sm text-red-300">{kickError}</p>}
          <div className="mt-5 flex justify-end gap-2">
            <button className="btn btn-ghost" onClick={() => setKickTarget(null)}>
              Cancel
            </button>
            <button className="btn btn-danger" onClick={confirmKick} disabled={pending}>
              {pending ? "Removing…" : "Yes, kick student"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function Stat({ value, label, accent }: { value: string; label: string; accent?: boolean }) {
  return (
    <div className="rounded-2xl bg-panel px-6 py-5">
      <p className={`text-3xl font-semibold ${accent ? "text-brand" : ""}`}>{value}</p>
      <p className="mt-1 text-sm text-white/60">{label}</p>
    </div>
  );
}

function DetailModal({ d, onClose }: { d: StudentDetail; onClose: () => void }) {
  const max = Math.max(MAX_BAR / 2, ...d.week.map((w) => w.seconds));
  const weekTotal = d.week.reduce((a, w) => a + w.seconds, 0);
  return (
    <Modal title={d.name} onClose={onClose} wide>
      <p className="-mt-3 mb-4 text-sm text-white/60">
        @{d.username} · {roleLabel(d.role)}
      </p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Mini label="Age" value={String(d.age)} />
        <Mini label="Class" value={d.className} />
        <Mini label="Posts" value={String(d.postCount)} />
        <Mini label="Warnings" value={String(d.warnCount)} warn={d.warnCount > 0} />
      </div>

      <h3 className="mb-2 mt-6 text-sm font-semibold text-white/80">Screen time, last 7 days</h3>
      <div className="flex h-36 items-end gap-2 rounded-2xl bg-ink p-4">
        {d.week.map((w) => {
          const h = Math.max(4, (w.seconds / max) * 100);
          const isOver = w.seconds > SCREEN_LIMIT_SECONDS;
          return (
            <div key={w.day} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
              <span className="text-[10px] text-white/60">{formatDuration(w.seconds)}</span>
              <div
                className={`w-full rounded-md ${isOver ? "bg-brand" : "bg-teal"}`}
                style={{ height: `${h * 0.7}%` }}
                title={`${w.day}: ${formatDuration(w.seconds)}`}
              />
              <span className="text-[10px] text-white/50">
                {new Date(w.day + "T12:00:00Z").toLocaleDateString(undefined, { weekday: "short" })}
              </span>
            </div>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-white/50">Total this week: {formatDuration(weekTotal)} · orange = over the daily limit</p>

      <h3 className="mb-2 mt-5 text-sm font-semibold text-white/80">Clubs</h3>
      {d.clubNames.length === 0 ? (
        <p className="text-sm text-white/50">Not in any club yet.</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {d.clubNames.map((c) => (
            <span key={c} className="rounded-full bg-white/10 px-3 py-1 text-sm">
              {c}
            </span>
          ))}
        </div>
      )}
      <p className="mt-4 text-xs text-white/40">Joined {new Date(d.joinedAt).toLocaleDateString()}</p>
    </Modal>
  );
}

function Mini({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className="rounded-xl bg-ink px-4 py-3">
      <p className={`text-lg font-semibold ${warn ? "text-amber-300" : ""}`}>{value}</p>
      <p className="text-xs text-white/50">{label}</p>
    </div>
  );
}
