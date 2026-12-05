"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { logoutAction } from "@/actions/auth";
import type { SidebarData } from "@/lib/queries";

type ShellUser = {
  username: string;
  role: "student" | "teacher" | "head";
};

function Hamburger({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/5 transition hover:bg-white/15"
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
        <path d="M4 7h16M4 12h16M4 17h16" />
      </svg>
    </button>
  );
}

function ScreenTimeTracker() {
  useEffect(() => {
    let last = Date.now();
    const id = window.setInterval(() => {
      const now = Date.now();
      const elapsed = Math.round((now - last) / 1000);
      last = now;
      if (document.visibilityState !== "visible") return;
      fetch("/api/screen-time", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ seconds: Math.min(elapsed, 60) }),
        keepalive: true,
      }).catch(() => {});
    }, 30_000);
    return () => window.clearInterval(id);
  }, []);
  return null;
}

export default function AppShell({
  user,
  sidebar,
  children,
}: {
  user: ShellUser;
  sidebar: SidebarData;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const staff = user.role !== "student";

  useEffect(() => {
    // restore saved layout (and start collapsed on small screens)
    const small = window.matchMedia("(max-width: 1023px)").matches;
    const l = localStorage.getItem("rc_left");
    const r = localStorage.getItem("rc_right");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLeftOpen(l === null ? !small : l === "1");
    setRightOpen(r === null ? !small : r === "1");
  }, []);

  function toggleLeft() {
    setLeftOpen((o) => {
      localStorage.setItem("rc_left", o ? "0" : "1");
      return !o;
    });
  }
  function toggleRight() {
    setRightOpen((o) => {
      localStorage.setItem("rc_right", o ? "0" : "1");
      return !o;
    });
  }

  const nav: { href: string; label: string; icon: string; badge?: number; show: boolean }[] = [
    { href: "/home", label: "Home", icon: "🏠", show: true },
    { href: "/teacher-panel", label: "Teacher panel", icon: "🛡️", show: staff },
    { href: "/reports", label: "Reports", icon: "🚩", badge: sidebar.openReports, show: staff },
    { href: "/hobby-finder", label: "Hobby finder", icon: "🎲", show: true },
    { href: "/feelings", label: "Feelings corner", icon: "💬", show: true },
  ];

  const isActive = (href: string) =>
    href === "/home"
      ? pathname === "/home" || pathname.startsWith("/school")
      : pathname === href || pathname.startsWith(href + "/");

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      <ScreenTimeTracker />

      {/* top bar */}
      <header className="flex h-[52px] shrink-0 items-center justify-between border-b border-brand bg-card px-4">
        <Link href="/home" className="text-xl font-medium tracking-tight">
          Reconnect
        </Link>
        <div className="flex items-center gap-3 text-sm">
          <span
            className={`rounded-full px-3 py-0.5 text-xs font-semibold ${
              user.role === "student" ? "bg-teal text-white" : "bg-brand text-white"
            }`}
          >
            {user.role === "student" ? "Student" : user.role === "head" ? "Head of school" : "Teacher"}
          </span>
          <span className="hidden text-white/70 sm:inline">@{user.username}</span>
          <form action={logoutAction}>
            <button type="submit" className="btn btn-ghost !rounded-lg !px-3 !py-1.5 !text-sm">
              Log out
            </button>
          </form>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* left sidebar */}
        <aside
          className={`flex shrink-0 flex-col gap-2 border-r border-brand bg-card p-3 transition-[width] duration-200 ${
            leftOpen ? "w-[260px]" : "w-[68px]"
          }`}
        >
          <div className="mb-2">
            <Hamburger onClick={toggleLeft} label={leftOpen ? "Shrink menu" : "Expand menu"} />
          </div>
          {nav
            .filter((n) => n.show)
            .map((n) => {
              const active = isActive(n.href);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  title={n.label}
                  className={`group flex items-center gap-3 rounded-full p-1 pr-4 transition ${
                    active ? "text-brand" : "text-white hover:bg-white/5"
                  } ${leftOpen ? "" : "justify-center pr-1"}`}
                >
                  <span
                    className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full border text-lg ${
                      active ? "border-brand bg-brand/20" : "border-transparent bg-white/5"
                    }`}
                  >
                    {n.icon}
                    {!!n.badge && n.badge > 0 && (
                      <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-bold text-white">
                        {n.badge}
                      </span>
                    )}
                  </span>
                  {leftOpen && <span className="truncate text-lg font-normal">{n.label}</span>}
                </Link>
              );
            })}
        </aside>

        {/* main */}
        <main className="min-w-0 flex-1 overflow-y-auto bg-ink">{children}</main>

        {/* right sidebar: communities */}
        <aside
          className={`hidden shrink-0 flex-col border-l border-brand bg-card transition-[width] duration-200 md:flex ${
            rightOpen ? "w-[360px]" : "w-[68px]"
          }`}
        >
          <div className={`flex items-center p-3 ${rightOpen ? "justify-between" : "justify-center"}`}>
            {rightOpen && <h2 className="pl-1 text-2xl font-normal">Communities:</h2>}
            <Hamburger onClick={toggleRight} label={rightOpen ? "Shrink communities" : "Expand communities"} />
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
            {rightOpen ? (
              <div className="overflow-hidden rounded-xl border border-line">
                <SectionTitle>Your school&apos;s communities</SectionTitle>
                {sidebar.myClubs.length === 0 && (
                  <p className="px-4 py-4 text-sm text-white/50">
                    No clubs yet.{staff ? " Create one from your school's Clubs tab." : ""}
                  </p>
                )}
                {sidebar.myClubs.map((c) => (
                  <ClubRow key={c.id} club={c} active={pathname === `/club/${c.id}`} />
                ))}
                <SectionTitle>Communities (vs other schools)</SectionTitle>
                {sidebar.interClubs.length === 0 && (
                  <p className="px-4 py-4 text-sm text-white/50">No challenges yet.</p>
                )}
                {sidebar.interClubs.map((c) => (
                  <ClubRow key={c.id} club={c} active={pathname === `/club/${c.id}`} />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 pt-1">
                {[...sidebar.myClubs, ...sidebar.interClubs].map((c) => (
                  <Link
                    key={c.id}
                    href={`/club/${c.id}`}
                    title={c.name}
                    className={`flex h-11 w-11 items-center justify-center rounded-full text-lg transition hover:bg-white/15 ${
                      pathname === `/club/${c.id}` ? "bg-brand/25 ring-1 ring-brand" : "bg-white/5"
                    }`}
                  >
                    {c.emoji}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <div className="border-b border-line bg-black/10 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-brand/90">
      {children}
    </div>
  );
}

function ClubRow({ club, active }: { club: { id: number; name: string; emoji: string }; active: boolean }) {
  return (
    <Link
      href={`/club/${club.id}`}
      className={`flex items-center gap-3 border-b border-line px-4 py-3.5 text-[15px] transition last:border-b-0 hover:bg-white/10 ${
        active ? "bg-brand/15 text-brand" : ""
      }`}
    >
      <span className="text-xl">{club.emoji}</span>
      <span className="leading-snug">{club.name}</span>
    </Link>
  );
}
