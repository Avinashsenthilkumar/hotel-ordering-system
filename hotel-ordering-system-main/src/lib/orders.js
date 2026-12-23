import { q, one, tx } from "./db";
import { fail, getSettings, int, text, phone, method } from "./server";
import { FOOD_STOCK } from "./format";
import { istDay, financialYear, utcRange } from "./dates";

const OPEN = "o.legacy=0 AND o.status<>'Cancelled'";

export async function withItems(orders, conn) {
  if (!orders.length) return [];
  const items = await q("SELECT * FROM order_items WHERE order_id IN (?) ORDER BY id", [orders.map((o) => o.id)], conn);
  const adv = await q(
    "SELECT order_id, SUM(amount) AS a FROM payments WHERE order_id IN (?) GROUP BY order_id",
    [orders.map((o) => o.id)], conn,
  );
  return orders.map((o) => ({
    ...o,
    items: items.filter((i) => i.order_id === o.id),
    advance: Number(adv.find((x) => x.order_id === o.id)?.a || 0),
  }));
}
export async function getOrder(id, conn) {
  const o = await one(
    "SELECT o.*, b.bill_no, b.status AS bill_status FROM orders o LEFT JOIN bills b ON b.id=o.bill_id WHERE o.id=?",
    [id], conn,
  );
  return o ? (await withItems([o], conn))[0] : fail("Order not found", 404);
}

const shortOf = (m) => (m.stock > 0 ? `Only ${m.stock} left of ${m.name}. Reduce the quantity.` : `${m.name} is sold out.`);

/** Prices always come from the menu table, never from the browser. */
async function priceItems(raw, conn, maxQty, checkStock = true) {
  if (!Array.isArray(raw) || !raw.length) fail("Add at least one item");
  const qty = new Map();
  for (const r of raw) {
    const id = int(r.id, "Item");
    qty.set(id, (qty.get(id) || 0) + int(r.qty, "Quantity", 1, maxQty));
  }
  const menu = await q("SELECT * FROM menu WHERE id IN (?)", [[...qty.keys()]], conn);
  return [...qty].map(([id, n]) => {
    const m = menu.find((x) => x.id === id);
    if (!m || !m.available) fail(`${m?.name || "An item"} is not available now. Remove it and try again.`);
    if (FOOD_STOCK && checkStock && m.stock != null && m.stock < n) fail(shortOf(m));
    return { item_id: id, name: m.name, price: m.price, qty: n, img: m.img };
  });
}
const totals = (sub, pct) => {
  const gst = Math.round((sub * pct) / 100);
  return { sub, gst, total: sub + gst };
};
async function saveItems(id, items, conn) {
  await q("DELETE FROM order_items WHERE order_id=?", [id], conn);
  await q("INSERT INTO order_items(order_id,item_id,name,price,qty,img) VALUES ?", [
    items.map((i) => [id, i.item_id, i.name, i.price, i.qty, i.img]),
  ], conn);
}

/** Take the plates out of the kitchen's stock when an order is confirmed. */
async function takeStock(orderId, conn) {
  if (!FOOD_STOCK) return;
  for (const i of await q("SELECT id, item_id, qty FROM order_items WHERE order_id=? ORDER BY item_id", [orderId], conn)) {
    const m = await one("SELECT name, stock FROM menu WHERE id=? FOR UPDATE", [i.item_id], conn);
    if (!m || m.stock == null) continue;
    if (m.stock < i.qty) fail(shortOf(m), 409);
    await q("UPDATE menu SET stock=stock-? WHERE id=?", [i.qty, i.item_id], conn);
    await q("UPDATE order_items SET stocked=1 WHERE id=?", [i.id], conn);
  }
}
/** Put back what a cancelled, not yet served order had taken. */
async function returnStock(orderId, conn) {
  for (const i of await q("SELECT id, item_id, qty FROM order_items WHERE order_id=? AND stocked=1 ORDER BY item_id", [orderId], conn)) {
    await q("UPDATE menu SET stock=stock+? WHERE id=? AND stock IS NOT NULL", [i.qty, i.item_id], conn);
    await q("UPDATE order_items SET stocked=0 WHERE id=?", [i.id], conn);
  }
}

