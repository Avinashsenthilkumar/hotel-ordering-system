const express = require("express");
const router  = express.Router();
const { pool } = require("../database");

// GET /api/menu  — all available items (guest/staff view)
router.get("/", async (req, res) => {
  try {
    const all = req.query.all === "true"; // admin wants all including unavailable
    const query = all
      ? "SELECT * FROM menu ORDER BY id"
      : "SELECT * FROM menu WHERE available=1 ORDER BY id";
    const [rows] = await pool.query(query);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error("GET /api/menu:", err.message);
    res.status(500).json({ success: false, message: "Failed to fetch menu" });
  }
});

// GET /api/menu/:id
router.get("/:id", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM menu WHERE id=?", [req.params.id]);
    if (!rows.length) return res.status(404).json({ success: false, message: "Not found" });
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to fetch item" });
  }
});

// POST /api/menu  — admin adds new item
router.post("/", async (req, res) => {
  try {
    const { category, name, price, description = "", img = "", available = 1 } = req.body;
    if (!category || !name || !price) {
      return res.status(400).json({ success: false, message: "category, name and price are required" });
    }
    const [result] = await pool.query(
      "INSERT INTO menu(category,name,price,description,img,available) VALUES(?,?,?,?,?,?)",
      [category, name, Number(price), description, img, available ? 1 : 0]
    );
    const [rows] = await pool.query("SELECT * FROM menu WHERE id=?", [result.insertId]);
    console.log(`✅ Menu item added: ${name}`);
    res.status(201).json({ success: true, data: rows[0] });
  } catch (err) {
    console.error("POST /api/menu:", err.message);
    res.status(500).json({ success: false, message: "Failed to add item" });
  }
});

// PUT /api/menu/:id  — admin edits item
router.put("/:id", async (req, res) => {
  try {
    const { category, name, price, description, img, available } = req.body;
    const [existing] = await pool.query("SELECT * FROM menu WHERE id=?", [req.params.id]);
    if (!existing.length) return res.status(404).json({ success: false, message: "Not found" });

    const cur = existing[0];
    await pool.query(
      "UPDATE menu SET category=?,name=?,price=?,description=?,img=?,available=? WHERE id=?",
      [
        category    ?? cur.category,
        name        ?? cur.name,
        price       !== undefined ? Number(price) : cur.price,
        description ?? cur.description,
        img         ?? cur.img,
        available   !== undefined ? (available ? 1 : 0) : cur.available,
        req.params.id,
      ]
    );
    const [rows] = await pool.query("SELECT * FROM menu WHERE id=?", [req.params.id]);
    console.log(`✏️  Menu item updated: ${rows[0].name}`);
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    console.error("PUT /api/menu/:id:", err.message);
    res.status(500).json({ success: false, message: "Failed to update item" });
  }
});

// PATCH /api/menu/:id/toggle  — admin toggles availability
router.patch("/:id/toggle", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT available FROM menu WHERE id=?", [req.params.id]);
    if (!rows.length) return res.status(404).json({ success: false, message: "Not found" });
    const newVal = rows[0].available ? 0 : 1;
    await pool.query("UPDATE menu SET available=? WHERE id=?", [newVal, req.params.id]);
    const [updated] = await pool.query("SELECT * FROM menu WHERE id=?", [req.params.id]);
    res.json({ success: true, data: updated[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to toggle item" });
  }
});

// DELETE /api/menu/:id  — admin deletes item
router.delete("/:id", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT id FROM menu WHERE id=?", [req.params.id]);
    if (!rows.length) return res.status(404).json({ success: false, message: "Not found" });
    await pool.query("DELETE FROM menu WHERE id=?", [req.params.id]);
    res.json({ success: true, message: "Item deleted" });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to delete item" });
  }
});

module.exports = router;
