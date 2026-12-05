import {
  boolean,
  integer,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";

export const schools = pgTable("schools", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  code: text("code").notNull().unique(),
  color: text("color").notNull().default("#2563eb"),
  counselorName: text("counselor_name"),
  counselorEmail: text("counselor_email"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    schoolId: integer("school_id")
      .notNull()
      .references(() => schools.id, { onDelete: "cascade" }),
    role: text("role").notNull(), // student | teacher | head
    name: text("name").notNull(),
    username: text("username").notNull(),
    age: integer("age").notNull(),
    className: text("class_name").notNull(),
    passwordHash: text("password_hash").notNull(),
    warnCount: integer("warn_count").notNull().default(0),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [unique("users_school_username").on(t.schoolId, t.username)],
);

export const sessions = pgTable("sessions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
});

export const screenTime = pgTable(
  "screen_time",
  {
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    day: text("day").notNull(), // YYYY-MM-DD
    seconds: integer("seconds").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.userId, t.day] })],
);

export const posts = pgTable("posts", {
  id: serial("id").primaryKey(),
  schoolId: integer("school_id")
    .notNull()
    .references(() => schools.id, { onDelete: "cascade" }),
  authorId: integer("author_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  category: text("category").notNull(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  pinned: boolean("pinned").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const postVotes = pgTable(
  "post_votes",
  {
    postId: integer("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    value: integer("value").notNull(),
  },
  (t) => [primaryKey({ columns: [t.postId, t.userId] })],
);

export const comments = pgTable("comments", {
  id: serial("id").primaryKey(),
  postId: integer("post_id")
    .notNull()
    .references(() => posts.id, { onDelete: "cascade" }),
  authorId: integer("author_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  body: text("body").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const clubs = pgTable("clubs", {
  id: serial("id").primaryKey(),
  schoolId: integer("school_id")
    .notNull()
    .references(() => schools.id, { onDelete: "cascade" }),
  otherSchoolId: integer("other_school_id").references(() => schools.id, {
    onDelete: "cascade",
  }),
  kind: text("kind").notNull().default("school"), // school | inter
  category: text("category").notNull().default("general"),
  emoji: text("emoji").notNull().default("🎭"),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  leaderId: integer("leader_id").references(() => users.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const clubMembers = pgTable(
  "club_members",
  {
    id: serial("id").primaryKey(),
    clubId: integer("club_id")
      .notNull()
      .references(() => clubs.id, { onDelete: "cascade" }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role").notNull().default("member"), // leader | member
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [unique("club_members_unique").on(t.clubId, t.userId)],
);

export const clubSignups = pgTable("club_signups", {
  id: serial("id").primaryKey(),
  clubId: integer("club_id")
    .notNull()
    .references(() => clubs.id, { onDelete: "cascade" }),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  fullName: text("full_name").notNull(),
  age: integer("age").notNull(),
  className: text("class_name").notNull(),
  contact: text("contact").notNull().default(""),
  message: text("message").notNull().default(""),
  status: text("status").notNull().default("pending"), // pending | approved | declined
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const clubPosts = pgTable("club_posts", {
  id: serial("id").primaryKey(),
  clubId: integer("club_id")
    .notNull()
    .references(() => clubs.id, { onDelete: "cascade" }),
  authorId: integer("author_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  body: text("body").notNull(),
  pinned: boolean("pinned").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const clubEvents = pgTable("club_events", {
  id: serial("id").primaryKey(),
  clubId: integer("club_id")
    .notNull()
    .references(() => clubs.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  location: text("location").notNull().default(""),
  eventDate: timestamp("event_date").notNull(),
});

export const clubTodos = pgTable("club_todos", {
  id: serial("id").primaryKey(),
  clubId: integer("club_id")
    .notNull()
    .references(() => clubs.id, { onDelete: "cascade" }),
  text: text("text").notNull(),
  done: boolean("done").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const clubMatches = pgTable("club_matches", {
  id: serial("id").primaryKey(),
  clubId: integer("club_id")
    .notNull()
    .references(() => clubs.id, { onDelete: "cascade" }),
  opponent: text("opponent").notNull(),
  location: text("location").notNull().default(""),
  matchDate: timestamp("match_date").notNull(),
  result: text("result").notNull().default(""),
});

export const reports = pgTable("reports", {
  id: serial("id").primaryKey(),
  schoolId: integer("school_id")
    .notNull()
    .references(() => schools.id, { onDelete: "cascade" }),
  targetType: text("target_type").notNull(), // post | club_post
  targetId: integer("target_id").notNull(),
  targetDeleted: boolean("target_deleted").notNull().default(false),
  authorId: integer("author_id").references(() => users.id, {
    onDelete: "set null",
  }),
  authorName: text("author_name").notNull(),
  authorRole: text("author_role").notNull(),
  snapshot: text("snapshot").notNull(),
  contextLabel: text("context_label").notNull(),
  reason: text("reason").notNull(),
  note: text("note").notNull().default(""),
  reporterId: integer("reporter_id").references(() => users.id, {
    onDelete: "set null",
  }),
  reporterName: text("reporter_name").notNull(),
  status: text("status").notNull().default("open"), // open | resolved | dismissed
  resolution: text("resolution").notNull().default(""), // deleted_warned | resolved | dismissed
  resolvedByName: text("resolved_by_name"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  resolvedAt: timestamp("resolved_at"),
});

export const feelings = pgTable("feelings", {
  id: serial("id").primaryKey(),
  schoolId: integer("school_id")
    .notNull()
    .references(() => schools.id, { onDelete: "cascade" }),
  authorId: integer("author_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  mood: text("mood").notNull(),
  body: text("body").notNull(),
  anonymous: boolean("anonymous").notNull().default(true),
  anonName: text("anon_name").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const feelingReactions = pgTable(
  "feeling_reactions",
  {
    feelingId: integer("feeling_id")
      .notNull()
      .references(() => feelings.id, { onDelete: "cascade" }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.feelingId, t.userId] })],
);

export const feelingReplies = pgTable("feeling_replies", {
  id: serial("id").primaryKey(),
  feelingId: integer("feeling_id")
    .notNull()
    .references(() => feelings.id, { onDelete: "cascade" }),
  authorId: integer("author_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  body: text("body").notNull(),
  anonName: text("anon_name").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});
