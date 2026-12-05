import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import PublicHeader from "@/components/PublicHeader";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AuthLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  if (user) redirect("/home");
  return (
    <div className="flex min-h-screen flex-col">
      <PublicHeader backHome />
      <main className="flex-1">{children}</main>
    </div>
  );
}
