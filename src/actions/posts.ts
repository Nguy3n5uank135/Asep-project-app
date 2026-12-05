"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { clubPosts, clubs, comments, postVotes, posts, reports, users } from "@/db/schema";
import { getCurrentUser, type CurrentUser } from "@/lib/auth";
import { done, fail, type Result } from "@/lib/result";
import { CATEGORIES, REPORT_REASONS, STAFF_ONLY_CATEGORIES, isStaff } from "@/lib/utils";

function refresh() {
  revalidatePath("/", "layout");
}

function canModerate(actor: CurrentUser, authorId: number, authorRole: string): boolean {
  if (actor.id === authorId) return true;
  if (actor.role === "head") return true;
  return actor.role === "teacher" && authorRole === "student";
}

export async function createPost(input: { category: string; title: string; body: string }): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return fail("Please sign in.");
  const title = input.title.trim();
  const body = input.body.trim();
  if (!CATEGORIES.some((c) => c.key === input.category)) return fail("Please choose a post type.");
  if (STAFF_ONLY_CATEGORIES.includes(input.category) && !isStaff(user.role)) {
    return fail("Only teachers can post announcements.");
  }
  if (title.length < 3 || title.length > 140) return fail("Title must be 3–140 characters.");
  if (body.length > 4000) return fail("Post is too long.");
  await db.insert(posts).values({
    schoolId: user.schoolId,
    authorId: user.id,
    category: input.category,
    title,
    body,
    pinned: false,
  });
  refresh();
  return done();
}

async function loadPost(id: number) {
  const [row] = await db
    .select({
      id: posts.id,
      schoolId: posts.schoolId,
      authorId: posts.authorId,
      pinned: posts.pinned,
      authorRole: users.role,
    })
    .from(posts)
    .innerJoin(users, eq(users.id, posts.authorId))
    .where(eq(posts.id, id))
    .limit(1);
  return row;
}

export async function deletePost(id: number): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return fail("Please sign in.");
  const post = await loadPost(id);
  if (!post || post.schoolId !== user.schoolId) return fail("Post not found.");
  if (!canModerate(user, post.authorId, post.authorRole)) return fail("You can't delete this post.");
  await db.delete(posts).where(eq(posts.id, id));
  await db
    .update(reports)
    .set({ targetDeleted: true })
    .where(and(eq(reports.targetType, "post"), eq(reports.targetId, id)));
  refresh();
  return done();
}

export async function togglePinPost(id: number): Promise<Result> {
  const user = await getCurrentUser();
  if (!user || !isStaff(user.role)) return fail("Only teachers can pin posts.");
  const post = await loadPost(id);
  if (!post || post.schoolId !== user.schoolId) return fail("Post not found.");
  await db.update(posts).set({ pinned: !post.pinned }).where(eq(posts.id, id));
  refresh();
  return done();
}

export async function votePost(id: number, value: 1 | -1): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return fail("Please sign in.");
  if (value !== 1 && value !== -1) return fail("Invalid vote.");
  const post = await loadPost(id);
  if (!post || post.schoolId !== user.schoolId) return fail("Only members of this school can vote.");
  const [existing] = await db
    .select()
    .from(postVotes)
    .where(and(eq(postVotes.postId, id), eq(postVotes.userId, user.id)))
    .limit(1);
  if (existing && existing.value === value) {
    await db.delete(postVotes).where(and(eq(postVotes.postId, id), eq(postVotes.userId, user.id)));
  } else if (existing) {
    await db
      .update(postVotes)
      .set({ value })
      .where(and(eq(postVotes.postId, id), eq(postVotes.userId, user.id)));
  } else {
    await db.insert(postVotes).values({ postId: id, userId: user.id, value });
  }
  refresh();
  return done();
}

