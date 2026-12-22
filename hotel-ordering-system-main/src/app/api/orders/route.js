import { route, fail } from "@/lib/server";
import { isDay } from "@/lib/dates";
import { createOrder, listOrders } from "@/lib/orders";

export const GET = route(["cashier", "sales", "kitchen"], ({ query }) => {
  for (const k of ["from", "to"]) if (query[k] && !isDay(query[k])) fail("Invalid date");
  return listOrders(query);
});
export const POST = route("public", async ({ user, body }) => {
  const o = await createOrder(body, user);
  return user && body.source !== "guest" ? o : { id: o.id, status: o.status };
});
