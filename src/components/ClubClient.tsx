"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import {
  addClubPost,
  addEvent,
  addMatch,
  addTodo,
  decideSignup,
  deleteClubPost,
  deleteEvent,
  deleteMatch,
  deleteTodo,
  removeMember,
  setMatchResult,
  signUpForClub,
  toggleTodo,
  togglePinClubPost,
} from "@/actions/clubs";
import Modal from "@/components/Modal";
import ReportModal from "@/components/ReportModal";
import { fmtDate, timeAgo } from "@/lib/utils";

export type ClubData = {
  id: number;
  emoji: string;
  name: string;
  description: string;
  kind: string;
  schoolName: string;
  otherSchoolName: string | null;
  leaderName: string | null;
  backHref: string;
  memberCount: number;
};
export type ClubFlags = {
  belongs: boolean;
  canManage: boolean;
  canPost: boolean;
  isMember: boolean;
  signupPending: boolean;
  isStaff: boolean;
};
export type ClubPostItem = {
  id: number;
  body: string;
  pinned: boolean;
  createdAt: string;
  authorName: string;
  isLeader: boolean;
  isMine: boolean;
  canDelete: boolean;
};
export type EventItem = { id: number; title: string; description: string; location: string; date: string };
export type TodoItem = { id: number; text: string; done: boolean };
export type MatchItem = { id: number; opponent: string; location: string; date: string; result: string };
export type MemberItem = { userId: number; username: string; className: string; isLeader: boolean };
export type SignupItem = {
  id: number;
  fullName: string;
  username: string;
  age: number;
  className: string;
  contact: string;
  message: string;
  createdAt: string;
};

type Props = {
  club: ClubData;
  flags: ClubFlags;
  me: { username: string; name: string; age: number; className: string };
  posts: ClubPostItem[];
  events: EventItem[];
  todos: TodoItem[];
  matches: MatchItem[];
  members: MemberItem[];
  signups: SignupItem[];
};

type Tab = "posts" | "events" | "todo" | "matches" | "members";

function useRun() {
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  function run(fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) {
    setError("");
    startTransition(async () => {
      const res = await fn();
      if (res.ok) after?.();
      else setError(res.error ?? "Something went wrong.");
    });
  }
  return { error, pending, run, setError };
}