export async function addComment(postId: number, body: string): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return fail("Please sign in.");
  const text = body.trim();
  if (!text) return fail("Write something first.");
  if (text.length > 1500) return fail("Comment is too long.");
  const post = await loadPost(postId);
  if (!post || post.schoolId !== user.schoolId) return fail("Only members of this school can comment.");
  await db.insert(comments).values({ postId, authorId: user.id, body: text });
  refresh();
  return done();
}

export async function deleteComment(id: number): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return fail("Please sign in.");
  const [row] = await db
    .select({
      id: comments.id,
      authorId: comments.authorId,
      schoolId: posts.schoolId,
      authorRole: users.role,
    })
    .from(comments)
    .innerJoin(posts, eq(posts.id, comments.postId))
    .innerJoin(users, eq(users.id, comments.authorId))
    .where(eq(comments.id, id))
    .limit(1);
  if (!row || row.schoolId !== user.schoolId) return fail("Comment not found.");
  if (!canModerate(user, row.authorId, row.authorRole)) return fail("You can't delete this comment.");
  await db.delete(comments).where(eq(comments.id, id));
  refresh();
  return done();
}

export async function reportItem(input: {
  type: "post" | "club_post";
  id: number;
  reason: string;
  note: string;
}): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return fail("Please sign in.");
  if (!REPORT_REASONS.includes(input.reason)) return fail("Please choose a reason.");
  const note = input.note.trim().slice(0, 400);

  let authorId: number;
  let authorName: string;
  let authorRole: string;
  let authorSchoolId: number;
  let snapshot: string;
  let contextLabel: string;

  if (input.type === "post") {
    const [row] = await db
      .select({
        schoolId: posts.schoolId,
        authorId: posts.authorId,
        title: posts.title,
        body: posts.body,
        username: users.username,
        role: users.role,
      })
      .from(posts)
      .innerJoin(users, eq(users.id, posts.authorId))
      .where(eq(posts.id, input.id))
      .limit(1);
    if (!row) return fail("Post not found.");
    if (row.schoolId !== user.schoolId) return fail("You can only report posts from your own school.");
    authorId = row.authorId;
    authorName = row.username;
    authorRole = row.role;
    authorSchoolId = row.schoolId;
    snapshot = row.body.trim() ? `${row.title}: ${row.body}` : row.title;
    contextLabel = user.schoolName;
  } else {
    const [row] = await db
      .select({
        authorId: clubPosts.authorId,
        body: clubPosts.body,
        username: users.username,
        role: users.role,
        authorSchoolId: users.schoolId,
        clubName: clubs.name,
        clubSchoolId: clubs.schoolId,
        otherSchoolId: clubs.otherSchoolId,
      })
      .from(clubPosts)
      .innerJoin(users, eq(users.id, clubPosts.authorId))
      .innerJoin(clubs, eq(clubs.id, clubPosts.clubId))
      .where(eq(clubPosts.id, input.id))
      .limit(1);
    if (!row) return fail("Post not found.");
    if (user.schoolId !== row.clubSchoolId && user.schoolId !== row.otherSchoolId) {
      return fail("You can't report this post.");
    }
    authorId = row.authorId;
    authorName = row.username;
    authorRole = row.role;
    authorSchoolId = row.authorSchoolId;
    snapshot = row.body;
    contextLabel = row.clubName;
  }

  if (authorId === user.id) return fail("You can't report your own post.");
  const [dupe] = await db
    .select({ id: reports.id })
    .from(reports)
    .where(
      and(
        eq(reports.targetType, input.type),
        eq(reports.targetId, input.id),
        eq(reports.reporterId, user.id),
        eq(reports.status, "open"),
      ),
    )
    .limit(1);
  if (dupe) return fail("You already reported this post. A teacher will look at it.");

  await db.insert(reports).values({
    schoolId: authorSchoolId,
    targetType: input.type,
    targetId: input.id,
    authorId,
    authorName,
    authorRole,
    snapshot,
    contextLabel,
    reason: input.reason,
    note,
    reporterId: user.id,
    reporterName: user.username,
  });
  refresh();
  return done();
}
