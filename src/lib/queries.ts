import { and, count, eq, or } from "drizzle-orm";
import { db } from "@/db";
import { clubs, reports } from "@/db/schema";
import type { CurrentUser } from "@/lib/auth";
import { isStaff } from "@/lib/utils";

export type SidebarClub = { id: number; name: string; emoji: string };
export type SidebarData = {
  openReports: number;
  myClubs: SidebarClub[];
  interClubs: SidebarClub[];
};

export async function getSidebarData(user: CurrentUser): Promise<SidebarData> {
  let openReports = 0;
  if (isStaff(user.role)) {
    const roleFilter =
      user.role === "head" ? undefined : eq(reports.authorRole, "student");
    const [row] = await db
      .select({ n: count() })
      .from(reports)
      .where(and(eq(reports.schoolId, user.schoolId), eq(reports.status, "open"), roleFilter));
    openReports = row?.n ?? 0;
  }

  const mine = await db
    .select({ id: clubs.id, name: clubs.name, emoji: clubs.emoji })
    .from(clubs)
    .where(and(eq(clubs.schoolId, user.schoolId), eq(clubs.kind, "school")))
    .orderBy(clubs.id);

  const inter = await db
    .select({ id: clubs.id, name: clubs.name, emoji: clubs.emoji })
    .from(clubs)
    .where(
      and(
        eq(clubs.kind, "inter"),
        or(eq(clubs.schoolId, user.schoolId), eq(clubs.otherSchoolId, user.schoolId)),
      ),
    )
    .orderBy(clubs.id);

  return { openReports, myClubs: mine, interClubs: inter };
}