export default function ClubClient(props: Props) {
  const { club, flags, me, posts, events, todos, matches, members, signups } = props;
  const [tab, setTab] = useState<Tab>("posts");
  const [signingUp, setSigningUp] = useState(false);

  const tabs: { key: Tab; label: string; icon: string }[] = [
    { key: "posts", label: "Posts", icon: "📰" },
    ...(flags.belongs
      ? ([
          { key: "events", label: `Events (${events.length})`, icon: "📅" },
          { key: "todo", label: `To-do (${todos.length})`, icon: "✅" },
          { key: "matches", label: "Matches", icon: "⚔️" },
          { key: "members", label: `Members (${members.length}${flags.canManage && signups.length ? ` +${signups.length}` : ""})`, icon: "👥" },
        ] as { key: Tab; label: string; icon: string }[])
      : []),
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-5 sm:px-6">
      <Link href={club.backHref} className="text-white/70 transition hover:text-white">
        ← Back
      </Link>

      <header className="mt-4 rounded-3xl bg-blue-600 p-6 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="flex items-center gap-3 text-3xl font-semibold sm:text-4xl">
              <span>{club.emoji}</span> {club.name}
            </h1>
            <p className="mt-2 text-lg font-light">{club.description}</p>
          </div>
          <div className="shrink-0">
            {flags.isMember ? (
              <span className="inline-block rounded-full bg-white/20 px-5 py-2.5 font-medium">✓ You&apos;re a member</span>
            ) : flags.signupPending ? (
              <span className="inline-block rounded-full bg-white/20 px-5 py-2.5 font-medium">⏳ Sign-up sent</span>
            ) : flags.belongs ? (
              <button type="button" onClick={() => setSigningUp(true)} className="btn btn-primary !px-8 !py-3 !text-base shadow-lg shadow-black/20">
                Sign up
              </button>
            ) : (
              <span className="inline-block rounded-full bg-white/20 px-5 py-2.5 text-sm font-medium">Visiting</span>
            )}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3 text-[15px]">
          {club.kind === "inter" ? (
            <span className="rounded-full bg-blue-900/60 px-4 py-2">
              🏁 {club.schoolName} vs {club.otherSchoolName}
            </span>
          ) : (
            <span className="rounded-full bg-blue-900/60 px-4 py-2">{flags.belongs ? "Your school's club" : club.schoolName}</span>
          )}
          {club.leaderName && <span className="rounded-full bg-blue-900/60 px-4 py-2">⭐ Led by @{club.leaderName}</span>}
          <span className="text-lg">👥 {club.memberCount} member{club.memberCount === 1 ? "" : "s"}</span>
        </div>

        {flags.canManage && flags.isStaff && (
          <p className="mt-4 rounded-xl bg-blue-900/60 px-4 py-3">
            🛡️ You manage this club as a teacher: you can post events, tasks and announcements.
          </p>
        )}
        {flags.canManage && !flags.isStaff && (
          <p className="mt-4 rounded-xl bg-blue-900/60 px-4 py-3">⭐ You lead this club: you can post events, tasks and announcements.</p>
        )}
        {!flags.belongs && (
          <p className="mt-4 rounded-xl bg-blue-900/60 px-4 py-3 text-sm">
            You&apos;re visiting this club, so you can only see its pinned announcements.
          </p>
        )}
      </header>

      <div className="mt-5 flex flex-wrap gap-3">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`btn !px-5 !py-2.5 !text-[15px] ${tab === t.key ? "btn-primary" : "btn-ghost !bg-panel"}`}
          >
            <span>{t.icon}</span> {t.label}
          </button>
        ))}
      </div>

      <div className="mt-5">
        {tab === "posts" && <PostsTab club={club} flags={flags} me={me} posts={posts} />}
        {tab === "events" && <EventsTab clubId={club.id} canManage={flags.canManage} events={events} />}
        {tab === "todo" && <TodoTab clubId={club.id} canManage={flags.canManage} todos={todos} />}
        {tab === "matches" && <MatchesTab clubId={club.id} canManage={flags.canManage} matches={matches} />}
        {tab === "members" && <MembersTab clubId={club.id} canManage={flags.canManage} members={members} signups={signups} />}
      </div>

      {signingUp && <SignUpModal clubId={club.id} clubName={club.name} me={me} onClose={() => setSigningUp(false)} />}
    </div>
  );
}

