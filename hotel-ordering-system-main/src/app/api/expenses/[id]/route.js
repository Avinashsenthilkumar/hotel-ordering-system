import { q, one } from "@/lib/db";
import { route, fail } from "@/lib/server";
import { istDay } from "@/lib/dates";

export const DELETE = route(["cashier"], async ({ params, user }) => {
  const e = await one("SELECT * FROM expenses WHERE id=?", [params.id]);
  if (!e) fail("Expense not found", 404);
  if (user.role !== "admin" && (e.created_by !== user.id || istDay(e.created_at) !== istDay()))
    fail("You can delete only what you entered today. Ask admin.", 403);
  await q("DELETE FROM expenses WHERE id=?", [params.id]);
});
