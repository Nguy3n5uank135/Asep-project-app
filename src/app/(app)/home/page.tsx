import Link from "next/link";
import { count } from "drizzle-orm";
import { db } from "@/db";
import { posts, schools, users } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { isStaff } from "@/lib/utils";

export const metadata = { title: "Home · Reconnect" };

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ created?: string }>;
}) {
  const user = await requireUser();
  const { created } = await searchParams;

  const all = await db.select().from(schools).orderBy(schools.id);
  const memberRows = await db.select({ id: users.schoolId, n: count() }).from(users).groupBy(users.schoolId);
  const postRows = await db.select({ id: posts.schoolId, n: count() }).from(posts).groupBy(posts.schoolId);
  const members = new Map(memberRows.map((r) => [r.id, r.n]));
  const postCounts = new Map(postRows.map((r) => [r.id, r.n]));

  const mine = all.find((s) => s.id === user.schoolId);
  const others = all.filter((s) => s.id !== user.schoolId);

  return (
    <div className="mx-auto max-w-5xl px-5 py-6 sm:px-8">
      {created === "1" && user.role === "head" && (
        <div className="pop mb-5 rounded-2xl border border-brand/40 bg-brand/10 p-5">
          <p className="text-lg font-semibold">🎉 Your school is ready!</p>
          <p className="mt-1 text-sm text-white/80">
            Share this school code with your teachers and students so they can sign up:
          </p>
          <p className="mt-3 inline-block rounded-xl bg-ink px-5 py-2 text-2xl font-bold tracking-widest text-brand">
            {user.schoolCode}
          </p>
          <p className="mt-2 text-xs text-white/50">You can always find it again in the Teacher panel.</p>
        </div>
      )}

      <div className="mb-6">
        <h1 className="text-2xl font-semibold sm:text-3xl">Hi {user.name.split(" ")[0]} 👋</h1>
        <p className="mt-1 text-sm font-light text-white/60">
          {isStaff(user.role)
            ? "Pick a school to open its community, or use the menu to manage your students."
            : "Pick a school to open its community. Your own school is at the top."}
        </p>
      </div>

      {user.role === "student" && user.warnCount > 0 && (
        <div className="mb-5 rounded-2xl border border-amber-400/30 bg-amber-400/10 px-5 py-3 text-sm text-amber-100">
          ⚠️ You have received {user.warnCount} warning{user.warnCount === 1 ? "" : "s"} from your teachers. Please keep
          Reconnect kind and respectful.
        </div>
      )}

      <div className="space-y-5">
        {mine && <SchoolCard school={mine} label="Your school: " members={members.get(mine.id) ?? 0} postCount={postCounts.get(mine.id) ?? 0} mine />}
        {others.map((s) => (
          <SchoolCard key={s.id} school={s} members={members.get(s.id) ?? 0} postCount={postCounts.get(s.id) ?? 0} />
        ))}
      </div>
    </div>
  );
}

function SchoolCard({
  school,
  label = "",
  members,
  postCount,
  mine = false,
}: {
  school: { id: number; name: string; color: string };
  label?: string;
  members: number;
  postCount: number;
  mine?: boolean;
}) {
  return (
    <Link
      href={`/school/${school.id}`}
      className="group relative flex min-h-[132px] items-center justify-between overflow-hidden rounded-3xl px-8 py-6 shadow-lg shadow-black/20 transition duration-200 hover:-translate-y-0.5 hover:shadow-xl sm:min-h-[150px]"
      style={{ background: `linear-gradient(120deg, ${school.color} 0%, ${school.color}e6 55%, ${school.color}b3 100%)` }}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full bg-white/10 transition group-hover:scale-110"
      />
      <div className="relative">
        <h2 className="text-2xl font-normal sm:text-[28px]">
          {label}
          {school.name}
        </h2>
        <p className="mt-2 text-sm font-light text-white/85">
          👥 {members} member{members === 1 ? "" : "s"} · 📝 {postCount} post{postCount === 1 ? "" : "s"}
          {mine ? " · ⭐ You are here" : ""}
        </p>
      </div>
      <span className="relative hidden text-3xl text-white/80 transition group-hover:translate-x-1 sm:block">→</span>
    </Link>
  );
}
