const express = require("express");
const router = express.Router();
const { pool, generateOrderId, attachItems } = require("../database");

const STATUS_FLOW = ["Order Received", "Preparing", "Ready", "Collected"];

// GET /api/orders
router.get("/", async (req, res) => {
  try {
    const { status, source, table_no } = req.query;
    let query = "SELECT * FROM orders";
    const params = [],
      conditions = [];
    if (status) {
      conditions.push("status=?");
      params.push(status);
    }
    if (source) {
      conditions.push("source=?");
      params.push(source);
    }
    if (table_no) {
      conditions.push("table_no=?");
      params.push(table_no);
    }
    if (conditions.length) query += " WHERE " + conditions.join(" AND ");
    query += " ORDER BY created_at ASC";
    const [orders] = await pool.query(query, params);
    const withItems = await Promise.all(orders.map(attachItems));
    res.json({ success: true, data: withItems });
  } catch (err) {
    console.error("GET /api/orders:", err.message);
    res.status(500).json({ success: false, message: "Failed to fetch orders" });
  }
});

// GET /api/orders/:id
router.get("/:id", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM orders WHERE id=?", [
      req.params.id,
    ]);
    if (!rows.length)
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
    res.json({ success: true, data: await attachItems(rows[0]) });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to fetch order" });
  }
});

// POST /api/orders
router.post("/", async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const {
      customer,
      phone = "",
      mode,
      table_no = "",
      source = "guest",
      staff_name = "",
      sub,
      gst,
      total,
      items,
    } = req.body;

    if (!customer || !mode || !total || !items?.length)
      return res
        .status(400)
        .json({ success: false, message: "Missing required fields" });
    if (!["dining", "parcel"].includes(mode))
      return res.status(400).json({ success: false, message: "Invalid mode" });
    if (mode === "dining" && !table_no)
      return res
        .status(400)
        .json({ success: false, message: "Table required for dining" });

    const id = await generateOrderId();
    await conn.beginTransaction();
    await conn.query(
      `INSERT INTO orders(id,customer,phone,mode,table_no,source,staff_name,sub,gst,total)
       VALUES(?,?,?,?,?,?,?,?,?,?)`,
      [
        id,
        customer,
        phone,
        mode,
        table_no,
        source,
        staff_name,
        sub,
        gst,
        total,
      ],
    );
    for (const item of items) {
      await conn.query(
        `INSERT INTO order_items(order_id,item_id,name,price,qty,img) VALUES(?,?,?,?,?,?)`,
        [id, item.id, item.name, item.price, item.qty, item.img || ""],
      );
    }
    await conn.commit();

    const [rows] = await pool.query("SELECT * FROM orders WHERE id=?", [id]);
    const newOrder = await attachItems(rows[0]);
    console.log(
      `✅ Order: ${id} | ${customer} | ${mode} ${table_no} | ₹${total}`,
    );

    // Auto-occupy table when dining order placed
    if (mode === "dining" && table_no) {
      await pool
        .query(
          `UPDATE table_status SET status='occupied', guest_name=?, guest_phone=?, occupied_at=COALESCE(occupied_at, NOW()) WHERE table_no=?`,
          [customer, phone, table_no],
        )
        .catch(() => {}); // silent fail if table_status doesn't exist yet
    }
    res.status(201).json({ success: true, data: newOrder });
  } catch (err) {
    await conn.rollback();
    console.error("POST /api/orders:", err.message);
    res.status(500).json({ success: false, message: "Failed to place order" });
  } finally {
    conn.release();
  }
});

// PATCH /api/orders/:id/status
router.patch("/:id/status", async (req, res) => {
  try {
    const { status } = req.body;
    if (!STATUS_FLOW.includes(status))
      return res
        .status(400)
        .json({ success: false, message: "Invalid status" });

    const [rows] = await pool.query("SELECT * FROM orders WHERE id=?", [
      req.params.id,
    ]);
    if (!rows.length)
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });

    const cur = rows[0];
    if (STATUS_FLOW.indexOf(status) <= STATUS_FLOW.indexOf(cur.status))
      return res.status(400).json({
        success: false,
        message: `Cannot move from "${cur.status}" to "${status}"`,
      });

    await pool.query("UPDATE orders SET status=? WHERE id=?", [
      status,
      req.params.id,
    ]);
    const [updated] = await pool.query("SELECT * FROM orders WHERE id=?", [
      req.params.id,
    ]);
    console.log(`🔄 ${req.params.id}: ${cur.status} → ${status}`);
    res.json({ success: true, data: await attachItems(updated[0]) });
  } catch (err) {
    res
      .status(500)
      .json({ success: false, message: "Failed to update status" });
  }
});

// DELETE /api/orders/:id
router.delete("/:id", async (req, res) => {
  try {
    await pool.query("DELETE FROM orders WHERE id=?", [req.params.id]);
    res.json({ success: true, message: "Deleted" });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to delete" });
  }
});

module.exports = router;
