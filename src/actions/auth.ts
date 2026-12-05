"use server";

import { redirect } from "next/navigation";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { ensureSeeded } from "@/db/seed";
import { schools, users } from "@/db/schema";
import { createSession, destroySession } from "@/lib/auth";
import { hashPassword, verifyPassword } from "@/lib/password";
import { generateSchoolCode, makeUsername, SCHOOL_COLORS } from "@/lib/utils";

export type FormState = { error?: string; values?: Record<string, string> };

function str(fd: FormData, key: string): string {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim() : "";
}

function values(fd: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of fd.entries()) {
    if (typeof v === "string" && k !== "password" && !k.startsWith("$ACTION")) out[k] = v;
  }
  return out;
}

function validateCommon(fd: FormData) {
  const name = str(fd, "name");
  const age = Number.parseInt(str(fd, "age"), 10);
  const className = str(fd, "className");
  const password = str(fd, "password");
  if (name.length < 2 || name.length > 60) return { error: "Please enter your name (2–60 characters)." };
  if (!Number.isFinite(age) || age < 5 || age > 100) return { error: "Please enter a valid age." };
  if (className.length < 1 || className.length > 40) return { error: "Please enter your class." };
  if (password.length < 6) return { error: "Password must be at least 6 characters." };
  return { name, age, className, password };
}

export async function signUpAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await ensureSeeded();
  const keep = values(fd);
  const role = str(fd, "role");
  const code = str(fd, "schoolCode").toUpperCase();
  if (role !== "student" && role !== "teacher") return { error: "Please choose Teacher or Student.", values: keep };
  if (!code) return { error: "Please enter your school's code.", values: keep };
  const common = validateCommon(fd);
  if ("error" in common) return { error: common.error, values: keep };

  const [school] = await db.select().from(schools).where(eq(schools.code, code)).limit(1);
  if (!school) return { error: "We couldn't find a school with that code.", values: keep };

  const username = makeUsername(common.name);
  const [dupe] = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.schoolId, school.id), eq(users.username, username)))
    .limit(1);
  if (dupe) {
    return { error: "Someone at this school already uses that name. Add an initial or a number to your name.", values: keep };
  }

  const [user] = await db
    .insert(users)
    .values({
      schoolId: school.id,
      role,
      name: common.name,
      username,
      age: common.age,
      className: common.className,
      passwordHash: hashPassword(common.password),
    })
    .returning({ id: users.id });
  await createSession(user.id);
  redirect("/home");
}

export async function signInAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await ensureSeeded();
  const keep = values(fd);
  const role = str(fd, "role");
  const code = str(fd, "schoolCode").toUpperCase();
  const name = str(fd, "name");
  const age = Number.parseInt(str(fd, "age"), 10);
  const className = str(fd, "className");
  const password = str(fd, "password");
  const generic = "Those details don't match any account. Please check them and try again.";
  if (role !== "student" && role !== "teacher") return { error: "Please choose Teacher or Student.", values: keep };
  if (!code || !name || !className || !password || !Number.isFinite(age)) {
    return { error: "Please fill in every field.", values: keep };
  }

  const [school] = await db.select().from(schools).where(eq(schools.code, code)).limit(1);
  if (!school) return { error: generic, values: keep };
  const roles = role === "teacher" ? ["teacher", "head"] : ["student"];
  const [user] = await db
    .select()
    .from(users)
    .where(
      and(
        eq(users.schoolId, school.id),
        eq(users.username, makeUsername(name)),
        inArray(users.role, roles),
      ),
    )
    .limit(1);
  if (
    !user ||
    user.age !== age ||
    user.className.trim().toLowerCase() !== className.toLowerCase() ||
    !verifyPassword(password, user.passwordHash)
  ) {
    return { error: generic, values: keep };
  }
  await createSession(user.id);
  redirect("/home");
}

export async function createSchoolAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await ensureSeeded();
  const keep = values(fd);
  const schoolName = str(fd, "schoolName");
  const counselorName = str(fd, "counselorName");
  const counselorEmail = str(fd, "counselorEmail");
  if (schoolName.length < 2 || schoolName.length > 60) return { error: "Please enter the school's name (2–60 characters).", values: keep };
  if (counselorEmail && !/^\S+@\S+\.\S+$/.test(counselorEmail)) return { error: "That counselor email doesn't look right.", values: keep };
  const common = validateCommon(fd);
  if ("error" in common) return { error: common.error, values: keep };

  let code = generateSchoolCode(schoolName);
  for (let i = 0; i < 20; i++) {
    const [taken] = await db.select({ id: schools.id }).from(schools).where(eq(schools.code, code)).limit(1);
    if (!taken) break;
    code = generateSchoolCode(schoolName);
  }
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(schools);
  const [school] = await db
    .insert(schools)
    .values({
      name: schoolName,
      code,
      color: SCHOOL_COLORS[n % SCHOOL_COLORS.length],
      counselorName: counselorName || common.name,
      counselorEmail: counselorEmail || null,
    })
    .returning({ id: schools.id });
  const [head] = await db
    .insert(users)
    .values({
      schoolId: school.id,
      role: "head",
      name: common.name,
      username: makeUsername(common.name),
      age: common.age,
      className: common.className,
      passwordHash: hashPassword(common.password),
    })
    .returning({ id: users.id });
  await createSession(head.id);
  redirect("/home?created=1");
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}
