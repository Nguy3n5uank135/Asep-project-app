"use client";

import { useMemo, useState, useTransition } from "react";
import {
  addComment,
  createPost,
  deleteComment,
  deletePost,
  togglePinPost,
  votePost,
} from "@/actions/posts";
import Modal from "@/components/Modal";
import ReportModal from "@/components/ReportModal";
import { CATEGORIES, STAFF_ONLY_CATEGORIES, timeAgo } from "@/lib/utils";

export type PostItem = {
  id: number;
  category: string;
  title: string;
  body: string;
  pinned: boolean;
  createdAt: string;
  authorName: string;
  authorRole: string;
  score: number;
  myVote: number;
  canDelete: boolean;
  isMine: boolean;
  comments: {
    id: number;
    body: string;
    authorName: string;
    authorRole: string;
    createdAt: string;
    canDelete: boolean;
  }[];
};

type Props = {
  schoolId: number;
  schoolName: string;
  schoolHandle: string;
  description: string;
  members: number;
  totalPosts: number;
  isMember: boolean;
  isStaff: boolean;
  myName: string;
  posts: PostItem[];
};

export default function PostsClient({
  schoolId,
  schoolName,
  description,
  members,
  totalPosts,
  isMember,
  isStaff,
  myName,
  posts,
}: Props) {
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [composer, setComposer] = useState(false);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter(
      (p) =>
        (filter === "all" || p.category === filter) &&
        (!q || p.title.toLowerCase().includes(q) || p.body.toLowerCase().includes(q) || p.authorName.toLowerCase().includes(q)),
    );
  }, [posts, filter, query]);

  const quick: [string, string, string][] = [
    ["announcement", "📢", "Announcements"],
    ["club_announcement", "🎭", "Clubs"],
    ["qna", "❓", "Questions & Answers"],
  ];

  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 py-6 lg:grid-cols-[minmax(0,1fr)_340px] sm:px-6">
      {/* feed */}
      <div className="min-w-0 space-y-4">
        {isMember ? (
          <div className="flex items-center gap-4 rounded-2xl bg-panel p-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-600 text-lg font-semibold">
              {myName.charAt(0).toUpperCase()}
            </div>
            <button
              type="button"
              onClick={() => setComposer(true)}
              className="flex-1 cursor-pointer rounded-full bg-ink px-5 py-3 text-left text-white/50 transition hover:bg-black/30"
            >
              Create post
            </button>
          </div>
        ) : (
          <div className="rounded-2xl border border-white/10 bg-panel px-5 py-4 text-sm text-white/70">
            👀 You are visiting {schoolName}. Only people from this school can post, vote and comment.
          </div>
        )}

        <div className="rounded-2xl bg-panel p-4">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            {quick.map(([key, icon, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(filter === key ? "all" : key)}
                className={`cursor-pointer rounded-full px-4 py-2 text-[15px] transition hover:bg-white/10 ${
                  filter === key ? "bg-white/10 text-brand" : "text-blue-300"
                }`}
              >
                {icon} {label}
              </button>
            ))}
          </div>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search posts…"
            aria-label="Search posts"
            className="mt-3 w-full rounded-full bg-ink px-5 py-2.5 text-sm outline-none placeholder:text-white/40 focus:ring-2 focus:ring-brand/40 sm:w-72"
          />
        </div>

        {shown.length === 0 && (
          <div className="card text-center text-white/60">
            {posts.length === 0 ? "No posts yet. Start the conversation!" : "No posts match your filter."}
          </div>
        )}
        {shown.map((p) => (
          <PostCard key={p.id} p={p} schoolId={schoolId} canInteract={isMember} isStaff={isStaff} />
        ))}
      </div>

      {/* sidebar */}
      <aside className="space-y-5 lg:sticky lg:top-4 lg:self-start">
        <div className="overflow-hidden rounded-2xl bg-panel">
          <div className="bg-blue-600 px-5 py-3.5 text-xl font-semibold">About community</div>
          <div className="p-5">
            <p className="leading-7 text-white/75">{description}</p>
            <div className="mt-5 flex gap-8">
              <div>
                <p className="text-2xl font-semibold">{members.toLocaleString()}</p>
                <p className="text-sm text-white/55">Members</p>
              </div>
              <div>
                <p className="text-2xl font-semibold">{totalPosts.toLocaleString()}</p>
                <p className="text-sm text-white/55">Posts</p>
              </div>
            </div>
            {isMember && (
              <button type="button" onClick={() => setComposer(true)} className="btn btn-blue mt-5 w-full !py-3 !text-base">
                Create post
              </button>
            )}
          </div>
        </div>

        <div className="card">
          <h3 className="text-xl font-semibold">Filter by topic</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={`chip ${filter === "all" ? "chip-active" : ""}`} onClick={() => setFilter("all")}>
              All
            </button>
            {CATEGORIES.map((c) => (
              <button
                key={c.key}
                type="button"
                className={`chip ${filter === c.key ? "chip-active" : ""}`}
                onClick={() => setFilter(c.key)}
              >
                {c.short}
              </button>
            ))}
          </div>
        </div>

        <div className="card">
          <h3 className="text-xl font-semibold">Community rules</h3>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-white/75 marker:text-blue-400">
            <li>Be kind and respectful</li>
            <li>No bullying or hate</li>
            <li>Keep it school-appropriate</li>
            <li>Protect your privacy</li>
          </ol>
        </div>
      </aside>

      {composer && <Composer isStaff={isStaff} onClose={() => setComposer(false)} />}
    </div>
  );
}

