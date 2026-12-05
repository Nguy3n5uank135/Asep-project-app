"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  clubEvents,
  clubMatches,
  clubMembers,
  clubPosts,
  clubSignups,
  clubTodos,
  clubs,
  reports,
  users,
} from "@/db/schema";
import { getCurrentUser, type CurrentUser } from "@/lib/auth";
import { done, fail, type Result } from "@/lib/result";
import { isStaff } from "@/lib/utils";

type Club = typeof clubs.$inferSelect;

function refresh() {
  revalidatePath("/", "layout");
}

async function getClub(id: number): Promise<Club | undefined> {
  const [c] = await db.select().from(clubs).where(eq(clubs.id, id)).limit(1);
  return c;
}

function belongs(user: CurrentUser, club: Club) {
  return user.schoolId === club.schoolId || user.schoolId === club.otherSchoolId;
}

function canManage(user: CurrentUser, club: Club) {
  return (isStaff(user.role) && belongs(user, club)) || club.leaderId === user.id;
}

function parseDate(v: string): Date | null {
  // Event times are "wall-clock" times shown the same way to everyone (UTC).
  const d = new Date(/(Z|[+-]\d\d:?\d\d)$/.test(v) ? v : `${v}Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function createClub(input: { name: string; description: string; emoji: string }): Promise<Result> {
  const user = await getCurrentUser();
  if (!user || !isStaff(user.role)) return fail("Only teachers can create clubs.");
  const name = input.name.trim();
  if (name.length < 3 || name.length > 60) return fail("Club name must be 3–60 characters.");
  await db.insert(clubs).values({
    schoolId: user.schoolId,
    kind: "school",
    category: "general",
    emoji: input.emoji.trim().slice(0, 4) || "🎭",
    name,
    description: input.description.trim().slice(0, 300),
    leaderId: null,
  });
  refresh();
  return done();
}

export async function signUpForClub(input: {
  clubId: number;
  fullName: string;
  age: number;
  className: string;
  contact: string;
  message: string;
}): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return fail("Please sign in.");
  const club = await getClub(input.clubId);
  if (!club) return fail("Club not found.");
  if (!belongs(user, club)) return fail("Only students of the schools in this community can sign up.");
  const fullName = input.fullName.trim();
  const className = input.className.trim();
  const age = Math.round(Number(input.age));
  if (fullName.length < 2) return fail("Please write your full name.");
  if (!className) return fail("Please write your class.");
  if (!Number.isFinite(age) || age < 5 || age > 100) return fail("Please write a valid age.");

  const [member] = await db
    .select({ id: clubMembers.id })
    .from(clubMembers)
    .where(and(eq(clubMembers.clubId, club.id), eq(clubMembers.userId, user.id)))
    .limit(1);
  if (member) return fail("You are already a member of this club.");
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
  if (pending) return fail("You already sent a sign-up. A teacher will answer soon.");

  await db.insert(clubSignups).values({
    clubId: club.id,
    userId: user.id,
    fullName,
    age,
    className,
    contact: input.contact.trim().slice(0, 120),
    message: input.message.trim().slice(0, 500),
  });
  refresh();
  return done();
}

export async function decideSignup(id: number, approve: boolean): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return fail("Please sign in.");
  const [signup] = await db.select().from(clubSignups).where(eq(clubSignups.id, id)).limit(1);
  if (!signup) return fail("Sign-up not found.");
  const club = await getClub(signup.clubId);
  if (!club || !canManage(user, club)) return fail("You can't manage this club.");
  if (signup.status !== "pending") return fail("Already answered.");
  if (approve) {
    await db
      .insert(clubMembers)
      .values({ clubId: club.id, userId: signup.userId, role: "member" })
      .onConflictDoNothing();
  }
  await db
    .update(clubSignups)
    .set({ status: approve ? "approved" : "declined" })
    .where(eq(clubSignups.id, id));
  refresh();
  return done();
}

export async function removeMember(clubId: number, userId: number): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return fail("Please sign in.");
  const club = await getClub(clubId);
  if (!club || !canManage(user, club)) return fail("You can't manage this club.");
  if (club.leaderId === userId) return fail("You can't remove the club leader.");
  await db.delete(clubMembers).where(and(eq(clubMembers.clubId, clubId), eq(clubMembers.userId, userId)));
  refresh();
  return done();
}

export async function addClubPost(input: { clubId: number; body: string; pinned: boolean }): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return fail("Please sign in.");
  const club = await getClub(input.clubId);
  if (!club) return fail("Club not found.");
  const body = input.body.trim();
  if (!body) return fail("Write something first.");
  if (body.length > 2000) return fail("Post is too long.");
  let allowed = belongs(user, club) && isStaff(user.role);
  if (!allowed) {
    const [m] = await db
      .select({ id: clubMembers.id })
      .from(clubMembers)
      .where(and(eq(clubMembers.clubId, club.id), eq(clubMembers.userId, user.id)))
      .limit(1);
    allowed = !!m;
  }
  if (!allowed) return fail("Only club members and teachers can post here. Sign up to join!");
  await db.insert(clubPosts).values({
    clubId: club.id,
    authorId: user.id,
    body,
    pinned: input.pinned && canManage(user, club),
  });
  refresh();
  return done();
}

export async function togglePinClubPost(id: number): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return fail("Please sign in.");
  const [post] = await db.select().from(clubPosts).where(eq(clubPosts.id, id)).limit(1);
  if (!post) return fail("Post not found.");
  const club = await getClub(post.clubId);
  if (!club || !canManage(user, club)) return fail("You can't manage this club.");
  await db.update(clubPosts).set({ pinned: !post.pinned }).where(eq(clubPosts.id, id));
  refresh();
  return done();
}

export async function deleteClubPost(id: number): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return fail("Please sign in.");
  const [row] = await db
    .select({ id: clubPosts.id, clubId: clubPosts.clubId, authorId: clubPosts.authorId, role: users.role })
    .from(clubPosts)
    .innerJoin(users, eq(users.id, clubPosts.authorId))
    .where(eq(clubPosts.id, id))
    .limit(1);
  if (!row) return fail("Post not found.");
  const club = await getClub(row.clubId);
  if (!club) return fail("Club not found.");
  const ok =
    row.authorId === user.id ||
    (canManage(user, club) && (user.role === "head" || row.role === "student"));
  if (!ok) return fail("You can't delete this post.");
  await db.delete(clubPosts).where(eq(clubPosts.id, id));
  await db
    .update(reports)
    .set({ targetDeleted: true })
    .where(and(eq(reports.targetType, "club_post"), eq(reports.targetId, id)));
  refresh();
  return done();
}

export async function addEvent(input: {
  clubId: number;
  title: string;
  description: string;
  location: string;
  date: string;
}): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return fail("Please sign in.");
  const club = await getClub(input.clubId);
  if (!club || !canManage(user, club)) return fail("You can't manage this club.");
  const title = input.title.trim();
  const date = parseDate(input.date);
  if (title.length < 3) return fail("Give the event a title.");
  if (!date) return fail("Please choose a date and time.");
  await db.insert(clubEvents).values({
    clubId: club.id,
    title: title.slice(0, 100),
    description: input.description.trim().slice(0, 400),
    location: input.location.trim().slice(0, 100),
    eventDate: date,
  });
  refresh();
  return done();
}

export async function deleteEvent(id: number): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return fail("Please sign in.");
  const [ev] = await db.select().from(clubEvents).where(eq(clubEvents.id, id)).limit(1);
  if (!ev) return fail("Event not found.");
  const club = await getClub(ev.clubId);
  if (!club || !canManage(user, club)) return fail("You can't manage this club.");
  await db.delete(clubEvents).where(eq(clubEvents.id, id));
  refresh();
  return done();
}

export async function addTodo(clubId: number, text: string): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return fail("Please sign in.");
  const club = await getClub(clubId);
  if (!club || !canManage(user, club)) return fail("You can't manage this club.");
  const t = text.trim();
  if (t.length < 2) return fail("Write the task first.");
  await db.insert(clubTodos).values({ clubId, text: t.slice(0, 200) });
  refresh();
  return done();
}

export async function toggleTodo(id: number): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return fail("Please sign in.");
  const [todo] = await db.select().from(clubTodos).where(eq(clubTodos.id, id)).limit(1);
  if (!todo) return fail("Task not found.");
  const club = await getClub(todo.clubId);
  if (!club || !canManage(user, club)) return fail("You can't manage this club.");
  await db.update(clubTodos).set({ done: !todo.done }).where(eq(clubTodos.id, id));
  refresh();
  return done();
}

export async function deleteTodo(id: number): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return fail("Please sign in.");
  const [todo] = await db.select().from(clubTodos).where(eq(clubTodos.id, id)).limit(1);
  if (!todo) return fail("Task not found.");
  const club = await getClub(todo.clubId);
  if (!club || !canManage(user, club)) return fail("You can't manage this club.");
  await db.delete(clubTodos).where(eq(clubTodos.id, id));
  refresh();
  return done();
}

export async function addMatch(input: {
  clubId: number;
  opponent: string;
  location: string;
  date: string;
  result: string;
}): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return fail("Please sign in.");
  const club = await getClub(input.clubId);
  if (!club || !canManage(user, club)) return fail("You can't manage this club.");
  const opponent = input.opponent.trim();
  const date = parseDate(input.date);
  if (opponent.length < 2) return fail("Who are you playing against?");
  if (!date) return fail("Please choose a date and time.");
  await db.insert(clubMatches).values({
    clubId: club.id,
    opponent: opponent.slice(0, 80),
    location: input.location.trim().slice(0, 100),
    matchDate: date,
    result: input.result.trim().slice(0, 100),
  });
  refresh();
  return done();
}

export async function setMatchResult(id: number, result: string): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return fail("Please sign in.");
  const [m] = await db.select().from(clubMatches).where(eq(clubMatches.id, id)).limit(1);
  if (!m) return fail("Match not found.");
  const club = await getClub(m.clubId);
  if (!club || !canManage(user, club)) return fail("You can't manage this club.");
  await db.update(clubMatches).set({ result: result.trim().slice(0, 100) }).where(eq(clubMatches.id, id));
  refresh();
  return done();
}

export async function deleteMatch(id: number): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return fail("Please sign in.");
  const [m] = await db.select().from(clubMatches).where(eq(clubMatches.id, id)).limit(1);
  if (!m) return fail("Match not found.");
  const club = await getClub(m.clubId);
  if (!club || !canManage(user, club)) return fail("You can't manage this club.");
  await db.delete(clubMatches).where(eq(clubMatches.id, id));
  refresh();
  return done();
}
