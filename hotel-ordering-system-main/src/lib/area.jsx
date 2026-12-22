import { redirect } from "next/navigation";
import { getUser, getSettings } from "./server";
import Workspace from "@/components/workspace";

/** Page for one role. The check runs on the server, before anything is sent to the browser. */
export const areaPage = (role) => async function AreaPage() {
  const user = await getUser();
  if (!user) redirect("/staff");
  if (user.role !== role && user.role !== "admin") redirect(`/${user.role}`);
  return <Workspace area={role} user={user} settings={await getSettings()} />;
};
