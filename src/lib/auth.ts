import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { ensureSeeded } from "@/db/seed";
import { schools, sessions, users } from "@/db/schema";
import { hashToken, newToken } from "@/lib/password";

export const SESSION_COOKIE = "reconnect_session";
const SESSION_DAYS = 30;

export type CurrentUser = {
  id: number;
  name: string;
  username: string;
  role: "student" | "teacher" | "head";
  age: number;
  className: string;
  warnCount: number;
  schoolId: number;
  schoolName: string;
  schoolCode: string;
  schoolColor: string;
  counselorName: string | null;
  counselorEmail: string | null;
};

export async function createSession(userId: number) {
  const token = newToken();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await db.insert(sessions).values({ userId, tokenHash: hashToken(token), expiresAt });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    await db.delete(sessions).where(eq(sessions.tokenHash, hashToken(token)));
  }
  jar.delete(SESSION_COOKIE);
}

export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  await ensureSeeded();
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      username: users.username,
      role: users.role,
      age: users.age,
      className: users.className,
      warnCount: users.warnCount,
      schoolId: users.schoolId,
      schoolName: schools.name,
      schoolCode: schools.code,
      schoolColor: schools.color,
      counselorName: schools.counselorName,
      counselorEmail: schools.counselorEmail,
    })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .innerJoin(schools, eq(schools.id, users.schoolId))
    .where(and(eq(sessions.tokenHash, hashToken(token)), gt(sessions.expiresAt, new Date())))
    .limit(1);
  const row = rows[0];
  if (!row) return null;
  return { ...row, role: row.role as CurrentUser["role"] };
});

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/signin");
  return user;
}

export async function requireStaff(): Promise<CurrentUser> {
  const user = await requireUser();
  if (user.role === "student") redirect("/home");
  return user;
}
