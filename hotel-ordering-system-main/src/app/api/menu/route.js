import { q, one } from "@/lib/db";
import { route } from "@/lib/server";
import { readMenuItem } from "@/lib/menu";

export const GET = route("public", ({ user, query }) =>
  q(user && query.all ? "SELECT * FROM menu ORDER BY category, name" : "SELECT * FROM menu WHERE available=1 ORDER BY id"));
export const POST = route(["admin"], async ({ body }) => {
  const m = readMenuItem(body);
  const r = await q("INSERT INTO menu SET ?", [m]);
  return one("SELECT * FROM menu WHERE id=?", [r.insertId]);
});
