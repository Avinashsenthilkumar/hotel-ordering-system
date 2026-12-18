const express = require("express");
const router = express.Router();
const { pool } = require("../database");

// GET /api/tables — all 20 tables with status + active order summary
router.get("/", async (req, res) => {
  try {
    const [tables] = await pool.query(
      "SELECT * FROM table_status ORDER BY table_no",
    );

    // For each occupied table, get active orders
    const enriched = await Promise.all(
      tables.map(async (t) => {
        if (t.status === "free")
          return { ...t, orders: [], total: 0, orderCount: 0 };
        const [orders] = await pool.query(
          `SELECT id, status, total, customer, created_at
         FROM orders
         WHERE table_no = ? AND status != 'Collected'
         ORDER BY created_at ASC`,
          [t.table_no],
        );
        const total = orders.reduce((s, o) => s + o.total, 0);
        return { ...t, orders, total, orderCount: orders.length };
      }),
    );

    res.json({ success: true, data: enriched });
  } catch (err) {
    console.error("GET /api/tables:", err.message);
    res.status(500).json({ success: false, message: "Failed to fetch tables" });
  }
});

// GET /api/tables/:tableNo — single table status
router.get("/:tableNo", async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT * FROM table_status WHERE table_no = ?",
      [req.params.tableNo],
    );
    if (!rows.length)
      return res
        .status(404)
        .json({ success: false, message: "Table not found" });
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to fetch table" });
  }
});

// PATCH /api/tables/:tableNo/occupy — mark table as occupied when order placed
// Body: { guest_name, guest_phone }
router.patch("/:tableNo/occupy", async (req, res) => {
  try {
    const { guest_name = "", guest_phone = "" } = req.body;
    await pool.query(
      `UPDATE table_status SET status='occupied', guest_name=?, guest_phone=?, occupied_at=NOW(), freed_at=NULL WHERE table_no=?`,
      [guest_name, guest_phone, req.params.tableNo],
    );
    const [rows] = await pool.query(
      "SELECT * FROM table_status WHERE table_no=?",
      [req.params.tableNo],
    );
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to update table" });
  }
});

// PATCH /api/tables/:tableNo/free — admin marks table as free (guest left)
router.patch("/:tableNo/free", async (req, res) => {
  try {
    await pool.query(
      `UPDATE table_status SET status='free', guest_name='', guest_phone='', freed_at=NOW() WHERE table_no=?`,
      [req.params.tableNo],
    );
    const [rows] = await pool.query(
      "SELECT * FROM table_status WHERE table_no=?",
      [req.params.tableNo],
    );
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to free table" });
  }
});

module.exports = router;
