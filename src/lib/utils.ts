export type Role = "student" | "teacher" | "head";

export const SCHOOL_COLORS = [
  "#2563eb",
  "#d97706",
  "#e11d74",
  "#15803d",
  "#0891b2",
  "#7c3aed",
  "#65a30d",
  "#dc2626",
  "#0d9488",
  "#9333ea",
];

export const CATEGORIES: {
  key: string;
  label: string;
  short: string;
  emoji: string;
  badge: string;
}[] = [
  { key: "announcement", label: "School announcement", short: "Announcement", emoji: "📢", badge: "bg-blue-600 text-white" },
  { key: "club_announcement", label: "Club announcement", short: "Club news", emoji: "🎭", badge: "bg-teal-600 text-white" },
  { key: "entertainment", label: "Entertainment", short: "Entertainment", emoji: "🎬", badge: "bg-pink-600 text-white" },
  { key: "party", label: "Party", short: "Party", emoji: "🎉", badge: "bg-amber-500 text-black" },
  { key: "meeting", label: "Meeting", short: "Meeting", emoji: "🗓️", badge: "bg-violet-600 text-white" },
  { key: "qna", label: "Q&A", short: "Q&A", emoji: "❓", badge: "bg-cyan-600 text-white" },
  { key: "daily", label: "Daily life", short: "Daily life", emoji: "☀️", badge: "bg-emerald-600 text-white" },
  { key: "marketing", label: "Marketing", short: "Marketing", emoji: "🛍️", badge: "bg-orange-500 text-white" },
];

// Only teachers / the head can post these
export const STAFF_ONLY_CATEGORIES = ["announcement", "club_announcement"];

export const MOODS: { key: string; label: string; emoji: string; badge: string }[] = [
  { key: "happy", label: "Happy", emoji: "😊", badge: "bg-yellow-200 text-yellow-900" },
  { key: "anxious", label: "Anxious", emoji: "😰", badge: "bg-pink-200 text-pink-900" },
  { key: "sad", label: "Sad", emoji: "😢", badge: "bg-blue-200 text-blue-900" },
  { key: "stressed", label: "Stressed", emoji: "😵", badge: "bg-red-200 text-red-900" },
  { key: "lonely", label: "Lonely", emoji: "🥺", badge: "bg-purple-200 text-purple-900" },
  { key: "calm", label: "Calm", emoji: "🌿", badge: "bg-green-200 text-green-900" },
];

export const REPORT_REASONS = ["Bullying", "Spam", "Inappropriate", "Misleading", "Other"];

const ANIMALS = [
  "Panda", "Otter", "Fox", "Koala", "Owl", "Penguin", "Dolphin", "Rabbit", "Hedgehog", "Turtle",
  "Falcon", "Lynx", "Seal", "Badger", "Sparrow", "Llama", "Gecko", "Moose", "Robin", "Whale",
];

export function randomAnonName(): string {
  return `Anonymous ${ANIMALS[Math.floor(Math.random() * ANIMALS.length)]}`;
}

export function makeUsername(name: string): string {
  const base = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return base || "user";
}

export function todayStr(d = new Date()): string {
  return d.toISOString().slice(0, 10);
}

export function timeAgo(input: Date | string | number): string {
  const t = new Date(input).getTime();
  const diff = Math.max(0, Math.floor((Date.now() - t) / 1000));
  if (diff < 60) return "just now";
  const m = Math.floor(diff / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} hr ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d} day${d === 1 ? "" : "s"} ago`;
  return new Date(t).toLocaleDateString();
}

export function formatDuration(seconds: number): string {
  const totalMin = Math.round(seconds / 60);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h === 0) return `${m}m`;
  return `${h}h ${m}m`;
}

export function fmtDate(input: Date | string): string {
  return new Date(input).toLocaleString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  });
}

export const SCREEN_LIMIT_SECONDS = 2 * 60 * 60;

export function isStaff(role: string): boolean {
  return role === "teacher" || role === "head";
}

export function roleLabel(role: string): string {
  return role === "head" ? "Head of school" : role === "teacher" ? "Teacher" : "Student";
}

export function slugForSchool(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

export function generateSchoolCode(name: string): string {
  const letters = name.replace(/[^a-zA-Z]/g, "").toUpperCase().slice(0, 5).padEnd(5, "X");
  const digits = Math.floor(1000 + Math.random() * 9000);
  return `${letters}-${digits}`;
}
