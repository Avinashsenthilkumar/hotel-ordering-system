import { q, one } from "./db";
import { utcRange } from "./dates";

const num = (o) => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [k, typeof v === "string" && /^-?\d+(\.\d+)?$/.test(v) ? Number(v) : v]));
const all = async (sql, p) => (await q(sql, p)).map(num);

export async function report(from, to) {
  const r = utcRange(from, to);
  const d = [from, to];
  const live = "b.status<>'void' AND b.created_at>=? AND b.created_at<?";
  const IST = (c) => `DATE_FORMAT(DATE_ADD(${c}, INTERVAL 330 MINUTE), '%Y-%m-%d')`;
  const [sales, byMode, collections, expenseTypes, expenseMethods, staffPay, staffMethods, topItems, byStaff, dSales, dExp, dStaff, hours, unpaid] =
    await Promise.all([
      one(`SELECT COUNT(*) AS bills, COALESCE(SUM(sub),0) AS sub, COALESCE(SUM(discount),0) AS discount, COALESCE(SUM(gst),0) AS gst, COALESCE(SUM(total),0) AS total FROM bills b WHERE ${live}`, r),
      all(`SELECT mode, COUNT(*) AS bills, SUM(total) AS total FROM bills b WHERE ${live} GROUP BY mode`, r),
      all("SELECT method, SUM(amount) AS total FROM payments WHERE created_at>=? AND created_at<? GROUP BY method", r),
      all("SELECT type, SUM(amount) AS total FROM expenses WHERE spent_on BETWEEN ? AND ? GROUP BY type ORDER BY total DESC", d),
      all("SELECT method, SUM(amount) AS total FROM expenses WHERE spent_on BETWEEN ? AND ? GROUP BY method", d),
      all("SELECT kind, SUM(amount) AS total FROM employee_payments WHERE paid_on BETWEEN ? AND ? GROUP BY kind", d),
      all("SELECT method, SUM(amount) AS total FROM employee_payments WHERE paid_on BETWEEN ? AND ? GROUP BY method", d),
      all(`SELECT i.name, SUM(i.qty) AS qty, SUM(i.qty*i.price) AS total FROM order_items i JOIN orders o ON o.id=i.order_id JOIN bills b ON b.id=o.bill_id WHERE ${live} GROUP BY i.item_id, i.name ORDER BY qty DESC LIMIT 15`, r),
      all(`SELECT IF(o.source='guest','Guest (QR)',o.staff_name) AS name, COUNT(*) AS orders, SUM(o.sub) AS total FROM orders o JOIN bills b ON b.id=o.bill_id WHERE ${live} GROUP BY name ORDER BY total DESC`, r),
      all(`SELECT ${IST("b.created_at")} AS day, COUNT(*) AS bills, SUM(total) AS total FROM bills b WHERE ${live} GROUP BY day`, r),
      all("SELECT spent_on AS day, SUM(amount) AS total FROM expenses WHERE spent_on BETWEEN ? AND ? GROUP BY spent_on", d),
      all("SELECT paid_on AS day, SUM(amount) AS total FROM employee_payments WHERE paid_on BETWEEN ? AND ? GROUP BY paid_on", d),
      all(`SELECT HOUR(DATE_ADD(b.created_at, INTERVAL 330 MINUTE)) AS hour, COUNT(*) AS bills FROM bills b WHERE ${live} GROUP BY hour`, r),
      one(`SELECT COUNT(*) AS bills, COALESCE(SUM(b.total),0) - COALESCE(SUM((SELECT COALESCE(SUM(p.amount),0) FROM payments p WHERE p.bill_id=b.id)),0) AS due FROM bills b WHERE b.status='unpaid'`, []),
    ]);
  const sum = (a) => a.reduce((s, x) => s + x.total, 0);
  const of = (a, m) => a.find((x) => x.method === m)?.total || 0;
  const days = [];
  for (let t = Date.parse(from); t <= Date.parse(to); t += 86400000) {
    const day = new Date(t).toISOString().slice(0, 10);
    const s = dSales.find((x) => x.day === day);
    days.push({
      day, bills: s?.bills || 0, sales: s?.total || 0,
      expenses: dExp.find((x) => x.day === day)?.total || 0,
      staff: dStaff.find((x) => x.day === day)?.total || 0,
    });
  }
  return {
    from, to, sales: num(sales), byMode, collections, collected: sum(collections),
    expenseTypes, expenses: sum(expenseTypes), staffPay, staff: sum(staffPay),
    // What moved in and out for each payment method
    money: ["Cash", "UPI", "Card"].map((m) => {
      const inn = of(collections, m), exp = of(expenseMethods, m), st = of(staffMethods, m);
      return { method: m, in: inn, expenses: exp, staff: st, net: inn - exp - st };
    }),
    topItems, byStaff, days, hours, unpaid: num(unpaid),
  };
}