/* ---------------- sign up form ---------------- */
function SignUpModal({
  clubId,
  clubName,
  me,
  onClose,
}: {
  clubId: number;
  clubName: string;
  me: Props["me"];
  onClose: () => void;
}) {
  const [fullName, setFullName] = useState(me.name);
  const [age, setAge] = useState(String(me.age));
  const [className, setClassName] = useState(me.className);
  const [contact, setContact] = useState("");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  const { error, pending, run } = useRun();

  return (
    <Modal title={`Sign up: ${clubName}`} onClose={onClose}>
      {sent ? (
        <div className="text-center">
          <p className="text-4xl">🎉</p>
          <p className="mt-3 text-lg font-medium">Your sign-up was sent!</p>
          <p className="mt-1 text-sm text-white/65">A teacher or the club leader will answer soon. You will become a member once it&apos;s accepted.</p>
          <button type="button" onClick={onClose} className="btn btn-primary mt-5">
            Done
          </button>
        </div>
      ) : (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            run(
              () => signUpForClub({ clubId, fullName, age: Number(age), className, contact, message }),
              () => setSent(true),
            );
          }}
        >
          <p className="text-sm text-white/65">Write down your info so the club can get to know you.</p>
          <div>
            <label htmlFor="su-name" className="label">
              Full name
            </label>
            <input id="su-name" value={fullName} onChange={(e) => setFullName(e.target.value)} className="input" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="su-age" className="label">
                Age
              </label>
              <input id="su-age" type="number" min={5} max={100} value={age} onChange={(e) => setAge(e.target.value)} className="input" />
            </div>
            <div>
              <label htmlFor="su-class" className="label">
                Class
              </label>
              <input id="su-class" value={className} onChange={(e) => setClassName(e.target.value)} className="input" />
            </div>
          </div>
          <div>
            <label htmlFor="su-contact" className="label">
              Contact (optional)
            </label>
            <input id="su-contact" value={contact} onChange={(e) => setContact(e.target.value)} placeholder="Email or phone a teacher can use" className="input" />
          </div>
          <div>
            <label htmlFor="su-msg" className="label">
              Why do you want to join? (optional)
            </label>
            <textarea id="su-msg" value={message} onChange={(e) => setMessage(e.target.value)} rows={3} maxLength={500} className="input resize-y" />
          </div>
          {error && <p className="text-sm text-red-300">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="btn btn-ghost">
              Cancel
            </button>
            <button type="submit" disabled={pending} className="btn btn-primary !px-6">
              {pending ? "Sending…" : "Send sign-up"}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}

/* ---------------- posts ---------------- */
function PostsTab({
  club,
  flags,
  me,
  posts,
}: {
  club: ClubData;
  flags: ClubFlags;
  me: Props["me"];
  posts: ClubPostItem[];
}) {
  const [body, setBody] = useState("");
  const [pinned, setPinned] = useState(false);
  const [reporting, setReporting] = useState<number | null>(null);
  const { error, pending, run } = useRun();

  return (
    <div className="space-y-3">
      {flags.canPost ? (
        <div className="rounded-2xl bg-panel p-4">
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={3}
            maxLength={2000}
            placeholder={`Write something for the club, as @${me.username}…`}
            className="input resize-y"
          />
          <div className="mt-3 flex flex-wrap items-center gap-4">
            <button
              type="button"
              disabled={pending || !body.trim()}
              onClick={() =>
                run(
                  () => addClubPost({ clubId: club.id, body, pinned }),
                  () => {
                    setBody("");
                    setPinned(false);
                  },
                )
              }
              className="btn btn-primary !px-6"
            >
              Post
            </button>
            {flags.canManage && (
              <label className="flex cursor-pointer items-center gap-2 text-sm text-white/80">
                <input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} className="h-4 w-4 accent-orange-500" />
                📌 Pin as announcement (visitors can see it)
              </label>
            )}
          </div>
          {error && <p className="mt-2 text-sm text-red-300">{error}</p>}
        </div>
      ) : (
        flags.belongs && (
          <div className="rounded-2xl border border-white/10 bg-panel px-5 py-4 text-sm text-white/70">
            Sign up and wait for a teacher to accept you, then you can post in this club.
          </div>
        )
      )}

      {posts.length === 0 && <div className="card text-center text-white/60">No posts yet.</div>}
      {posts.map((p) => (
        <article key={p.id} className="rounded-2xl bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-[15px]">
              <span className="text-white/75">@{p.authorName}</span>
              {p.isLeader && <span className="rounded-full bg-brand px-3 py-0.5 text-xs font-medium">Club leader</span>}
              {p.pinned && <span className="rounded-full bg-teal px-3 py-0.5 text-xs font-medium">📌 Announcement</span>}
              <span className="text-xs text-white/40">{timeAgo(p.createdAt)}</span>
            </div>
            <div className="flex items-center gap-4 text-sm text-white/55">
              {flags.canManage && (
                <button type="button" disabled={pending} onClick={() => run(() => togglePinClubPost(p.id))} className="cursor-pointer hover:text-white">
                  {p.pinned ? "Unpin" : "Pin"}
                </button>
              )}
              {flags.belongs && !p.isMine && (
                <button type="button" onClick={() => setReporting(p.id)} className="cursor-pointer hover:text-white">
                  <span className="text-pink-400">🚩</span> Report
                </button>
              )}
              {p.canDelete && (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => {
                    if (window.confirm("Delete this post?")) run(() => deleteClubPost(p.id));
                  }}
                  className="cursor-pointer hover:text-red-300"
                >
                  Delete
                </button>
              )}
            </div>
          </div>
          <p className="mt-2 whitespace-pre-wrap break-words text-lg">{p.body}</p>
        </article>
      ))}
      {reporting !== null && <ReportModal type="club_post" id={reporting} onClose={() => setReporting(null)} />}
    </div>
  );
}

