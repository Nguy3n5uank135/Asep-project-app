"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { getAllHobbies, getRandomHobby } from "@/lib/hobbies";

export default function HobbyFinderClient({ schoolId, schoolName }: { schoolId: number; schoolName: string }) {
  const [mode, setMode] = useState<"surprise" | "browse">("surprise");
  const [hobby, setHobby] = useState<string | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [spins, setSpins] = useState(0);
  const timer = useRef<number | null>(null);
  const total = useMemo(() => getAllHobbies().length, []);

  useEffect(() => {
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, []);

  function spin() {
    if (spinning) return;
    setSpinning(true);
    const start = Date.now();
    const duration = 1400;
    const tick = () => {
      const elapsed = Date.now() - start;
      if (elapsed >= duration) {
        setHobby((prev) => getRandomHobby(prev ?? undefined));
        setSpinning(false);
        setSpins((n) => n + 1);
        return;
      }
      setHobby(getRandomHobby());
      // slow down towards the end
      const delay = 60 + (elapsed / duration) * 160;
      timer.current = window.setTimeout(tick, delay);
    };
    tick();
  }

  return (
    <div>
      <div className="page-hero px-6 py-6 sm:px-8">
        <h1 className="flex items-center gap-3 text-3xl font-semibold sm:text-4xl">
          <span>🎲</span> Hobby finder
        </h1>
        <p className="mt-1 text-sm sm:text-base">Find a new hobby, then join the club at {schoolName}.</p>
      </div>

      <div className="mx-auto max-w-4xl space-y-5 px-5 py-6 sm:px-8">
        <div className="flex gap-3 rounded-2xl bg-panel p-3">
          <button
            type="button"
            onClick={() => setMode("surprise")}
            className={`btn !px-5 !py-2.5 ${mode === "surprise" ? "btn-blue" : "btn-ghost"}`}
          >
            🎲 Surprise me
          </button>
          <button
            type="button"
            onClick={() => setMode("browse")}
            className={`btn !px-5 !py-2.5 ${mode === "browse" ? "btn-blue" : "btn-ghost"}`}
          >
            📚 Browse all
          </button>
        </div>

        {mode === "surprise" ? (
          <section className="rounded-3xl bg-panel p-6 text-center sm:p-8">
            <p className="text-sm text-white/60">Random hobby</p>
            <button
              type="button"
              onClick={spin}
              aria-live="polite"
              aria-label="Click to get a random hobby"
              className={`mt-4 flex min-h-[200px] w-full cursor-pointer items-center justify-center rounded-3xl border-2 bg-ink px-6 py-8 transition hover:border-blue-400 ${
                spinning ? "wiggle border-brand" : "border-blue-500/60"
              }`}
            >
              {hobby ? (
                <span
                  key={spinning ? "spin" : `done-${spins}`}
                  className={`text-2xl font-semibold leading-snug sm:text-4xl ${spinning ? "text-white/60" : "pop text-sun"}`}
                >
                  {hobby}
                </span>
              ) : (
                <span className="text-xl text-white/50 sm:text-3xl">Press Spin to find your hobby!</span>
              )}
            </button>

            <button type="button" onClick={spin} disabled={spinning} className="btn btn-primary mt-6 !px-8 !py-3 !text-lg">
              🎲 {spinning ? "Spinning…" : hobby ? "Spin again" : "Spin"}
            </button>

            {hobby && !spinning && (
              <div className="pop mt-6 border-t border-white/10 pt-5">
                <p className="text-sm text-white/70">Like it? See if a club at {schoolName} can help you start.</p>
                <Link href={`/school/${schoolId}?tab=clubs`} className="btn btn-teal mt-3">
                  Explore clubs at my school →
                </Link>
              </div>
            )}
            <p className="mt-5 text-xs text-white/40">
              Every spin picks at random from {total.toLocaleString()} different hobbies.
            </p>
          </section>
        ) : (
          <BrowseAll total={total} />
        )}
      </div>
    </div>
  );
}

function BrowseAll({ total }: { total: number }) {
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(60);
  const all = useMemo(() => getAllHobbies(), []);
  const matches = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? all.filter((h) => h.toLowerCase().includes(s)) : all;
  }, [all, q]);

  return (
    <section className="rounded-3xl bg-panel p-6">
      <input
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setLimit(60);
        }}
        placeholder={`Search ${total.toLocaleString()} hobbies… (try “draw”, “piano” or “space”)`}
        className="input"
        aria-label="Search hobbies"
      />
      <p className="mt-3 text-sm text-white/50">
        {matches.length.toLocaleString()} hobb{matches.length === 1 ? "y" : "ies"} found
      </p>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {matches.slice(0, limit).map((h) => (
          <li key={h} className="rounded-xl bg-ink px-4 py-3 text-sm">
            {h}
          </li>
        ))}
      </ul>
      {matches.length > limit && (
        <div className="mt-4 text-center">
          <button type="button" className="btn btn-ghost" onClick={() => setLimit((l) => l + 60)}>
            Show more
          </button>
        </div>
      )}
    </section>
  );
}
