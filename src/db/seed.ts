import { sql } from "drizzle-orm";
import { db } from "@/db";
import {
  clubEvents,
  clubMatches,
  clubMembers,
  clubPosts,
  clubs,
  clubTodos,
  comments,
  feelingReactions,
  feelingReplies,
  feelings,
  postVotes,
  posts,
  reports,
  schools,
  screenTime,
  users,
} from "@/db/schema";
import { hashPassword } from "@/lib/password";
import { makeUsername, SCHOOL_COLORS } from "@/lib/utils";

/*
  Demo accounts created by the seed (school code / name / role / age / class / password):
    RIVER-2025  Principal Hale  teacher(head)  48  Head of school  head12345
    RIVER-2025  Ms Carter       teacher        34  Math             teacher123
    RIVER-2025  Sunny Park      student        15  10A              student123
*/

const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000);
const inFuture = (days: number, hour = 16) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  d.setUTCHours(hour, 0, 0, 0);
  return d;
};

let seeding: Promise<void> | null = null;

export function ensureSeeded(): Promise<void> {
  if (!seeding) {
    seeding = runSeed().catch((e) => {
      seeding = null;
      throw e;
    });
  }
  return seeding;
}

async function runSeed() {
  await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(424242)`);
    const existing = await tx.execute(sql`select count(*)::int as c from schools`);
    const count = Number((existing.rows[0] as { c: number }).c);
    if (count > 0) return;

    const studentHash = hashPassword("student123");
    const teacherHash = hashPassword("teacher123");
    const headHash = hashPassword("head12345");

    const schoolDefs = [
      { name: "Riverside School", code: "RIVER-2025", counselorName: "Mrs. Tran", counselorEmail: "counselor@riverside.example" },
      { name: "Maple Grove School", code: "MAPLE-2025", counselorName: null, counselorEmail: null },
      { name: "Sunrise School", code: "SUNRI-2025", counselorName: null, counselorEmail: null },
      { name: "Oakwood School", code: "OAKWO-2025", counselorName: null, counselorEmail: null },
      { name: "Lakeview School", code: "LAKEV-2025", counselorName: null, counselorEmail: null },
      { name: "Hillcrest School", code: "HILLC-2025", counselorName: null, counselorEmail: null },
      { name: "Greenfield School", code: "GREEN-2025", counselorName: null, counselorEmail: null },
    ];
    const colors = SCHOOL_COLORS;
    const insertedSchools = await tx
      .insert(schools)
      .values(schoolDefs.map((s, i) => ({ ...s, color: colors[i % colors.length] })))
      .returning();
    const byName = Object.fromEntries(insertedSchools.map((s) => [s.name, s]));
    const river = byName["Riverside School"];

    const mk = (
      schoolId: number,
      role: string,
      name: string,
      age: number,
      className: string,
      passwordHash: string,
      warnCount = 0,
    ) => ({ schoolId, role, name, username: makeUsername(name), age, className, passwordHash, warnCount });

    const riverUsers = await tx
      .insert(users)
      .values([
        mk(river.id, "head", "Principal Hale", 48, "Head of school", headHash),
        mk(river.id, "teacher", "Ms Carter", 34, "Math", teacherHash),
        mk(river.id, "student", "Sunny Park", 15, "10A", studentHash),
        mk(river.id, "student", "Nina Kim", 14, "9B", studentHash),
        mk(river.id, "student", "Max Wong", 16, "11A", studentHash),
        mk(river.id, "student", "Bea Lopez", 15, "10B", studentHash),
        mk(river.id, "student", "Arlo Chen", 14, "9A", studentHash),
        mk(river.id, "student", "Gabe Silva", 17, "12A", studentHash, 1),
        mk(river.id, "student", "Tom Reyes", 16, "11B", studentHash),
        mk(river.id, "student", "Lia Novak", 13, "8A", studentHash),
        mk(river.id, "student", "Ken Ono", 16, "11A", studentHash),
        mk(river.id, "student", "Ana Ruiz", 15, "10A", studentHash),
        mk(river.id, "student", "Sam Kole", 14, "9B", studentHash),
      ])
      .returning();
    const U = Object.fromEntries(riverUsers.map((u) => [u.username, u]));

    // Other schools: a head + a welcome post + a chess club each
    const otherHeads: Record<string, typeof riverUsers[number]> = {};
    for (const s of insertedSchools) {
      if (s.id === river.id) continue;
      const short = s.name.replace(" School", "");
      const [head] = await tx
        .insert(users)
        .values(mk(s.id, "head", `Head ${short}`, 45, "Head of school", headHash))
        .returning();
      otherHeads[s.name] = head;
      await tx.insert(posts).values({
        schoolId: s.id,
        authorId: head.id,
        category: "announcement",
        title: `Welcome to ${s.name} on Reconnect!`,
        body: "Share news, ask questions and meet people beyond the screen.",
        pinned: true,
        createdAt: ago(60 * 24),
      });
      await tx.insert(clubs).values({
        schoolId: s.id,
        kind: "school",
        category: "chess",
        emoji: "♟️",
        name: `${short} Chess Club`,
        description: "Friendly games and tournaments for every level.",
        leaderId: head.id,
      });
    }

    // Riverside posts
    const insertedPosts = await tx
      .insert(posts)
      .values([
        {
          schoolId: river.id, authorId: U.ms_carter.id, category: "announcement", pinned: true,
          title: "Welcome to our school's Reconnect community! 🎉",
          body: "This is our space to share, ask, and support each other. Please be kind, stay respectful, and have fun. Report anything that makes you uncomfortable to a teacher or counselor.",
          createdAt: ago(35),
        },
        {
          schoolId: river.id, authorId: U.principal_hale.id, category: "announcement", pinned: true,
          title: "Reminder: school science fair is next Wednesday 🔬",
          body: "Projects can be dropped off in the gym from Monday. Parents and students from every grade are welcome to visit.",
          createdAt: ago(60),
        },
        {
          schoolId: river.id, authorId: U.ana_ruiz.id, category: "party",
          title: "You're invited: phone-free picnic on the school field 🧺",
          body: "Bring a blanket and a snack. Phones stay in your bag, we will have board games, frisbees and music instead. Saturday at 12:00!",
          createdAt: ago(180),
        },
        {
          schoolId: river.id, authorId: U.ken_ono.id, category: "club_announcement",
          title: "Chess Club: beginners welcome on Thursday",
          body: "We meet Thursday after school in room 12. No experience needed, we will teach you the basics.",
          createdAt: ago(240),
        },
        {
          schoolId: river.id, authorId: U.bea_lopez.id, category: "qna",
          title: "How do you balance homework and hobbies?",
          body: "I keep running out of time for drawing after homework. Any tips from older students?",
          createdAt: ago(300),
        },
        {
          schoolId: river.id, authorId: U.nina_kim.id, category: "daily",
          title: "The new veggie wraps at lunch are actually great",
          body: "Tried them today and I'm going back tomorrow. Anyone else tried the lemon dressing?",
          createdAt: ago(420),
        },
        {
          schoolId: river.id, authorId: U.max_wong.id, category: "entertainment",
          title: "Movie night suggestions for Friday?",
          body: "The student council is picking a film for the gym movie night. Drop your ideas below!",
          createdAt: ago(600),
        },
        {
          schoolId: river.id, authorId: U.tom_reyes.id, category: "marketing",
          title: "Handmade bookmarks for sale at lunch break",
          body: "I'm selling hand-painted bookmarks near the library for 1 coin each. All money goes to the football club.",
          createdAt: ago(900),
        },
        {
          schoolId: river.id, authorId: U.gabe_silva.id, category: "daily",
          title: "About the lunch rule",
          body: "Whoever made the new lunch rule is so dumb, everybody laugh at them.",
          createdAt: ago(1200),
        },
        {
          schoolId: river.id, authorId: U.lia_novak.id, category: "marketing",
          title: "FREE credits!!!",
          body: "Click this link to win free game credits!!!",
          createdAt: ago(1300),
        },
      ])
      .returning();
    const P = insertedPosts;

    await tx.insert(comments).values([
      { postId: P[0].id, authorId: U.sunny_park.id, body: "Excited to be here! Love the idea.", createdAt: ago(30) },
      { postId: P[0].id, authorId: U.nina_kim.id, body: "Thank you for setting this up, Ms Carter!", createdAt: ago(25) },
      { postId: P[2].id, authorId: U.sam_kole.id, body: "Count me in. I'm bringing chess!", createdAt: ago(100) },
      { postId: P[4].id, authorId: U.max_wong.id, body: "Plan 30 minutes for your hobby first, homework after a break.", createdAt: ago(200) },
    ]);
    await tx.insert(postVotes).values([
      { postId: P[0].id, userId: U.sunny_park.id, value: 1 },
      { postId: P[0].id, userId: U.nina_kim.id, value: 1 },
      { postId: P[0].id, userId: U.max_wong.id, value: 1 },
      { postId: P[1].id, userId: U.bea_lopez.id, value: 1 },
      { postId: P[2].id, userId: U.tom_reyes.id, value: 1 },
      { postId: P[2].id, userId: U.arlo_chen.id, value: 1 },
    ]);

    // Reports
    await tx.insert(reports).values([
      {
        schoolId: river.id, targetType: "post", targetId: P[8].id,
        authorId: U.gabe_silva.id, authorName: U.gabe_silva.username, authorRole: "student",
        snapshot: P[8].body, contextLabel: "Riverside School",
        reason: "Bullying", note: "It is about a specific person.",
        reporterId: U.bea_lopez.id, reporterName: U.bea_lopez.username,
        createdAt: ago(90),
      },
      {
        schoolId: river.id, targetType: "post", targetId: P[9].id,
        authorId: U.lia_novak.id, authorName: U.lia_novak.username, authorRole: "student",
        snapshot: P[9].body, contextLabel: "Riverside School",
        reason: "Spam", note: "",
        reporterId: U.arlo_chen.id, reporterName: U.arlo_chen.username,
        createdAt: ago(80),
      },
    ]);

    // Clubs
    const clubDefs = [
      { category: "chess", emoji: "♟️", name: "Riverside Chess Club", description: "Learn openings, play friendly matches and join tournaments.", leader: U.ken_ono },
      { category: "art", emoji: "🎨", name: "Riverside Art Club", description: "Draw, paint and make things together. All materials are free.", leader: U.arlo_chen },
      { category: "football", emoji: "⚽", name: "Riverside Football Club", description: "Friendly games for every level. No experience needed.", leader: U.tom_reyes },
      { category: "music", emoji: "🎵", name: "Riverside Music Club", description: "Sing, play and jam. Instruments can be borrowed from school.", leader: U.lia_novak },
    ];
    const riverClubs = await tx
      .insert(clubs)
      .values(clubDefs.map((c) => ({
        schoolId: river.id, kind: "school", category: c.category, emoji: c.emoji,
        name: c.name, description: c.description, leaderId: c.leader.id,
      })))
      .returning();
    const [chess, art, football, music] = riverClubs;

    await tx.insert(clubMembers).values([
      { clubId: chess.id, userId: U.ken_ono.id, role: "leader" },
      { clubId: chess.id, userId: U.ana_ruiz.id },
      { clubId: chess.id, userId: U.sam_kole.id },
      { clubId: chess.id, userId: U.nina_kim.id },
      { clubId: art.id, userId: U.arlo_chen.id, role: "leader" },
      { clubId: art.id, userId: U.bea_lopez.id },
      { clubId: football.id, userId: U.tom_reyes.id, role: "leader" },
      { clubId: football.id, userId: U.gabe_silva.id },
      { clubId: football.id, userId: U.max_wong.id },
      { clubId: music.id, userId: U.lia_novak.id, role: "leader" },
      { clubId: music.id, userId: U.sunny_park.id },
    ]);

    await tx.insert(clubPosts).values([
      { clubId: chess.id, authorId: U.sam_kole.id, body: "Our ladder is finished, a new one starts Monday.", createdAt: ago(300) },
      { clubId: chess.id, authorId: U.ana_ruiz.id, body: "Who wants to practise the Sicilian this week?", createdAt: ago(200) },
      { clubId: chess.id, authorId: U.ken_ono.id, body: "Meeting Thursday after school, beginners welcome!", pinned: true, createdAt: ago(100) },
      { clubId: art.id, authorId: U.arlo_chen.id, body: "This week we paint with watercolors. All paper is provided.", pinned: true, createdAt: ago(150) },
      { clubId: football.id, authorId: U.tom_reyes.id, body: "Training on the field, Tuesday and Friday at 15:30.", pinned: true, createdAt: ago(170) },
      { clubId: music.id, authorId: U.lia_novak.id, body: "We are choosing songs for the spring concert. Suggestions welcome!", pinned: true, createdAt: ago(190) },
    ]);
    await tx.insert(clubEvents).values([
      { clubId: chess.id, title: "Beginner workshop", description: "Learn the rules and basic tactics.", location: "Room 12", eventDate: inFuture(2) },
      { clubId: chess.id, title: "Spring tournament", description: "Open to every skill level.", location: "School library", eventDate: inFuture(12, 14) },
      { clubId: art.id, title: "Watercolor afternoon", description: "All materials provided.", location: "Art room", eventDate: inFuture(3) },
      { clubId: football.id, title: "Friendly practice match", description: "Bring water and shin guards.", location: "School field", eventDate: inFuture(4) },
      { clubId: music.id, title: "Jam session", description: "Bring an instrument or your voice.", location: "Music room", eventDate: inFuture(5) },
    ]);
    await tx.insert(clubTodos).values([
      { clubId: chess.id, text: "Print the tournament brackets" },
      { clubId: chess.id, text: "Borrow 6 extra chess sets from the library" },
      { clubId: art.id, text: "Order more watercolor paper" },
      { clubId: football.id, text: "Pump up the balls" },
      { clubId: music.id, text: "Book the hall for rehearsals" },
    ]);
    await tx.insert(clubMatches).values([
      { clubId: chess.id, opponent: "Maple Grove School", location: "Riverside library", matchDate: inFuture(9, 15), result: "" },
      { clubId: chess.id, opponent: "Oakwood School", location: "Oakwood hall", matchDate: ago(60 * 24 * 14), result: "Riverside won 4 – 2" },
      { clubId: football.id, opponent: "Maple Grove School", location: "Maple Grove field", matchDate: inFuture(7, 15), result: "" },
    ]);

    // Inter-school communities
    const interDefs: [string, string, string, string][] = [
      ["chess", "♟️", "Chess", "Maple Grove School"],
      ["chess", "♟️", "Chess", "Oakwood School"],
      ["art", "🎨", "Art", "Sunrise School"],
      ["art", "🎨", "Art", "Lakeview School"],
      ["football", "⚽", "Football", "Maple Grove School"],
      ["football", "⚽", "Football", "Oakwood School"],
      ["music", "🎵", "Music", "Sunrise School"],
      ["music", "🎵", "Music", "Hillcrest School"],
    ];
    const interClubs = await tx
      .insert(clubs)
      .values(interDefs.map(([category, emoji, label, other]) => ({
        schoolId: river.id,
        otherSchoolId: byName[other].id,
        kind: "inter",
        category,
        emoji,
        name: `${label}: Riverside vs ${other.replace(" School", "")}`,
        description: `A friendly ${label.toLowerCase()} challenge between Riverside and ${other}. Share plans, results and encouragement.`,
        leaderId: null,
      })))
      .returning();
    await tx.insert(clubPosts).values({
      clubId: interClubs[0].id,
      authorId: U.ms_carter.id,
      body: "Welcome to the Riverside vs Maple Grove chess challenge. Good luck to both teams!",
      pinned: true,
      createdAt: ago(500),
    });

    // Feelings corner
    const f = await tx
      .insert(feelings)
      .values([
        { schoolId: river.id, authorId: U.sunny_park.id, mood: "anxious", anonymous: true, anonName: "Anonymous Panda", body: "I have a maths test tomorrow and I keep checking my phone instead of studying. Any tips?", createdAt: ago(18) },
        { schoolId: river.id, authorId: U.nina_kim.id, mood: "happy", anonymous: true, anonName: "Anonymous Fox", body: "I made a new friend at the art club today. Feeling really good!", createdAt: ago(75) },
        { schoolId: river.id, authorId: U.bea_lopez.id, mood: "lonely", anonymous: true, anonName: "Anonymous Koala", body: "I'm new in my class and it's hard to find people to sit with at lunch.", createdAt: ago(200) },
      ])
      .returning();
    await tx.insert(feelingReactions).values([
      { feelingId: f[0].id, userId: U.nina_kim.id },
      { feelingId: f[0].id, userId: U.max_wong.id },
      { feelingId: f[0].id, userId: U.bea_lopez.id },
      { feelingId: f[0].id, userId: U.tom_reyes.id },
      { feelingId: f[2].id, userId: U.arlo_chen.id },
    ]);
    await tx.insert(feelingReplies).values([
      { feelingId: f[0].id, authorId: U.max_wong.id, anonName: "Anonymous Otter", body: "Put your phone in another room for 25 minutes, then take a 5 minute break.", createdAt: ago(12) },
      { feelingId: f[0].id, authorId: U.ana_ruiz.id, anonName: "Anonymous Owl", body: "Study with a friend, it helps me stay focused.", createdAt: ago(8) },
      { feelingId: f[2].id, authorId: U.sam_kole.id, anonName: "Anonymous Seal", body: "Come to the chess club on Thursday, everyone is friendly there.", createdAt: ago(120) },
    ]);

    // Screen time (today + the previous 6 days)
    const todaySeconds: Record<string, number> = {
      sunny_park: 3 * 3600 + 30 * 60,
      nina_kim: 1 * 3600 + 45 * 60,
      max_wong: 1 * 3600 + 2 * 60,
      bea_lopez: 52 * 60,
      arlo_chen: 2 * 3600 + 10 * 60,
      gabe_silva: 3 * 3600 + 55 * 60,
      tom_reyes: 1 * 3600 + 30 * 60,
      lia_novak: 2 * 3600 + 25 * 60,
      ken_ono: 1 * 3600 + 10 * 60,
      ana_ruiz: 1 * 3600 + 20 * 60,
      sam_kole: 40 * 60,
    };
    const rows: { userId: number; day: string; seconds: number }[] = [];
    for (const u of riverUsers) {
      if (u.role !== "student") continue;
      const base = todaySeconds[u.username] ?? 3600;
      for (let d = 0; d < 7; d++) {
        const date = new Date();
        date.setUTCDate(date.getUTCDate() - d);
        const day = date.toISOString().slice(0, 10);
        const wobble = d === 0 ? 1 : 0.6 + ((u.id * 7 + d * 13) % 9) / 10;
        rows.push({ userId: u.id, day, seconds: Math.round(base * wobble) });
      }
    }
    await tx.insert(screenTime).values(rows);
  });
}
