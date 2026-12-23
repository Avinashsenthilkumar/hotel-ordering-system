import { redirect } from "next/navigation";
import { getUser } from "@/lib/server";
import Monitor from "@/components/monitor";
export default async function MonitorPage() {
  const user = await getUser();
  if (!user) redirect("/staff");
  return <Monitor admin={user.role === "admin"} />;
}