/** A table is occupied while it has any order that is not cancelled and not fully paid. */
export async function syncTable(table_no, conn) {
  if (!table_no) return;
  const o = await one(
    `SELECT o.customer, o.phone FROM orders o LEFT JOIN bills b ON b.id=o.bill_id
     WHERE o.table_no=? AND ${OPEN} AND (o.bill_id IS NULL OR b.status='unpaid') ORDER BY o.created_at DESC LIMIT 1`,
    [table_no], conn,
  );
  if (o)
    await q(
      `UPDATE table_status SET occupied_at=IF(status='occupied',occupied_at,NOW()), status='occupied',
       guest_name=?, guest_phone=?, freed_at=NULL WHERE table_no=?`,
      [o.customer, o.phone, table_no], conn,
    );
  else
    await q(
      "UPDATE table_status SET status='free', guest_name='', guest_phone='', freed_at=NOW() WHERE table_no=? AND status<>'free'",
      [table_no], conn,
    );
}

function readDue(v) {
  const d = new Date(v || NaN);
  if (Number.isNaN(d.getTime())) fail("Choose the delivery date and time");
  return d;
}

export async function createOrder(body, user) {
  const guest = body.source === "guest" || !user;
  const { mode } = body;
  const allowed = guest ? ["dining", "parcel"]
    : { admin: ["dining", "parcel", "bulk"], cashier: ["dining", "parcel", "bulk"], sales: ["dining"] }[user.role] || [];
  if (!allowed.includes(mode)) fail("This login cannot place that type of order", 403);
  const { gst_percent } = await getSettings();

  const id = await tx(async (conn) => {
    const table_no = mode === "dining" ? text(body.table_no, 10, "Table", true) : "";
    if (table_no && !(await one("SELECT table_no FROM table_status WHERE table_no=? FOR UPDATE", [table_no], conn)))
      fail("That table does not exist");
    const needContact = guest || mode === "bulk";
    const customer =
      text(body.customer, 100, "Customer name", needContact) || (mode === "dining" ? `Table ${table_no}` : "Walk-in");
    const ph = phone(body.phone, needContact);
    const due = mode === "bulk" ? readDue(body.due_at) : null;
    if (due && due < new Date()) fail("Delivery time must be in the future");
    if (guest) {
      const { c } = await one(
        "SELECT COUNT(*) AS c FROM orders WHERE phone=? AND status='Order Received' AND legacy=0", [ph], conn);
      if (c >= 5) fail("Your earlier orders are waiting for confirmation. Please ask our staff.", 429);
    }
    const items = await priceItems(body.items, conn, guest ? 50 : mode === "bulk" ? 5000 : 500, mode !== "bulk");
    const t = totals(items.reduce((s, i) => s + i.price * i.qty, 0), gst_percent);
    const status = guest ? "Order Received" : body.confirm ? "Preparing" : "Draft";

    await q("UPDATE order_counter SET value=LAST_INSERT_ID(value+1) WHERE id=1", [], conn);
    const oid = `ORD-${(await one("SELECT LAST_INSERT_ID() AS n", [], conn)).n}`;
    await q(
      `INSERT INTO orders(id,customer,phone,mode,table_no,status,source,staff_name,sub,gst,total,created_by,due_at,note,confirmed_at,created_at)
       VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,NOW())`,
      [oid, customer, ph, mode, table_no, status, guest ? "guest" : "staff", guest ? "" : user.name,
        t.sub, t.gst, t.total, guest ? null : user.id, due, text(body.note, 255, "Note"),
        status === "Preparing" ? new Date() : null], conn,
    );
    await saveItems(oid, items, conn);
    if (status === "Preparing") await takeStock(oid, conn);
    if (mode === "bulk" && Number(body.advance) > 0) {
      const a = int(body.advance, "Advance");
      if (a > t.total) fail("Advance cannot be more than the order total");
      await q("INSERT INTO payments(order_id,kind,method,amount,created_by) VALUES(?,'advance',?,?,?)",
        [oid, method(body.advance_method), a, user.id], conn);
    }
    await syncTable(table_no, conn);
    return oid;
  });
  return getOrder(id);
}

