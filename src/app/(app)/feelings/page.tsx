import { desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { feelingReactions, feelingReplies, feelings, users } from "@/db/schema";
import FeelingsClient, { type FeelingItem } from "@/components/FeelingsClient";
import { requireUser } from "@/lib/auth";
import { isStaff } from "@/lib/utils";

export const metadata = { title: "Feelings corner · Reconnect" };

export default async function FeelingsPage() {
  const user = await requireUser();

  const rows = await db
    .select({
      id: feelings.id,
      mood: feelings.mood,
      body: feelings.body,
      anonymous: feelings.anonymous,
      anonName: feelings.anonName,
      createdAt: feelings.createdAt,
      username: users.username,
    })
    .from(feelings)
    .innerJoin(users, eq(users.id, feelings.authorId))
    .where(eq(feelings.schoolId, user.schoolId))
    .orderBy(desc(feelings.createdAt));

  const ids = rows.map((r) => r.id);
  const reactions = ids.length
    ? await db.select().from(feelingReactions).where(inArray(feelingReactions.feelingId, ids))
    : [];
  const replies = ids.length
    ? await db
        .select({
          id: feelingReplies.id,
          feelingId: feelingReplies.feelingId,
          body: feelingReplies.body,
          anonName: feelingReplies.anonName,
          createdAt: feelingReplies.createdAt,
        })
        .from(feelingReplies)
        .where(inArray(feelingReplies.feelingId, ids))
        .orderBy(feelingReplies.createdAt)
    : [];

  // Anonymous posts never leak the author's username to the browser.
  const items: FeelingItem[] = rows.map((r) => ({
    id: r.id,
    mood: r.mood,
    body: r.body,
    authorLabel: r.anonymous ? r.anonName : `@${r.username}`,
    createdAt: r.createdAt.toISOString(),
    reactions: reactions.filter((x) => x.feelingId === r.id).length,
    reacted: reactions.some((x) => x.feelingId === r.id && x.userId === user.id),
    replies: replies
      .filter((x) => x.feelingId === r.id)
      .map((x) => ({ id: x.id, body: x.body, anonName: x.anonName, createdAt: x.createdAt.toISOString() })),
  }));

  return (
    <FeelingsClient
      schoolName={user.schoolName}
      counselorName={user.counselorName}
      counselorEmail={user.counselorEmail}
      isStaff={isStaff(user.role)}
      feelings={items}
    />
  );
}
