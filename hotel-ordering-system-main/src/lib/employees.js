import { q, one, tx } from "./db";
import { fail, int, method, phone, text } from "./server";
import { isDay, isMonth, istDay } from "./dates";

export function readEmployee(b) {
  const joined_on = b.joined_on || istDay();
  if (!isDay(joined_on)) fail("Choose the joining date");
  return {
    name: text(b.name, 100, "Name", true), phone: phone(b.phone), job: text(b.job, 60, "Job"),
    salary: int(b.salary, "Monthly salary"), joined_on, active: b.active === false || b.active === 0 ? 0 : 1,
  };
}

/** Everyone who worked in the month: salary, advances, salary paid, balance. */
export async function monthSheet(month = istDay().slice(0, 7)) {
  if (!isMonth(month)) fail("Invalid month");
  const rows = await q(
    `SELECT e.*, COALESCE(m.salary, e.salary) AS month_salary,
       COALESCE(SUM(IF(p.kind='advance',p.amount,0)),0) AS advance, COALESCE(SUM(IF(p.kind='salary',p.amount,0)),0) AS paid
     FROM employees e LEFT JOIN employee_months m ON m.employee_id=e.id AND m.month=?
     LEFT JOIN employee_payments p ON p.employee_id=e.id AND p.month=?
     WHERE DATE_FORMAT(e.joined_on,'%Y-%m')<=? GROUP BY e.id, m.salary
     HAVING e.active=1 OR advance>0 OR paid>0 ORDER BY e.active DESC, e.name`, [month, month, month]);
  const pays = await q(
    "SELECT p.*, u.name AS created_name FROM employee_payments p LEFT JOIN users u ON u.id=p.created_by WHERE p.month=? ORDER BY p.paid_on, p.id", [month]);
  return rows.map((r) => {
    const advance = Number(r.advance), paid = Number(r.paid);
    return { ...r, advance, paid, balance: r.month_salary - advance - paid, payments: pays.filter((p) => p.employee_id === r.id) };
  });
}

export async function payEmployee(id, b, user) {
  if (!["advance", "salary"].includes(b.kind)) fail("Choose advance or salary");
  if (!isMonth(b.month)) fail("Choose the month");
  const paid_on = b.paid_on || istDay();
  if (!isDay(paid_on) || paid_on > istDay()) fail("Choose today or an earlier date");
  const amount = int(b.amount, "Amount");
  await tx(async (conn) => {
    const e = await one("SELECT * FROM employees WHERE id=? FOR UPDATE", [id], conn);
    if (!e) fail("Employee not found", 404);
    if (b.month < e.joined_on.slice(0, 7)) fail(`${e.name} had not joined in that month`);
    await q("INSERT IGNORE INTO employee_months(employee_id,month,salary) VALUES(?,?,?)", [id, b.month, e.salary], conn);
    const { salary } = await one("SELECT salary FROM employee_months WHERE employee_id=? AND month=?", [id, b.month], conn);
    const { s } = await one("SELECT COALESCE(SUM(amount),0) AS s FROM employee_payments WHERE employee_id=? AND month=?", [id, b.month], conn);
    const left = salary - Number(s);
    if (amount > left)
      fail(`Only ₹${left} is left from this month's salary.${b.kind === "advance" ? " Put the rest against the next month." : ""}`);
    await q("INSERT INTO employee_payments SET ?", [{
      employee_id: id, kind: b.kind, month: b.month, amount, method: method(b.method), paid_on,
      note: text(b.note, 255, "Note"), created_by: user.id }], conn);
  });
}
