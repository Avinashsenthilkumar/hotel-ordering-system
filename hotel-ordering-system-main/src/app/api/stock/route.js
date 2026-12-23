import { q } from "@/lib/db";
import { route } from "@/lib/server";
import { istDay, utcRange } from "@/lib/dates";

/** Every dish with its plates left (null = no limit) and how many went to the kitchen today. */
export const GET = route(["kitchen"], async () => {
  const rows = await q(
    `SELECT m.id, m.name, m.category, m.img, m.available, m.stock, COALESCE(s.sold,0) AS sold FROM menu m LEFT JOIN (
       SELECT i.item_id, SUM(i.qty) AS sold FROM order_items i JOIN orders o ON o.id=i.order_id
       WHERE o.legacy=0 AND o.confirmed_at>=? AND o.status IN ('Preparing','Ready','Collected') GROUP BY i.item_id) s ON s.item_id=m.id
     ORDER BY m.category, m.name`, [utcRange(istDay(), istDay())[0]]);
  return rows.map((r) => ({ ...r, sold: Number(r.sold) }));
});
