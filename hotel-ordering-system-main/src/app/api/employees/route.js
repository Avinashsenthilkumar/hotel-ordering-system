import { q } from "@/lib/db";
import { route } from "@/lib/server";
import { monthSheet, readEmployee } from "@/lib/employees";

export const GET = route(["cashier"], ({ query }) => monthSheet(query.month));
export const POST = route(["cashier"], async ({ body }) => {
  await q("INSERT INTO employees SET ?", [readEmployee(body)]);
});
