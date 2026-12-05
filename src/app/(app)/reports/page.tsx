import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { reports, users } from "@/db/schema";
import ReportsClient from "@/components/ReportsClient";
import { requireStaff } from "@/lib/auth";

export const metadata = { title: "Reports · Reconnect" };

export default async function ReportsPage() {
  const user = await requireStaff();

  const rows = await db
    .select({
      id: reports.id,
      status: reports.status,
      resolution: reports.resolution,
      resolvedByName: reports.resolvedByName,
      reason: reports.reason,
      note: reports.note,
      snapshot: reports.snapshot,
      contextLabel: reports.contextLabel,
      authorName: reports.authorName,
      authorId: reports.authorId,
      authorWarnCount: users.warnCount,
      authorRole: reports.authorRole,
      reporterName: reports.reporterName,
      targetDeleted: reports.targetDeleted,
      createdAt: reports.createdAt,
    })
    .from(reports)
    .leftJoin(users, eq(users.id, reports.authorId))
    .where(
      and(
        eq(reports.schoolId, user.schoolId),
        user.role === "head" ? undefined : eq(reports.authorRole, "student"),
      ),
    )
    .orderBy(desc(reports.createdAt));

  return (
    <ReportsClient
      isHead={user.role === "head"}
      reports={rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }))}
    />
  );
}