export async function editOrder(id, body, user) {
  const { gst_percent } = await getSettings();
  await tx(async (conn) => {
    const o = await one("SELECT * FROM orders WHERE id=? FOR UPDATE", [id], conn);
    if (!o) fail("Order not found", 404);
    if (!["Draft", "Order Received"].includes(o.status))
      fail("Kitchen already has this order. Add a new order for the extra items.", 409);
    if (user.role === "sales" && o.mode !== "dining") fail("This login cannot change that order", 403);
    const items = await priceItems(body.items, conn, o.mode === "bulk" ? 5000 : 500, o.mode !== "bulk");
    const t = totals(items.reduce((s, i) => s + i.price * i.qty, 0), gst_percent);
    const adv = Number((await one("SELECT COALESCE(SUM(amount),0) AS a FROM payments WHERE order_id=?", [id], conn)).a);
    if (t.total < adv) fail(`Total cannot go below the advance already paid (₹${adv})`);
    let due = o.due_at;
    if (o.mode === "bulk" && body.due_at) due = readDue(body.due_at);
    await q("UPDATE orders SET sub=?,gst=?,total=?,note=?,due_at=?,customer=?,phone=? WHERE id=?",
      [t.sub, t.gst, t.total, text(body.note ?? o.note, 255, "Note"), due,
        text(body.customer, 100, "Customer name") || o.customer, body.phone === undefined ? o.phone : phone(body.phone), id], conn);
    await saveItems(id, items, conn);
  });
  return getOrder(id);
}

const ACTIONS = {
  confirm: { from: ["Draft", "Order Received"], to: "Preparing", roles: ["sales", "cashier"], set: ", confirmed_at=NOW()" },
  ready: { from: ["Preparing"], to: "Ready", roles: ["kitchen"], set: ", ready_at=NOW()" },
  recall: { from: ["Ready"], to: "Preparing", roles: ["kitchen"], set: ", ready_at=NULL" },
  serve: { from: ["Ready"], to: "Collected", roles: ["sales", "cashier"], set: "" },
  cancel: { from: ["Draft", "Order Received", "Preparing", "Ready"], to: "Cancelled", roles: ["sales", "cashier"], set: "" },
};
export async function orderAction(id, name, user) {
  const a = Object.hasOwn(ACTIONS, name) ? ACTIONS[name] : fail("Unknown action");
  if (user.role !== "admin" && !a.roles.includes(user.role)) fail("Your login does not have access to this", 403);
  await tx(async (conn) => {
    const o = await one("SELECT * FROM orders WHERE id=? FOR UPDATE", [id], conn);
    if (!o) fail("Order not found", 404);
    if (user.role === "sales" && o.mode !== "dining") fail("The cashier handles parcel and bulk orders", 403);
    if (o.status === a.to) return; // second tap, or two people tapping together
    if (!a.from.includes(o.status)) fail(`This order is already "${o.status}"`, 409);
    if (name === "cancel") {
      if (o.bill_id) fail("This order is on a bill. Cancel the bill first.", 409);
      if (user.role === "sales" && !["Draft", "Order Received"].includes(o.status))
        fail("Kitchen has started this order. Ask the cashier to cancel it.", 403);
      // Give back any bulk advance, in the way it was paid
      for (const p of await q("SELECT method, SUM(amount) AS a FROM payments WHERE order_id=? GROUP BY method HAVING a>0", [id], conn))
        await q("INSERT INTO payments(order_id,kind,method,amount,created_by) VALUES(?,'refund',?,?,?)", [id, p.method, -p.a, user.id], conn);
    }
    if (name === "confirm") await takeStock(id, conn);
    if (name === "cancel") await returnStock(id, conn);
    await q(`UPDATE orders SET status=?${a.set} WHERE id=?`, [a.to, id], conn);
    await syncTable(o.table_no, conn);
  });
  return getOrder(id);
}

