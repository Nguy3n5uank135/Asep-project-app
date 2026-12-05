"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { feelingReactions, feelingReplies, feelings } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { done, fail, type Result } from "@/lib/result";
import { MOODS, isStaff, randomAnonName } from "@/lib/utils";

function refresh() {
  revalidatePath("/", "layout");
}

export async function shareFeeling(input: { mood: string; body: string; anonymous: boolean }): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return fail("Please sign in.");
  if (!MOODS.some((m) => m.key === input.mood)) return fail("Please choose a mood.");
  const body = input.body.trim();
  if (body.length < 3) return fail("Write a few words about how you feel.");
  if (body.length > 1000) return fail("That's a bit long, try to keep it under 1000 characters.");
  await db.insert(feelings).values({
    schoolId: user.schoolId,
    authorId: user.id,
    mood: input.mood,
    body,
    anonymous: input.anonymous,
    anonName: randomAnonName(),
  });
  refresh();
  return done();
}

export async function deleteFeeling(id: number): Promise<Result> {
  const user = await getCurrentUser();
  if (!user || !isStaff(user.role)) return fail("Only teachers can delete posts here.");
  const [f] = await db.select().from(feelings).where(eq(feelings.id, id)).limit(1);
  if (!f || f.schoolId !== user.schoolId) return fail("Post not found.");
  await db.delete(feelings).where(eq(feelings.id, id));
  refresh();
  return done();
}

export async function toggleReaction(feelingId: number): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return fail("Please sign in.");
  const [f] = await db.select().from(feelings).where(eq(feelings.id, feelingId)).limit(1);
  if (!f || f.schoolId !== user.schoolId) return fail("Post not found.");
  const [existing] = await db
    .select()
    .from(feelingReactions)
    .where(and(eq(feelingReactions.feelingId, feelingId), eq(feelingReactions.userId, user.id)))
    .limit(1);
  if (existing) {
    await db
      .delete(feelingReactions)
      .where(and(eq(feelingReactions.feelingId, feelingId), eq(feelingReactions.userId, user.id)));
  } else {
    await db.insert(feelingReactions).values({ feelingId, userId: user.id });
  }
  refresh();
  return done();
}

export async function addFeelingReply(feelingId: number, body: string): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return fail("Please sign in.");
  const text = body.trim();
  if (text.length < 2) return fail("Write your advice first.");
  if (text.length > 800) return fail("Please keep it under 800 characters.");
  const [f] = await db.select().from(feelings).where(eq(feelings.id, feelingId)).limit(1);
  if (!f || f.schoolId !== user.schoolId) return fail("Post not found.");
  // keep the same anonymous name for the same person inside one thread
  let anonName = randomAnonName();
  if (f.authorId === user.id) {
    anonName = f.anonName;
  } else {
    const [prev] = await db
      .select({ anonName: feelingReplies.anonName })
      .from(feelingReplies)
      .where(and(eq(feelingReplies.feelingId, feelingId), eq(feelingReplies.authorId, user.id)))
      .limit(1);
    if (prev) anonName = prev.anonName;
  }
  await db.insert(feelingReplies).values({ feelingId, authorId: user.id, body: text, anonName });
  refresh();
  return done();
}

export async function deleteFeelingReply(id: number): Promise<Result> {
  const user = await getCurrentUser();
  if (!user || !isStaff(user.role)) return fail("Only teachers can delete replies.");
  const [r] = await db
    .select({ id: feelingReplies.id, schoolId: feelings.schoolId })
    .from(feelingReplies)
    .innerJoin(feelings, eq(feelings.id, feelingReplies.feelingId))
    .where(eq(feelingReplies.id, id))
    .limit(1);
  if (!r || r.schoolId !== user.schoolId) return fail("Reply not found.");
  await db.delete(feelingReplies).where(eq(feelingReplies.id, id));
  refresh();
  return done();
}
