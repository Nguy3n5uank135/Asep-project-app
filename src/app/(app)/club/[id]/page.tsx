import { notFound } from "next/navigation";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  clubEvents,
  clubMatches,
  clubMembers,
  clubPosts,
  clubSignups,
  clubTodos,
  clubs,
  schools,
  users,
} from "@/db/schema";
import ClubClient from "@/components/ClubClient";
import { requireUser } from "@/lib/auth";
import { isStaff } from "@/lib/utils";

export const metadata = { title: "Club · Reconnect" };

export default async function ClubPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const clubId = Number(id);
  if (!Number.isInteger(clubId) || clubId <= 0) notFound();

  const [club] = await db.select().from(clubs).where(eq(clubs.id, clubId)).limit(1);
  if (!club) notFound();

  const schoolIds = [club.schoolId, ...(club.otherSchoolId ? [club.otherSchoolId] : [])];
  const schoolRows = await db.select().from(schools).where(inArray(schools.id, schoolIds));
  const schoolName = schoolRows.find((s) => s.id === club.schoolId)?.name ?? "";
  const otherSchoolName = club.otherSchoolId
    ? (schoolRows.find((s) => s.id === club.otherSchoolId)?.name ?? null)
    : null;

  let leaderName: string | null = null;
  if (club.leaderId) {
    const [l] = await db.select({ u: users.username }).from(users).where(eq(users.id, club.leaderId)).limit(1);
    leaderName = l?.u ?? null;
  }

  const belongs = schoolIds.includes(user.schoolId);
  const staffHere = isStaff(user.role) && belongs;
  const canManage = staffHere || club.leaderId === user.id;

  const memberRows = await db
    .select({
      userId: users.id,
      username: users.username,
      className: users.className,
      role: clubMembers.role,
    })
    .from(clubMembers)
    .innerJoin(users, eq(users.id, clubMembers.userId))
    .where(eq(clubMembers.clubId, club.id))
    .orderBy(clubMembers.id);
  const isMember = memberRows.some((m) => m.userId === user.id);

  const [pending] = await db
    .select({ id: clubSignups.id })
    .from(clubSignups)
    .where(
      and(
        eq(clubSignups.clubId, club.id),
        eq(clubSignups.userId, user.id),
        eq(clubSignups.status, "pending"),
      ),
    )
    .limit(1);

  const postRows = await db
    .select({
      id: clubPosts.id,
      body: clubPosts.body,
      pinned: clubPosts.pinned,
      createdAt: clubPosts.createdAt,
      authorId: clubPosts.authorId,
      authorName: users.username,
      authorRole: users.role,
    })
    .from(clubPosts)
    .innerJoin(users, eq(users.id, clubPosts.authorId))
    .where(eq(clubPosts.clubId, club.id))
    .orderBy(desc(clubPosts.pinned), desc(clubPosts.createdAt));
  // visitors can only see pinned announcements
  const visiblePosts = belongs ? postRows : postRows.filter((p) => p.pinned);

  const [events, todos, matches] = belongs
    ? await Promise.all([
        db.select().from(clubEvents).where(eq(clubEvents.clubId, club.id)).orderBy(clubEvents.eventDate),
        db.select().from(clubTodos).where(eq(clubTodos.clubId, club.id)).orderBy(clubTodos.id),
        db.select().from(clubMatches).where(eq(clubMatches.clubId, club.id)).orderBy(desc(clubMatches.matchDate)),
      ])
    : [[], [], []];

  const signupRows = canManage
    ? await db
        .select({
          id: clubSignups.id,
          fullName: clubSignups.fullName,
          username: users.username,
          age: clubSignups.age,
          className: clubSignups.className,
          contact: clubSignups.contact,
          message: clubSignups.message,
          createdAt: clubSignups.createdAt,
        })
        .from(clubSignups)
        .innerJoin(users, eq(users.id, clubSignups.userId))
        .where(and(eq(clubSignups.clubId, club.id), eq(clubSignups.status, "pending")))
        .orderBy(clubSignups.createdAt)
    : [];

  return (
    <ClubClient
      club={{
        id: club.id,
        emoji: club.emoji,
        name: club.name,
        description: club.description,
        kind: club.kind,
        schoolName,
        otherSchoolName,
        leaderName,
        backHref: club.kind === "inter" ? "/home" : `/school/${club.schoolId}?tab=clubs`,
        memberCount: memberRows.length,
      }}
      flags={{
        belongs,
        canManage,
        canPost: belongs && (isStaff(user.role) || isMember),
        isMember,
        signupPending: !!pending,
        isStaff: staffHere,
      }}
      me={{ username: user.username, name: user.name, age: user.age, className: user.className }}
      posts={visiblePosts.map((p) => ({
        id: p.id,
        body: p.body,
        pinned: p.pinned,
        createdAt: p.createdAt.toISOString(),
        authorName: p.authorName,
        isLeader: p.authorId === club.leaderId,
        isMine: p.authorId === user.id,
        canDelete:
          p.authorId === user.id ||
          (canManage && (user.role === "head" || p.authorRole === "student")),
      }))}
      events={events.map((e) => ({
        id: e.id,
        title: e.title,
        description: e.description,
        location: e.location,
        date: e.eventDate.toISOString(),
      }))}
      todos={todos.map((t) => ({ id: t.id, text: t.text, done: t.done }))}
      matches={matches.map((m) => ({
        id: m.id,
        opponent: m.opponent,
        location: m.location,
        date: m.matchDate.toISOString(),
        result: m.result,
      }))}
      members={belongs ? memberRows.map((m) => ({
        userId: m.userId,
        username: m.username,
        className: m.className,
        isLeader: m.role === "leader",
      })) : []}
      signups={signupRows.map((s) => ({ ...s, createdAt: s.createdAt.toISOString() }))}
    />
  );
}
