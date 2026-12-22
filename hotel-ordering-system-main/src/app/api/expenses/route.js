import { q } from "@/lib/db";
import { route, fail, getSettings, int, method, text } from "@/lib/server";
import { isDay, istDay } from "@/lib/dates";

export const GET = route(["cashier"], ({ query }) => {
  const from = query.from || istDay(), to = query.to || from;
  if (!isDay(from) || !isDay(to)) fail("Invalid date");
  return q(`SELECT e.*, u.name AS created_name FROM expenses e LEFT JOIN users u ON u.id=e.created_by
            WHERE spent_on BETWEEN ? AND ? ORDER BY spent_on DESC, e.id DESC`, [from, to]);
});
export const POST = route(["cashier"], async ({ body, user }) => {
  const { expense_types } = await getSettings();
  if (!expense_types.includes(body.type)) fail("Choose an expense type");
  const day = body.spent_on || istDay();
  if (!isDay(day) || day > istDay()) fail("Choose today or an earlier date");
  await q("INSERT INTO expenses SET ?", [{
    spent_on: day, type: body.type, amount: int(body.amount, "Amount"), method: method(body.method),
    paid_to: text(body.paid_to, 100, "Paid to"), note: text(body.note, 255, "Note"), created_by: user.id,
  }]);
});
