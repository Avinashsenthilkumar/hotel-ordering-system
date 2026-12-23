import { q, one } from "@/lib/db";
import { route, fail, int } from "@/lib/server";

/** { stock: 50 } sets the count, { stock: null } removes the limit, { add: -1 } changes it by that much. */
export const PATCH = route(["kitchen"], async ({ params, body }) => {
  if (!(await one("SELECT id FROM menu WHERE id=?", [params.id]))) fail("Item not found", 404);
  if (body.add !== undefined)
    // Added to whatever is there now, so an order confirmed at the same moment is not lost
    await q("UPDATE menu SET stock=LEAST(GREATEST(COALESCE(stock,0)+?,0),100000) WHERE id=?", [int(body.add, "Quantity", -100000, 100000), params.id]);
  else await q("UPDATE menu SET stock=? WHERE id=?", [body.stock === null ? null : int(body.stock, "Quantity", 0, 100000), params.id]);
  return one("SELECT id, stock FROM menu WHERE id=?", [params.id]);
});
