import mysql from "mysql2/promise";
import crypto from "crypto";
import { MENU_SEED } from "./seed";

const g = globalThis;

function getPool() {
  if (!g.__pool) {
    g.__pool = mysql.createPool({
      host: process.env.DB_HOST || "localhost",
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER || "root",
      password: process.env.DB_PASSWORD || "",
      database: process.env.DB_NAME || "hotel_ordering",
      connectionLimit: 6,
      timezone: "Z",
      dateStrings: ["DATE"],
      ...(process.env.DB_SSL === "true" ? { ssl: { rejectUnauthorized: false } } : {}),
      // MySQL 8 on this same computer: its password handshake needs this when SSL is off
      ...(["localhost", "127.0.0.1", "::1"].includes(process.env.DB_HOST || "localhost") ? { allowPublicKeyRetrieval: true } : {}),
    });
    // Store and read every timestamp in UTC, whatever the server's own zone is.
    g.__pool.on("connection", (c) => c.query("SET time_zone = '+00:00'"));
  }
  return g.__pool;
}

/** Run a query, return rows (or the result header for writes). */
export async function q(sql, params = [], conn) {
  const [rows] = await (conn || getPool()).query(sql, params);
  return rows;
}
export const one = async (sql, params, conn) => (await q(sql, params, conn))[0] || null;

/** Run fn inside a transaction. */
export async function tx(fn) {
  const conn = await getPool().getConnection();
  try {
    await conn.beginTransaction();
    const out = await fn(conn);
    await conn.commit();
    return out;
  } catch (e) {
    await conn.rollback().catch(() => {});
    throw e;
  } finally {
    conn.release();
  }
}

/** Creates / upgrades the schema once per server start. Never drops data. */
export function ready() {
  if (!g.__ready) {
    g.__ready = migrate().catch((e) => {
      g.__ready = null; // retry on next request
      throw e;
    });
  }
  return g.__ready;
}

async function hasColumn(table, column) {
  return !!(await one(
    "SELECT 1 AS x FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name=? AND column_name=?",
    [table, column],
  ));
}

export function hashPin(pin) {
  const salt = crypto.randomBytes(16).toString("hex");
  return `${salt}:${crypto.scryptSync(String(pin), salt, 32).toString("hex")}`;
}

