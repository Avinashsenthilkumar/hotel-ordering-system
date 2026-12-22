import { q, one } from "@/lib/db";
import { route, fail } from "@/lib/server";
import { readEmployee } from "@/lib/employees";

export const PUT = route(["admin"], async ({ params, body }) => {
  const cur = await one("SELECT * FROM employees WHERE id=?", [params.id]);
  if (!cur) fail("Employee not found", 404);
  await q("UPDATE employees SET ? WHERE id=?", [readEmployee({ ...cur, ...body }), params.id]);
});