/* ---------------- events ---------------- */
function EventsTab({ clubId, canManage, events }: { clubId: number; canManage: boolean; events: EventItem[] }) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const { error, pending, run } = useRun();

  return (
    <div className="space-y-3">
      {canManage && (
        <form
          className="space-y-3 rounded-2xl bg-panel p-4"
          onSubmit={(e) => {
            e.preventDefault();
            run(
              () => addEvent({ clubId, title, description, location, date }),
              () => {
                setTitle("");
                setDate("");
                setLocation("");
                setDescription("");
              },
            );
          }}
        >
          <h3 className="font-semibold">Add an event</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Event title" className="input" aria-label="Event title" />
            <input type="datetime-local" value={date} onChange={(e) => setDate(e.target.value)} className="input" aria-label="Event date" />
            <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Where? (e.g. Room 12)" className="input" aria-label="Location" />
            <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Short description" className="input" aria-label="Description" />
          </div>
          {error && <p className="text-sm text-red-300">{error}</p>}
          <button type="submit" disabled={pending} className="btn btn-primary">
            Add event
          </button>
        </form>
      )}
      {events.length === 0 && <div className="card text-center text-white/60">No events yet.</div>}
      {events.map((ev) => (
        <div key={ev.id} className="flex items-start justify-between gap-3 rounded-2xl bg-card p-4">
          <div>
            <p className="text-sm font-medium text-brand">📅 {fmtDate(ev.date)}</p>
            <h3 className="mt-0.5 text-lg font-semibold">{ev.title}</h3>
            {ev.location && <p className="text-sm text-white/60">📍 {ev.location}</p>}
            {ev.description && <p className="mt-1 text-white/75">{ev.description}</p>}
          </div>
          {canManage && (
            <button type="button" disabled={pending} onClick={() => run(() => deleteEvent(ev.id))} className="cursor-pointer text-sm text-white/50 hover:text-red-300">
              Delete
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

/* ---------------- to-do ---------------- */
function TodoTab({ clubId, canManage, todos }: { clubId: number; canManage: boolean; todos: TodoItem[] }) {
  const [text, setText] = useState("");
  const { error, pending, run } = useRun();
  return (
    <div className="space-y-3">
      {canManage && (
        <form
          className="flex gap-2 rounded-2xl bg-panel p-4"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => addTodo(clubId, text), () => setText(""));
          }}
        >
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Add a task for the club…" className="input" aria-label="New task" />
          <button type="submit" disabled={pending || !text.trim()} className="btn btn-primary">
            Add
          </button>
        </form>
      )}
      {error && <p className="text-sm text-red-300">{error}</p>}
      {todos.length === 0 && <div className="card text-center text-white/60">Nothing to do right now.</div>}
      {todos.map((t) => (
        <div key={t.id} className="flex items-center gap-3 rounded-2xl bg-card px-4 py-3">
          <input
            type="checkbox"
            checked={t.done}
            disabled={!canManage || pending}
            onChange={() => run(() => toggleTodo(t.id))}
            className="h-5 w-5 accent-teal-500"
            aria-label={`Mark "${t.text}" ${t.done ? "not done" : "done"}`}
          />
          <span className={`flex-1 ${t.done ? "text-white/40 line-through" : ""}`}>{t.text}</span>
          {canManage && (
            <button type="button" disabled={pending} onClick={() => run(() => deleteTodo(t.id))} className="cursor-pointer text-sm text-white/50 hover:text-red-300">
              Delete
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

/* ---------------- matches ---------------- */
function MatchesTab({ clubId, canManage, matches }: { clubId: number; canManage: boolean; matches: MatchItem[] }) {
  const [opponent, setOpponent] = useState("");
  const [date, setDate] = useState("");
  const [location, setLocation] = useState("");
  const [result, setResult] = useState("");
  const { error, pending, run } = useRun();

  return (
    <div className="space-y-3">
      {canManage && (
        <form
          className="space-y-3 rounded-2xl bg-panel p-4"
          onSubmit={(e) => {
            e.preventDefault();
            run(
              () => addMatch({ clubId, opponent, location, date, result }),
              () => {
                setOpponent("");
                setDate("");
                setLocation("");
                setResult("");
              },
            );
          }}
        >
          <h3 className="font-semibold">Add a match</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <input value={opponent} onChange={(e) => setOpponent(e.target.value)} placeholder="Opponent (e.g. Maple Grove School)" className="input" aria-label="Opponent" />
            <input type="datetime-local" value={date} onChange={(e) => setDate(e.target.value)} className="input" aria-label="Match date" />
            <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Where?" className="input" aria-label="Location" />
            <input value={result} onChange={(e) => setResult(e.target.value)} placeholder="Result (if already played)" className="input" aria-label="Result" />
          </div>
          {error && <p className="text-sm text-red-300">{error}</p>}
          <button type="submit" disabled={pending} className="btn btn-primary">
            Add match
          </button>
        </form>
      )}
      {matches.length === 0 && <div className="card text-center text-white/60">No matches yet.</div>}
      {matches.map((m) => (
        <MatchRow key={m.id} m={m} canManage={canManage} />
      ))}
    </div>
  );
}

function MatchRow({ m, canManage }: { m: MatchItem; canManage: boolean }) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(m.result);
  const { error, pending, run } = useRun();
  return (
    <div className="rounded-2xl bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-brand">⚔️ {fmtDate(m.date)}</p>
          <h3 className="mt-0.5 text-lg font-semibold">vs {m.opponent}</h3>
          {m.location && <p className="text-sm text-white/60">📍 {m.location}</p>}
          <p className="mt-1 text-white/80">
            {m.result ? <>🏆 {m.result}</> : <span className="text-white/50">Result not added yet</span>}
          </p>
        </div>
        {canManage && (
          <div className="flex gap-3 text-sm text-white/50">
            <button type="button" onClick={() => setEditing((e) => !e)} className="cursor-pointer hover:text-white">
              {m.result ? "Edit result" : "Add result"}
            </button>
            <button type="button" disabled={pending} onClick={() => run(() => deleteMatch(m.id))} className="cursor-pointer hover:text-red-300">
              Delete
            </button>
          </div>
        )}
      </div>
      {editing && (
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => setMatchResult(m.id, val), () => setEditing(false));
          }}
        >
          <input value={val} onChange={(e) => setVal(e.target.value)} placeholder="e.g. Riverside won 3 – 1" className="input" aria-label="Result" />
          <button type="submit" disabled={pending} className="btn btn-primary">
            Save
          </button>
        </form>
      )}
      {error && <p className="mt-2 text-sm text-red-300">{error}</p>}
    </div>
  );
}

/* ---------------- members ---------------- */
function MembersTab({
  clubId,
  canManage,
  members,
  signups,
}: {
  clubId: number;
  canManage: boolean;
  members: MemberItem[];
  signups: SignupItem[];
}) {
  const { error, pending, run } = useRun();
  return (
    <div className="space-y-5">
      {error && <p className="text-sm text-red-300">{error}</p>}
      {canManage && (
        <section>
          <h3 className="mb-2 text-lg font-semibold">Sign-up requests ({signups.length})</h3>
          {signups.length === 0 && <div className="card text-center text-white/60">No new sign-ups.</div>}
          <div className="space-y-3">
            {signups.map((s) => (
              <div key={s.id} className="rounded-2xl bg-card p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-lg font-semibold">
                      {s.fullName} <span className="text-sm font-normal text-white/50">@{s.username}</span>
                    </p>
                    <p className="text-sm text-white/70">
                      Age {s.age} · Class {s.className}
                      {s.contact ? ` · ${s.contact}` : ""}
                    </p>
                    {s.message && <p className="mt-2 text-white/80">“{s.message}”</p>}
                    <p className="mt-1 text-xs text-white/40">{timeAgo(s.createdAt)}</p>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" disabled={pending} onClick={() => run(() => decideSignup(s.id, true))} className="btn btn-teal">
                      ✓ Accept
                    </button>
                    <button type="button" disabled={pending} onClick={() => run(() => decideSignup(s.id, false))} className="btn btn-ghost">
                      Decline
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section>
        <h3 className="mb-2 text-lg font-semibold">Members ({members.length})</h3>
        {members.length === 0 && <div className="card text-center text-white/60">No members yet. Be the first to sign up!</div>}
        <div className="grid gap-3 sm:grid-cols-2">
          {members.map((m) => (
            <div key={m.userId} className="flex items-center gap-3 rounded-2xl bg-card px-4 py-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-600 font-semibold">
                {m.username.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">@{m.username}</p>
                <p className="text-xs text-white/50">Class {m.className}</p>
              </div>
              {m.isLeader && <span className="rounded-full bg-brand px-3 py-0.5 text-xs font-medium">Leader</span>}
              {canManage && !m.isLeader && (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => {
                    if (window.confirm(`Remove @${m.username} from this club?`)) run(() => removeMember(clubId, m.userId));
                  }}
                  className="cursor-pointer text-xs text-white/40 hover:text-red-300"
                >
                  Remove
                </button>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