async function migrate() {
  // ── v2 tables (unchanged, so an existing database just carries on) ──
  await q(`CREATE TABLE IF NOT EXISTS menu (
    id INT PRIMARY KEY AUTO_INCREMENT, category VARCHAR(50) NOT NULL, name VARCHAR(100) NOT NULL,
    price INT NOT NULL, description VARCHAR(255) NOT NULL DEFAULT '', img VARCHAR(500) NOT NULL DEFAULT '',
    available TINYINT(1) NOT NULL DEFAULT 1, created_at DATETIME DEFAULT CURRENT_TIMESTAMP)`);
  await q(`CREATE TABLE IF NOT EXISTS orders (
    id VARCHAR(20) PRIMARY KEY, customer VARCHAR(100) NOT NULL, phone VARCHAR(15) NOT NULL DEFAULT '',
    mode ENUM('dining','parcel') NOT NULL, table_no VARCHAR(10) NOT NULL DEFAULT '',
    status ENUM('Order Received','Preparing','Ready','Collected') NOT NULL DEFAULT 'Order Received',
    source ENUM('guest','staff') NOT NULL DEFAULT 'guest', staff_name VARCHAR(100) NOT NULL DEFAULT '',
    sub INT NOT NULL, gst INT NOT NULL, total INT NOT NULL, created_at DATETIME DEFAULT CURRENT_TIMESTAMP)`);
  await q(`CREATE TABLE IF NOT EXISTS order_items (
    id INT AUTO_INCREMENT PRIMARY KEY, order_id VARCHAR(20) NOT NULL, item_id INT NOT NULL,
    name VARCHAR(100) NOT NULL, price INT NOT NULL, qty INT NOT NULL, img VARCHAR(500) NOT NULL DEFAULT '',
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE)`);
  await q(`CREATE TABLE IF NOT EXISTS order_counter (id INT PRIMARY KEY DEFAULT 1, value INT NOT NULL DEFAULT 1000)`);
  await q("INSERT IGNORE INTO order_counter(id,value) VALUES(1,1000)");
  await q(`CREATE TABLE IF NOT EXISTS table_status (
    table_no VARCHAR(10) PRIMARY KEY, status ENUM('free','occupied') NOT NULL DEFAULT 'free',
    guest_name VARCHAR(100) NOT NULL DEFAULT '', guest_phone VARCHAR(15) NOT NULL DEFAULT '',
    occupied_at DATETIME DEFAULT NULL, freed_at DATETIME DEFAULT NULL)`);

  // ── v3 additions ──
  if (!(await hasColumn("orders", "legacy"))) {
    await q(`ALTER TABLE orders
      MODIFY mode ENUM('dining','parcel','bulk') NOT NULL,
      MODIFY status ENUM('Order Received','Preparing','Ready','Collected','Draft','Cancelled') NOT NULL DEFAULT 'Order Received',
      ADD COLUMN created_by INT NULL,
      ADD COLUMN bill_id INT NULL,
      ADD COLUMN due_at DATETIME NULL,
      ADD COLUMN note VARCHAR(255) NOT NULL DEFAULT '',
      ADD COLUMN confirmed_at DATETIME NULL,
      ADD COLUMN ready_at DATETIME NULL,
      ADD COLUMN kot_prints INT NOT NULL DEFAULT 0,
      ADD COLUMN legacy TINYINT(1) NOT NULL DEFAULT 1,
      ADD INDEX idx_orders_bill (bill_id),
      ADD INDEX idx_orders_status (status, legacy)`);
    // Rows that were already here got legacy=1: finished v2 orders must not show up as "to be billed".
    // Anything still open from the last 24 hours carries on in the new flow.
    await q("ALTER TABLE orders ALTER COLUMN legacy SET DEFAULT 0");
    await q("UPDATE orders SET legacy=0 WHERE status<>'Collected' AND created_at > NOW() - INTERVAL 1 DAY");
    await q(`UPDATE table_status SET status='free', guest_name='', guest_phone='' WHERE table_no NOT IN
      (SELECT table_no FROM orders WHERE legacy=0 AND mode='dining')`);
  }
  await q(`CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY, username VARCHAR(40) NOT NULL UNIQUE, name VARCHAR(100) NOT NULL,
    role ENUM('admin','cashier','sales','kitchen','monitor') NOT NULL, pin_hash VARCHAR(200) NOT NULL,
    default_pin TINYINT(1) NOT NULL DEFAULT 0, active TINYINT(1) NOT NULL DEFAULT 1,
    session_version INT NOT NULL DEFAULT 1, failed INT NOT NULL DEFAULT 0, locked_until DATETIME NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP)`);
  await q(`CREATE TABLE IF NOT EXISTS bills (
    id INT AUTO_INCREMENT PRIMARY KEY, bill_no VARCHAR(20) NOT NULL UNIQUE,
    mode ENUM('dining','parcel','bulk') NOT NULL, table_no VARCHAR(10) NOT NULL DEFAULT '',
    customer VARCHAR(100) NOT NULL DEFAULT '', phone VARCHAR(15) NOT NULL DEFAULT '',
    sub INT NOT NULL, discount INT NOT NULL DEFAULT 0, gst_percent DECIMAL(5,2) NOT NULL, gst INT NOT NULL, total INT NOT NULL,
    status ENUM('unpaid','paid','void') NOT NULL DEFAULT 'unpaid', created_by INT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP, paid_at DATETIME NULL, void_reason VARCHAR(255) NOT NULL DEFAULT '',
    INDEX idx_bills_created (created_at), INDEX idx_bills_status (status))`);
  await q(`CREATE TABLE IF NOT EXISTS payments (
    id INT AUTO_INCREMENT PRIMARY KEY, bill_id INT NULL, order_id VARCHAR(20) NULL,
    kind ENUM('advance','bill','refund') NOT NULL, method ENUM('Cash','UPI','Card') NOT NULL, amount INT NOT NULL,
    created_by INT NULL, created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_pay_bill (bill_id), INDEX idx_pay_order (order_id), INDEX idx_pay_created (created_at))`);
  await q(`CREATE TABLE IF NOT EXISTS expenses (
    id INT AUTO_INCREMENT PRIMARY KEY, spent_on DATE NOT NULL, type VARCHAR(50) NOT NULL, amount INT NOT NULL,
    method ENUM('Cash','UPI','Card') NOT NULL DEFAULT 'Cash', paid_to VARCHAR(100) NOT NULL DEFAULT '',
    note VARCHAR(255) NOT NULL DEFAULT '', created_by INT NULL, created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_exp_date (spent_on))`);
  await q(`CREATE TABLE IF NOT EXISTS employees (
    id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(100) NOT NULL, phone VARCHAR(15) NOT NULL DEFAULT '',
    job VARCHAR(60) NOT NULL DEFAULT '', salary INT NOT NULL, joined_on DATE NOT NULL,
    active TINYINT(1) NOT NULL DEFAULT 1, created_at DATETIME DEFAULT CURRENT_TIMESTAMP)`);
  // Salary is frozen per month once money moves, so a later raise never rewrites a settled month.
  await q(`CREATE TABLE IF NOT EXISTS employee_months (
    employee_id INT NOT NULL, month CHAR(7) NOT NULL, salary INT NOT NULL, PRIMARY KEY (employee_id, month))`);
  await q(`CREATE TABLE IF NOT EXISTS employee_payments (
    id INT AUTO_INCREMENT PRIMARY KEY, employee_id INT NOT NULL, kind ENUM('advance','salary') NOT NULL,
    month CHAR(7) NOT NULL, amount INT NOT NULL, method ENUM('Cash','UPI','Card') NOT NULL DEFAULT 'Cash',
    paid_on DATE NOT NULL, note VARCHAR(255) NOT NULL DEFAULT '', created_by INT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP, INDEX idx_ep_month (month), INDEX idx_ep_date (paid_on))`);
  await q(`CREATE TABLE IF NOT EXISTS settings (k VARCHAR(40) PRIMARY KEY, v TEXT NOT NULL)`);
  // Plates left per dish. NULL = no limit, so nothing changes until the kitchen sets a number.
  if (!(await hasColumn("menu", "stock"))) await q("ALTER TABLE menu ADD COLUMN stock INT NULL");
  if (!(await hasColumn("order_items", "stocked"))) await q("ALTER TABLE order_items ADD COLUMN stocked TINYINT(1) NOT NULL DEFAULT 0");
  await q(`CREATE TABLE IF NOT EXISTS counters (name VARCHAR(30) PRIMARY KEY, value INT NOT NULL)`);

  const defaults = {
    hotel_name: "The Grand Thanjavur",
    tagline: "",
    address: "",
    phone: "",
    gstin: "",
    logo_url: "",
    gst_percent: "5",
    bill_footer: "Thank you. Please visit again.",
    expense_types: "Purchases, Labour, Beta, Others",
    session_secret: crypto.randomBytes(32).toString("hex"),
  };
  for (const [k, v] of Object.entries(defaults)) await q("INSERT IGNORE INTO settings(k,v) VALUES(?,?)", [k, v]);

  if (!(await one("SELECT id FROM menu LIMIT 1")))
    await q("INSERT INTO menu(category,name,price,description,img) VALUES ?", [MENU_SEED]);

  if (!(await one("SELECT table_no FROM table_status LIMIT 1")))
    await q("INSERT IGNORE INTO table_status(table_no) VALUES ?", [
      Array.from({ length: 20 }, (_, i) => [`T${String(i + 1).padStart(2, "0")}`]),
    ]);

  if (!(await one("SELECT id FROM users LIMIT 1"))) {
    // Carry over the PINs staff already use in v2, if that table exists.
    const old = {};
    if (await hasColumn("staff_pins", "pin"))
      for (const r of await q("SELECT role, pin FROM staff_pins")) old[r.role] = r.pin;
    const env = process.env;
    const seed = [
      ["admin", "Admin", "admin", env.ADMIN_PIN || "9999"],
      ["cashier", "Cashier", "cashier", env.CASHIER_PIN || "1234"],
      ["sales", "Sales", "sales", old.service || env.SALES_PIN || "1234"],
      ["kitchen", "Kitchen", "kitchen", old.kitchen || env.KITCHEN_PIN || "1234"],
      ["monitor", "Monitor", "monitor", old.display || env.MONITOR_PIN || "1234"],
    ];
    for (const [u, n, r, p] of seed)
      await q("INSERT IGNORE INTO users(username,name,role,pin_hash,default_pin) VALUES(?,?,?,?,?)", [
        u, n, r, hashPin(p), p === "1234" || p === "9999" ? 1 : 0,
      ]);
  }
}
