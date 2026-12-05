"use server";

import { revalidatePath } from "next/cache";
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { db } from "@/db";
import { clubMembers, clubs, posts, screenTime, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { done, fail, type Result } from "@/lib/result";
import { isStaff, todayStr } from "@/lib/utils";

export async function kickUser(userId: number): Promise<Result> {
  const actor = await getCurrentUser();
  if (!actor || !isStaff(actor.role)) return fail("Only teachers can remove students.");
  if (userId === actor.id) return fail("You can't remove yourself.");
  const [target] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!target || target.schoolId !== actor.schoolId) return fail("Student not found.");
  if (target.role === "head") return fail("The head of school can't be removed.");
  if (target.role === "teacher" && actor.role !== "head") return fail("Only the head can remove teachers.");
  await db.delete(users).where(eq(users.id, userId));
  revalidatePath("/", "layout");
  return done();
}

export type StudentDetail = {
  id: number;
  name: string;
  username: string;
  role: string;
  age: number;
  className: string;
  warnCount: number;
  joinedAt: string;
  postCount: number;
  clubNames: string[];
  week: { day: string; seconds: number }[];
};

export async function getStudentDetail(
  userId: number,
): Promise<{ ok: true; data: StudentDetail } | { ok: false; error: string }> {
  const actor = await getCurrentUser();
  if (!actor || !isStaff(actor.role)) return { ok: false, error: "Not allowed." };
  const [target] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!target || target.schoolId !== actor.schoolId) return { ok: false, error: "Student not found." };

  const since = new Date();
  since.setUTCDate(since.getUTCDate() - 6);
  const rows = await db
    .select({ day: screenTime.day, seconds: screenTime.seconds })
    .from(screenTime)
    .where(and(eq(screenTime.userId, userId), gte(screenTime.day, todayStr(since))));
  const map = new Map(rows.map((r) => [r.day, r.seconds]));
  const week: { day: string; seconds: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() - i);
    const key = todayStr(d);
    week.push({ day: key, seconds: map.get(key) ?? 0 });
  }
  const clubRows = await db
    .select({ name: clubs.name })
    .from(clubMembers)
    .innerJoin(clubs, eq(clubs.id, clubMembers.clubId))
    .where(eq(clubMembers.userId, userId))
    .orderBy(desc(clubMembers.createdAt));
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(posts)
    .where(eq(posts.authorId, userId));

  return {
    ok: true,
    data: {
      id: target.id,
      name: target.name,
      username: target.username,
      role: target.role,
      age: target.age,
      className: target.className,
      warnCount: target.warnCount,
      joinedAt: target.createdAt.toISOString(),
      postCount: n,
      clubNames: clubRows.map((c) => c.name),
      week,
    },
  };
}
