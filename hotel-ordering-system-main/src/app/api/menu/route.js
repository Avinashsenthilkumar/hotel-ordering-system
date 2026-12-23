import { q, one } from "@/lib/db";
import { route } from "@/lib/server";
import { FOOD_STOCK } from "@/lib/format";
import { readMenuItem } from "@/lib/menu";

export const GET = route("public", async ({ user, query }) => {
  if (user && query.all) return q("SELECT * FROM menu ORDER BY category, name");
  // The order screen shows sold-out dishes greyed; guests do not see them at all
  if (user && query.pos) return q(`SELECT *${FOOD_STOCK ? "" : ", NULL AS stock"} FROM menu WHERE available=1 ORDER BY id`);
  return q(`SELECT id, category, name, price, description, img, available FROM menu WHERE available=1 ${FOOD_STOCK ? "AND (stock IS NULL OR stock>0)" : ""} ORDER BY id`);
});
export const POST = route(["admin"], async ({ body }) => {
  const m = readMenuItem(body);
  const r = await q("INSERT INTO menu SET ?", [m]);
  return one("SELECT * FROM menu WHERE id=?", [r.insertId]);
});
