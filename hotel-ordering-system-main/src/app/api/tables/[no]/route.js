import { q, one, tx } from "@/lib/db";
import { route, fail } from "@/lib/server";
import { syncTable } from "@/lib/orders";

async function mustBeFree(no) {
  await tx((c) => syncTable(no, c));
  const t = await one("SELECT status FROM table_status WHERE table_no=?", [no]);
  if (!t) fail("Table not found", 404);
  if (t.status !== "free") fail(`Table ${no} still has an open order or unpaid bill`, 409);
}
export const PATCH = route(["cashier"], ({ params }) => mustBeFree(params.no));
export const DELETE = route(["admin"], async ({ params }) => {
  await mustBeFree(params.no);
  await q("DELETE FROM table_status WHERE table_no=? AND status='free'", [params.no]);
});