/** A paid order that has been ready for 15 minutes was picked up: take it off the kitchen screen and the TV. */
const closePaid = () =>
  q(`UPDATE orders o JOIN bills b ON b.id=o.bill_id SET o.status='Collected'
     WHERE o.legacy=0 AND o.status='Ready' AND b.status='paid' AND o.ready_at < NOW() - INTERVAL 15 MINUTE`);

export async function listOrders({ scope = "active", from, to, status, search }) {
  const base = "SELECT o.*, b.bill_no, b.status AS bill_status, b.paid_at FROM orders o LEFT JOIN bills b ON b.id=o.bill_id WHERE ";
  let rows;
  if (scope === "active")
    rows = await q(`${base}${OPEN} AND (o.bill_id IS NULL OR b.status='unpaid') ORDER BY o.created_at`);
  else if (scope === "kitchen") {
    await closePaid();
    rows = await q(`${base}o.legacy=0 AND o.status IN ('Preparing','Ready') ORDER BY COALESCE(o.confirmed_at,o.created_at)`);
  } else {
    const [a, b] = utcRange(from || istDay(), to || istDay());
    // An order from yesterday that was paid today belongs in today's list too
    const p = [a, b, a, b];
    let w = "((o.created_at>=? AND o.created_at<?) OR (b.status='paid' AND b.paid_at>=? AND b.paid_at<?))";
    if (status) { w += " AND o.status=?"; p.push(status); }
    if (search) {
      const s = `%${search.replace(/[\\%_]/g, "\\$&")}%`;
      w += " AND (o.id LIKE ? OR o.customer LIKE ? OR o.phone LIKE ? OR o.table_no LIKE ?)";
      p.push(s, s, s, s);
    }
    rows = await q(`${base}${w} ORDER BY COALESCE(b.paid_at, o.created_at) DESC, o.created_at DESC LIMIT 500`, p);
    const ids = [...new Set(rows.map((o) => o.bill_id).filter(Boolean))];
    if (ids.length) {
      const pays = await q("SELECT bill_id, GROUP_CONCAT(DISTINCT method ORDER BY method SEPARATOR ', ') AS m FROM payments WHERE bill_id IN (?) AND kind<>'refund' GROUP BY bill_id", [ids]);
      rows = rows.map((o) => ({ ...o, paid_by: pays.find((x) => x.bill_id === o.bill_id)?.m || "" }));
    }
  }
  return withItems(rows);
}

/** Only what a TV in the dining hall may show: the name, but no phone or price. */
export async function monitorOrders() {
  await closePaid();
  return q(`SELECT id, mode, table_no, customer, status, confirmed_at, ready_at FROM orders
     WHERE legacy=0 AND status IN ('Preparing','Ready') ORDER BY COALESCE(confirmed_at, created_at)`);
}

