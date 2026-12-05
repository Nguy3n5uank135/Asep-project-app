import HobbyFinderClient from "@/components/HobbyFinderClient";
import { requireUser } from "@/lib/auth";

export const metadata = { title: "Hobby finder · Reconnect" };

export default async function HobbyFinderPage() {
  const user = await requireUser();
  return <HobbyFinderClient schoolId={user.schoolId} schoolName={user.schoolName} />;
}
