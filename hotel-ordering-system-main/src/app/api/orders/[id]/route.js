import { route } from "@/lib/server";
import { getOrder, editOrder } from "@/lib/orders";

export const GET = route("public", async ({ user, params }) => {
  const o = await getOrder(params.id);
  if (user && user.role !== "monitor") return o;
  // Order numbers are easy to guess, so the public tracker never returns names or phone numbers
  const { id, mode, table_no, status, sub, gst, total, created_at } = o;
  return { id, mode, table_no, status, sub, gst, total, created_at,
    items: o.items.map(({ id, name, price, qty, img }) => ({ id, name, price, qty, img })) };
});
export const PUT = route(["cashier", "sales"], ({ params, body, user }) => editOrder(params.id, body, user));