/* ───────────────────────── bills ───────────────────────── */
async function hydrateBills(bills, conn) {
  if (!bills.length) return [];
  const ids = bills.map((b) => b.id);
  const pays = await q("SELECT * FROM payments WHERE bill_id IN (?) ORDER BY id", [ids], conn);
  return bills.map((b) => {
    const payments = pays.filter((p) => p.bill_id === b.id);
    const paid = payments.reduce((s, p) => s + p.amount, 0);
    return { ...b, gst_percent: Number(b.gst_percent), payments, paid, balance: b.status === "void" ? 0 : b.total - paid };
  });
}
const BILL_SQL = "SELECT b.*, u.name AS created_name FROM bills b LEFT JOIN users u ON u.id=b.created_by";
export async function getBill(id, conn) {
  const b = await one(`${BILL_SQL} WHERE b.id=?`, [id], conn);
  if (!b) fail("Bill not found", 404);
  const [bill] = await hydrateBills([b], conn);
  bill.orders = await q("SELECT id, status, staff_name FROM orders WHERE bill_id=? ORDER BY created_at", [id], conn);
  bill.items = await q(
    `SELECT i.name, i.price, CAST(SUM(i.qty) AS SIGNED) AS qty FROM order_items i JOIN orders o ON o.id=i.order_id
     WHERE o.bill_id=? GROUP BY i.item_id, i.name, i.price ORDER BY MIN(i.id)`, [id], conn);
  return bill;
}
export async function listBills({ from, to, status }) {
  const p = [];
  let w = "1=1";
  if (status) { w += " AND b.status=?"; p.push(status); }
  if (from) {
    const [a, b] = utcRange(from, to || from);
    // Today's list also carries every bill still waiting for payment
    w += " AND ((b.created_at>=? AND b.created_at<?)" + (status ? ")" : " OR b.status='unpaid')");
    p.push(a, b);
  }
  return hydrateBills(await q(`${BILL_SQL} WHERE ${w} ORDER BY b.id DESC LIMIT 1000`, p));
}

async function settle(id, conn) {
  const b = await getBill(id, conn);
  if (b.status !== "unpaid" || b.balance > 0) return;
  await q("UPDATE bills SET status='paid', paid_at=NOW() WHERE id=?", [id], conn);
  // Food that was waiting has been handed over; anything still cooking stays with the kitchen.
  await q("UPDATE orders SET status='Collected' WHERE bill_id=? AND status='Ready'", [id], conn);
  await syncTable(b.table_no, conn);
}

export async function createBill({ order_ids }, user) {
  if (!Array.isArray(order_ids) || !order_ids.length) fail("Choose an order to bill");
  const { gst_percent } = await getSettings();
  const id = await tx(async (conn) => {
    const os = await q("SELECT * FROM orders WHERE id IN (?) ORDER BY created_at FOR UPDATE", [order_ids.map(String)], conn);
    if (os.length !== new Set(order_ids).size) fail("Order not found", 404);
    const [f] = os;
    if (os.some((o) => o.bill_id)) fail("A bill was already generated for this order", 409);
    if (os.some((o) => o.mode !== f.mode || o.table_no !== f.table_no)) fail("Orders from different tables cannot go on one bill");
    if (f.mode !== "dining" && os.length > 1) fail("Bill parcel and bulk orders one at a time");
    if (user.role === "sales" && f.mode !== "dining") fail("This login can bill table orders only", 403);
    if (os.some((o) => !["Preparing", "Ready", "Collected"].includes(o.status))) fail("Confirm the order before billing");
    if (f.mode === "dining" && (await one(
      "SELECT id FROM orders o WHERE table_no=? AND legacy=0 AND bill_id IS NULL AND status IN ('Draft','Order Received') LIMIT 1", [f.table_no], conn)))
      fail(`Table ${f.table_no} has an unconfirmed order. Confirm or cancel it first.`, 409);

    const t = totals(os.reduce((s, o) => s + o.sub, 0), gst_percent);
    const fy = financialYear();
    await q("INSERT INTO counters(name,value) VALUES(?,LAST_INSERT_ID(1)) ON DUPLICATE KEY UPDATE value=LAST_INSERT_ID(value+1)", [`bill:${fy}`], conn);
    const n = (await one("SELECT LAST_INSERT_ID() AS n", [], conn)).n;
    const r = await q(
      `INSERT INTO bills(bill_no,mode,table_no,customer,phone,sub,gst_percent,gst,total,created_by) VALUES(?,?,?,?,?,?,?,?,?,?)`,
      [`${fy}/${String(n).padStart(5, "0")}`, f.mode, f.table_no, f.customer, f.phone, t.sub, gst_percent, t.gst, t.total, user.id], conn);
    const ids = os.map((o) => o.id);
    await q("UPDATE orders SET bill_id=? WHERE id IN (?)", [r.insertId, ids], conn);
    await q("UPDATE payments SET bill_id=? WHERE order_id IN (?)", [r.insertId, ids], conn);
    await settle(r.insertId, conn);
    return r.insertId;
  });
  return getBill(id);
}

