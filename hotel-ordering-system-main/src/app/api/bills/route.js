import { route, fail } from "@/lib/server";
import { isDay } from "@/lib/dates";
import { createBill, listBills } from "@/lib/orders";

export const GET = route(["cashier", "sales"], ({ query }) => {
  for (const k of ["from", "to"]) if (query[k] && !isDay(query[k])) fail("Invalid date");
  return listBills(query);
});
export const POST = route(["cashier", "sales"], ({ body, user }) => createBill(body, user));