function Composer({ isStaff, onClose }: { isStaff: boolean; onClose: () => void }) {
  const options = CATEGORIES.filter((c) => isStaff || !STAFF_ONLY_CATEGORIES.includes(c.key));
  const [category, setCategory] = useState(options[0].key === "announcement" ? "announcement" : options[0].key);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function submit() {
    setError("");
    startTransition(async () => {
      const res = await createPost({ category, title, body });
      if (res.ok) onClose();
      else setError(res.error ?? "Something went wrong.");
    });
  }

  return (
    <Modal title="Create post" onClose={onClose} wide>
      <div className="space-y-4">
        <div>
          <label className="label">Post type</label>
          <div className="flex flex-wrap gap-2">
            {options.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => setCategory(c.key)}
                className={`chip ${category === c.key ? "chip-active" : ""}`}
              >
                {c.emoji} {c.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label htmlFor="ptitle" className="label">
            Title
          </label>
          <input id="ptitle" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={140} className="input" placeholder="Give your post a title" />
        </div>
        <div>
          <label htmlFor="pbody" className="label">
            Text (optional)
          </label>
          <textarea id="pbody" value={body} onChange={(e) => setBody(e.target.value)} rows={5} maxLength={4000} className="input resize-y" placeholder="What do you want to share?" />
        </div>
        {error && <p className="text-sm text-red-300">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn btn-ghost">
            Cancel
          </button>
          <button type="button" onClick={submit} disabled={pending || title.trim().length < 3} className="btn btn-blue !px-6">
            {pending ? "Posting…" : "Post"}
          </button>
        </div>
      </div>
    </Modal>
  );
}

function PostCard({
  p,
  schoolId,
  canInteract,
  isStaff,
}: {
  p: PostItem;
  schoolId: number;
  canInteract: boolean;
  isStaff: boolean;
}) {
  const cat = CATEGORIES.find((c) => c.key === p.category) ?? CATEGORIES[0];
  const [showComments, setShowComments] = useState(false);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [pending, startTransition] = useTransition();

  function run(fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) {
    setError("");
    startTransition(async () => {
      const res = await fn();
      if (res.ok) after?.();
      else setError(res.error ?? "Something went wrong.");
    });
  }

  async function share() {
    const url = `${window.location.origin}/school/${schoolId}#post-${p.id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt("Copy this link:", url);
    }
  }

  const action = "flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-[15px] text-white/70 transition hover:bg-white/10 hover:text-white disabled:opacity-50";

  return (
    <article
      id={`post-${p.id}`}
      className={`scroll-mt-4 rounded-2xl p-5 bg-panel ${p.pinned ? "border border-blue-500/50" : ""}`}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        {p.pinned && <span title="Pinned">📌</span>}
        <span className={`rounded-full px-3 py-0.5 text-sm font-medium ${cat.badge}`}>{cat.short}</span>
        <span className="text-white/65">
          Posted by <span className="text-white">{p.authorName}</span>
          {p.authorRole !== "student" && (
            <span className="ml-1.5 rounded-full bg-brand/20 px-2 py-0.5 text-xs text-brand">
              {p.authorRole === "head" ? "Head" : "Teacher"}
            </span>
          )}
        </span>
        <span className="text-white/45">• {timeAgo(p.createdAt)}</span>
      </div>

      <h3 className="mt-3 break-words text-2xl font-semibold leading-snug">{p.title}</h3>
      {p.body && <p className="mt-2 whitespace-pre-wrap break-words leading-7 text-white/70">{p.body}</p>}

      <div className="mt-4 flex flex-wrap items-center gap-1">
        <div className="mr-2 flex items-center rounded-full bg-ink">
          <button
            type="button"
            disabled={!canInteract || pending}
            onClick={() => run(() => votePost(p.id, 1))}
            aria-label="Upvote"
            className={`cursor-pointer rounded-l-full px-3 py-1.5 transition hover:bg-white/10 disabled:cursor-default ${p.myVote === 1 ? "text-brand" : "text-white/70"}`}
          >
            ▲
          </button>
          <span className="min-w-6 text-center text-sm font-semibold">{p.score}</span>
          <button
            type="button"
            disabled={!canInteract || pending}
            onClick={() => run(() => votePost(p.id, -1))}
            aria-label="Downvote"
            className={`cursor-pointer rounded-r-full px-3 py-1.5 transition hover:bg-white/10 disabled:cursor-default ${p.myVote === -1 ? "text-blue-400" : "text-white/70"}`}
          >
            ▼
          </button>
        </div>

        <button type="button" className={action} onClick={() => setShowComments((s) => !s)} aria-expanded={showComments}>
          💬 {p.comments.length} comment{p.comments.length === 1 ? "" : "s"}
        </button>
        <button type="button" className={action} onClick={share}>
          {copied ? "✓ Link copied" : "↗ Share"}
        </button>
        {canInteract && !p.isMine && (
          <button type="button" className={action} onClick={() => setReporting(true)}>
            <span className="text-pink-400">🚩</span> Report
          </button>
        )}
        {isStaff && canInteract && (
          <button type="button" className={action} disabled={pending} onClick={() => run(() => togglePinPost(p.id))}>
            📌 {p.pinned ? "Unpin" : "Pin"}
          </button>
        )}
        {p.canDelete && (
          <button
            type="button"
            className={`${action} hover:!text-red-300`}
            disabled={pending}
            onClick={() => {
              if (window.confirm("Delete this post?")) run(() => deletePost(p.id));
            }}
          >
            🗑 Delete
          </button>
        )}
      </div>
      {error && <p className="mt-2 text-sm text-red-300">{error}</p>}

      {showComments && (
        <div className="mt-4 space-y-3 border-t border-white/10 pt-4">
          {p.comments.length === 0 && <p className="text-sm text-white/50">No comments yet.</p>}
          {p.comments.map((c) => (
            <div key={c.id} className="rounded-xl bg-ink px-4 py-3">
              <div className="flex items-center justify-between gap-2 text-sm text-white/55">
                <span>
                  <span className="text-white/90">{c.authorName}</span>
                  {c.authorRole !== "student" && (
                    <span className="ml-1.5 rounded-full bg-brand/20 px-2 py-0.5 text-xs text-brand">
                      {c.authorRole === "head" ? "Head" : "Teacher"}
                    </span>
                  )}{" "}
                  • {timeAgo(c.createdAt)}
                </span>
                {c.canDelete && (
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => run(() => deleteComment(c.id))}
                    className="cursor-pointer text-xs font-medium text-red-400 hover:text-red-300"
                  >
                    🗑 Delete
                  </button>
                )}
              </div>
              <p className="mt-1 whitespace-pre-wrap break-words">{c.body}</p>
            </div>
          ))}
          {canInteract && (
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                run(() => addComment(p.id, comment), () => setComment(""));
              }}
            >
              <input
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Write a comment…"
                maxLength={1500}
                className="input"
              />
              <button type="submit" disabled={pending || !comment.trim()} className="btn btn-blue">
                Comment
              </button>
            </form>
          )}
        </div>
      )}

      {reporting && <ReportModal type="post" id={p.id} onClose={() => setReporting(false)} />}
    </article>
  );
}
