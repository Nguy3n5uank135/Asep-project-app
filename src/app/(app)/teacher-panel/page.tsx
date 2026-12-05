import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { screenTime, users } from "@/db/schema";
import TeacherPanelClient from "@/components/TeacherPanelClient";
import { requireStaff } from "@/lib/auth";
import { roleLabel, todayStr } from "@/lib/utils";

export const metadata = { title: "Teacher panel · Reconnect" };

export default async function TeacherPanelPage() {
  const user = await requireStaff();

  const students = await db
    .select({
      id: users.id,
      name: users.name,
      username: users.username,
      className: users.className,
      warnCount: users.warnCount,
    })
    .from(users)
    .where(and(eq(users.schoolId, user.schoolId), eq(users.role, "student")))
    .orderBy(users.name);

  const today = await db
    .select({ userId: screenTime.userId, seconds: screenTime.seconds })
    .from(screenTime)
    .where(eq(screenTime.day, todayStr()));
  const map = new Map(today.map((t) => [t.userId, t.seconds]));

  return (
    <div>
      <div className="page-hero px-6 py-6 sm:px-8">
        <h1 className="flex items-center gap-3 text-3xl font-semibold sm:text-4xl">
          <span>🛡️</span> Teacher panel
        </h1>
        <p className="mt-1 text-sm sm:text-base">
          {user.schoolName} • signed in as @{user.username} ({roleLabel(user.role)}) • School code:{" "}
          <b className="tracking-wide">{user.schoolCode}</b>
        </p>
      </div>
      <TeacherPanelClient
        students={students.map((s) => ({ ...s, seconds: map.get(s.id) ?? 0 }))}
      />
    </div>
  );
}