async function lockUnpaid(id, conn) {
  const b = await one("SELECT * FROM bills WHERE id=? FOR UPDATE", [id], conn);
  if (!b) fail("Bill not found", 404);
  if (b.status !== "unpaid") fail(`This bill is already ${b.status}`, 409);
  return getBill(id, conn);
}
export async function discountBill(id, body) {
  await tx(async (conn) => {
    const b = await lockUnpaid(id, conn);
    const discount = int(body.discount, "Discount", 0);
    if (discount > b.sub) fail("Discount cannot be more than the bill amount");
    // Discount comes off before GST
    const t = totals(b.sub - discount, b.gst_percent);
    if (t.total < b.paid) fail(`₹${b.paid} is already paid, so the total cannot go below that`);
    await q("UPDATE bills SET discount=?, gst=?, total=? WHERE id=?", [discount, t.gst, t.total, id], conn);
    await settle(id, conn);
  });
  return getBill(id);
}
export async function payBill(id, body, user) {
  await tx(async (conn) => {
    const b = await lockUnpaid(id, conn);
    const amount = int(body.amount, "Amount");
    if (amount > b.balance) fail(`Only ₹${b.balance} is due on this bill`);
    await q("INSERT INTO payments(bill_id,kind,method,amount,created_by) VALUES(?,'bill',?,?,?)", [id, method(body.method), amount, user.id], conn);
    await settle(id, conn);
  });
  return getBill(id);
}
/**
 * Nothing collected yet: the bill is cancelled and its orders go back to Active Orders.
 * Money collected: admin only, every payment is refunded and the orders are cancelled.
 */
export async function voidBill(id, body, user) {
  const reason = text(body.reason, 255, "Reason", true);
  await tx(async (conn) => {
    const row = await one("SELECT * FROM bills WHERE id=? FOR UPDATE", [id], conn);
    if (!row) fail("Bill not found", 404);
    if (row.status === "void") fail("This bill is already cancelled", 409);
    const b = await getBill(id, conn);
    const collected = b.payments.some((p) => p.kind === "bill") || b.status === "paid";
    if (collected && user.role !== "admin") fail("Money was collected on this bill. Only admin can cancel it.", 403);
    if (collected) {
      const by = {};
      for (const p of b.payments) by[p.method] = (by[p.method] || 0) + p.amount;
      for (const [m, a] of Object.entries(by))
        if (a > 0) await q("INSERT INTO payments(bill_id,kind,method,amount,created_by) VALUES(?,'refund',?,?,?)", [id, m, -a, user.id], conn);
      // Food already served is gone; food still in the kitchen goes back to stock
      for (const o of await q("SELECT id FROM orders WHERE bill_id=? AND status IN ('Preparing','Ready') ORDER BY id", [id], conn)) await returnStock(o.id, conn);
      await q("UPDATE orders SET status='Cancelled' WHERE bill_id=?", [id], conn);
    } else {
      await q("UPDATE payments SET bill_id=NULL WHERE bill_id=?", [id], conn);
      await q("UPDATE orders SET bill_id=NULL WHERE bill_id=?", [id], conn);
    }
    await q("UPDATE bills SET status='void', void_reason=? WHERE id=?", [reason, id], conn);
    await syncTable(b.table_no, conn);
  });
  return getBill(id);
}
