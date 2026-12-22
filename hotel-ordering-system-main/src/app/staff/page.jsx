import { redirect } from "next/navigation";
import { getUser } from "@/lib/server";
import Login from "@/components/login";
export default async function StaffPage() {
  const u = await getUser();
  if (u) redirect(`/${u.role}`);
  return <Login />;
}
