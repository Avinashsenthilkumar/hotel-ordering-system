import { q } from "@/lib/db";
import { route } from "@/lib/server";
export const DELETE = route(["admin"], async ({ params }) => {
  await q("DELETE FROM employee_payments WHERE id=?", [params.id]);
});
