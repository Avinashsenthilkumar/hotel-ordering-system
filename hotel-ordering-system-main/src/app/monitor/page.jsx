import { redirect } from "next/navigation";
import { getUser } from "@/lib/server";
import Monitor from "@/components/monitor";
export default async function MonitorPage() {
  if (!(await getUser())) redirect("/staff");
  return <Monitor />;
}
