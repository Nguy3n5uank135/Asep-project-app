"use server";

import { revalidatePath } from "next/cache";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { clubPosts, posts, reports, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { done, fail, type Result } from "@/lib/result";
import { isStaff } from "@/lib/utils";

export async function resolveReport(
  id: number,
  action: "delete_warn" | "resolved" | "dismissed",
): Promise<Result> {
  const user = await getCurrentUser();
  if (!user || !isStaff(user.role)) return fail("Only teachers can handle reports.");
  const [report] = await db.select().from(reports).where(eq(reports.id, id)).limit(1);
  if (!report || report.schoolId !== user.schoolId) return fail("Report not found.");
  if (report.status !== "open") return fail("This report is already closed.");
  if (report.authorRole !== "student" && user.role !== "head") {
    return fail("Reports about teachers are handled by the head teacher.");
  }

  const now = new Date();

  if (action === "delete_warn") {
    // 1. delete the post (if it still exists)
    if (report.targetType === "post") {
      await db.delete(posts).where(eq(posts.id, report.targetId));
    } else {
      await db.delete(clubPosts).where(eq(clubPosts.id, report.targetId));
    }
    await db
      .update(reports)
      .set({ targetDeleted: true })
      .where(and(eq(reports.targetType, report.targetType), eq(reports.targetId, report.targetId)));
    // 2. warn the author
    if (report.authorId) {
      await db
        .update(users)
        .set({ warnCount: sql`${users.warnCount} + 1` })
        .where(eq(users.id, report.authorId));
    }
    // 3. close this report and any other open reports about the same post
    await db
      .update(reports)
      .set({ status: "resolved", resolution: "deleted_warned", resolvedByName: user.username, resolvedAt: now })
      .where(
        and(
          eq(reports.targetType, report.targetType),
          eq(reports.targetId, report.targetId),
          eq(reports.status, "open"),
        ),
      );
  } else if (action === "resolved") {
    await db
      .update(reports)
      .set({ status: "resolved", resolution: "resolved", resolvedByName: user.username, resolvedAt: now })
      .where(eq(reports.id, id));
  } else {
    await db
      .update(reports)
      .set({ status: "dismissed", resolution: "dismissed", resolvedByName: user.username, resolvedAt: now })
      .where(eq(reports.id, id));
  }
  revalidatePath("/", "layout");
  return done();
}
