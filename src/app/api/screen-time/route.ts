import { sql } from "drizzle-orm";
import { db } from "@/db";
import { screenTime } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { todayStr } from "@/lib/utils";

export const dynamic = "force-dynamic";

// The app calls this every 30 seconds while a signed-in student/teacher has
// Reconnect open and visible. It adds the elapsed seconds to today's total.
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ ok: false }, { status: 401 });
  let seconds = 30;
  try {
    const body = (await req.json()) as { seconds?: number };
    if (typeof body.seconds === "number") seconds = body.seconds;
  } catch {
    // default
  }
  seconds = Math.max(1, Math.min(60, Math.round(seconds)));
  const day = todayStr();
  await db
    .insert(screenTime)
    .values({ userId: user.id, day, seconds })
    .onConflictDoUpdate({
      target: [screenTime.userId, screenTime.day],
      set: { seconds: sql`${screenTime.seconds} + ${seconds}` },
    });
  return Response.json({ ok: true });
}
