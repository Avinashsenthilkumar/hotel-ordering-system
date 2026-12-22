import { route, fail } from "@/lib/server";
import { isDay, istDay } from "@/lib/dates";
import { report } from "@/lib/reports";

export const GET = route(["cashier"], ({ query }) => {
  const from = query.from || istDay(), to = query.to || from;
  if (!isDay(from) || !isDay(to) || from > to) fail("Check the from and to dates");
  if (Date.parse(to) - Date.parse(from) > 366 * 86400000) fail("Choose a period of one year or less");
  return report(from, to);
});
