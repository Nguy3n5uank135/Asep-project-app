import type { ReactNode } from "react";
import AppShell from "@/components/AppShell";
import { requireUser } from "@/lib/auth";
import { getSidebarData } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const sidebar = await getSidebarData(user);
  return (
    <AppShell user={{ username: user.username, role: user.role }} sidebar={sidebar}>
      {children}
    </AppShell>
  );
}
