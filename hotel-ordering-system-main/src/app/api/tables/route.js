import { q } from "@/lib/db";
import { route, text, fail } from "@/lib/server";

export const GET = route("public", async ({ user }) => {
  if (!user) return q("SELECT table_no, status FROM table_status ORDER BY table_no");
  const [tables, open] = await Promise.all([
    q("SELECT * FROM table_status ORDER BY table_no"),
    q(`SELECT o.id, o.table_no, o.status, o.total FROM orders o LEFT JOIN bills b ON b.id=o.bill_id
       WHERE o.legacy=0 AND o.mode='dining' AND o.status<>'Cancelled' AND (o.bill_id IS NULL OR b.status='unpaid')`),
  ]);
  return tables.map((t) => {
    const orders = open.filter((o) => o.table_no === t.table_no);
    return { ...t, orders, total: orders.reduce((s, o) => s + o.total, 0) };
  });
});
export const POST = route(["admin"], async ({ body }) => {
  const no = text(body.table_no, 10, "Table number", true).toUpperCase();
  if (!/^[A-Z0-9-]+$/.test(no)) fail("Use only letters, numbers and - in the table number");
  const r = await q("INSERT IGNORE INTO table_status(table_no) VALUES(?)", [no]);
  if (!r.affectedRows) fail(`Table ${no} already exists`, 409);
});
