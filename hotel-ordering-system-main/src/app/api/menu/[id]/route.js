import { q, one } from "@/lib/db";
import { route, fail } from "@/lib/server";
import { readMenuItem } from "@/lib/menu";

export const PUT = route(["admin"], async ({ params, body }) => {
  const cur = await one("SELECT * FROM menu WHERE id=?", [params.id]);
  if (!cur) fail("Item not found", 404);
  await q("UPDATE menu SET ? WHERE id=?", [readMenuItem({ ...cur, ...body }), params.id]);
  return one("SELECT * FROM menu WHERE id=?", [params.id]);
});
export const DELETE = route(["admin"], async ({ params }) => {
  await q("DELETE FROM menu WHERE id=?", [params.id]);
});
