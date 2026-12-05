import Link from "next/link";
import { notFound } from "next/navigation";
import { count, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { clubMembers, clubs, comments, postVotes, posts, schools, users } from "@/db/schema";
import ClubsGrid from "@/components/ClubsGrid";
import PostsClient, { type PostItem } from "@/components/PostsClient";
import { requireUser } from "@/lib/auth";
import { isStaff, slugForSchool } from "@/lib/utils";

export const metadata = { title: "School · Reconnect" };

export default async function SchoolPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const { tab: tabParam } = await searchParams;
  const schoolId = Number(id);
  if (!Number.isInteger(schoolId) || schoolId <= 0) notFound();

  const [school] = await db.select().from(schools).where(eq(schools.id, schoolId)).limit(1);
  if (!school) notFound();

  const tab = tabParam === "clubs" ? "clubs" : "posts";
  const isMember = user.schoolId === school.id;

  const [{ n: members }] = await db.select({ n: count() }).from(users).where(eq(users.schoolId, school.id));
  const [{ n: totalPosts }] = await db.select({ n: count() }).from(posts).where(eq(posts.schoolId, school.id));

  let postItems: PostItem[] = [];
  let clubCards: { id: number; emoji: string; name: string; description: string; members: number }[] = [];

  if (tab === "posts") {
    const rows = await db
      .select({
        id: posts.id,
        category: posts.category,
        title: posts.title,
        body: posts.body,
        pinned: posts.pinned,
        createdAt: posts.createdAt,
        authorId: posts.authorId,
        authorName: users.username,
        authorRole: users.role,
      })
      .from(posts)
      .innerJoin(users, eq(users.id, posts.authorId))
      .where(eq(posts.schoolId, school.id))
      .orderBy(desc(posts.pinned), desc(posts.createdAt));

    const ids = rows.map((r) => r.id);
    const votes = ids.length ? await db.select().from(postVotes).where(inArray(postVotes.postId, ids)) : [];
    const commentRows = ids.length
      ? await db
          .select({
            id: comments.id,
            postId: comments.postId,
            body: comments.body,
            createdAt: comments.createdAt,
            authorId: comments.authorId,
            authorName: users.username,
            authorRole: users.role,
          })
          .from(comments)
          .innerJoin(users, eq(users.id, comments.authorId))
          .where(inArray(comments.postId, ids))
          .orderBy(comments.createdAt)
      : [];

    const canMod = (authorId: number, authorRole: string) =>
      isMember &&
      (authorId === user.id ||
        user.role === "head" ||
        (user.role === "teacher" && authorRole === "student"));

    postItems = rows.map((r) => {
      const v = votes.filter((x) => x.postId === r.id);
      return {
        id: r.id,
        category: r.category,
        title: r.title,
        body: r.body,
        pinned: r.pinned,
        createdAt: r.createdAt.toISOString(),
        authorName: r.authorName,
        authorRole: r.authorRole,
        score: v.reduce((a, x) => a + x.value, 0),
        myVote: v.find((x) => x.userId === user.id)?.value ?? 0,
        canDelete: canMod(r.authorId, r.authorRole),
        isMine: r.authorId === user.id,
        comments: commentRows
          .filter((c) => c.postId === r.id)
          .map((c) => ({
            id: c.id,
            body: c.body,
            authorName: c.authorName,
            authorRole: c.authorRole,
            createdAt: c.createdAt.toISOString(),
            canDelete: canMod(c.authorId, c.authorRole),
          })),
      };
    });
  } else {
    const rows = await db
      .select()
      .from(clubs)
      .where(eq(clubs.schoolId, school.id))
      .orderBy(clubs.id);
    const school_clubs = rows.filter((c) => c.kind === "school");
    const ids = school_clubs.map((c) => c.id);
    const counts = ids.length
      ? await db
          .select({ clubId: clubMembers.clubId, n: count() })
          .from(clubMembers)
          .where(inArray(clubMembers.clubId, ids))
          .groupBy(clubMembers.clubId)
      : [];
    const map = new Map(counts.map((c) => [c.clubId, c.n]));
    clubCards = school_clubs.map((c) => ({
      id: c.id,
      emoji: c.emoji,
      name: c.name,
      description: c.description,
      members: map.get(c.id) ?? 0,
    }));
  }

  const tabClass = (active: boolean) =>
    `inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[15px] font-medium transition ${
      active ? "bg-brand text-white" : "bg-panel text-white/90 hover:bg-card"
    }`;

  return (
    <div>
      <div className="flex gap-3 bg-ink px-4 py-3 sm:px-6">
        <Link href={`/school/${school.id}`} className={tabClass(tab === "posts")}>
          📰 Posts
        </Link>
        <Link href={`/school/${school.id}?tab=clubs`} className={tabClass(tab === "clubs")}>
          🎭 Clubs
        </Link>
      </div>

      <div
        className="h-[110px] sm:h-[150px]"
        style={{ background: `linear-gradient(90deg, ${school.color}, ${school.color}aa)` }}
      />
      <div className="border-b border-white/5 bg-panel px-4 pb-5 sm:px-8">
        <div className="mx-auto flex max-w-6xl items-end justify-between gap-4">
          <div className="-mt-10 flex items-end gap-5">
            <div
              className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full border-4 border-white/80 text-4xl font-bold sm:h-28 sm:w-28"
              style={{ background: school.color }}
            >
              {school.name.charAt(0)}
            </div>
            <div className="pb-1">
              <h1 className="text-3xl font-semibold sm:text-4xl">{school.name}</h1>
              <p className="text-white/55">{slugForSchool(school.name)}</p>
            </div>
          </div>
          <span className="mb-2 shrink-0 rounded-full border border-blue-400/50 px-5 py-2 text-sm font-medium">
            {isMember ? "Your school ✓" : "Visiting"}
          </span>
        </div>
      </div>

      {tab === "posts" ? (
        <PostsClient
          schoolId={school.id}
          schoolName={school.name}
          schoolHandle={slugForSchool(school.name)}
          description={`The official Reconnect space for ${school.name}. Share news, ask questions, find clubs and connect beyond the screen.`}
          members={members}
          totalPosts={totalPosts}
          isMember={isMember}
          isStaff={isStaff(user.role)}
          myName={user.name}
          posts={postItems}
        />
      ) : (
        <ClubsGrid schoolName={school.name} clubs={clubCards} canCreate={isMember && isStaff(user.role)} />
      )}
    </div>
  );
}
