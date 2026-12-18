const express = require("express");
const router = express.Router();
const { pool } = require("../database");
require("dotenv").config();

// GET /api/auth/pins — admin only, returns all role pins
router.get("/pins", async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT role, pin FROM staff_pins ORDER BY role",
    );
    const pins = {};
    rows.forEach((r) => {
      pins[r.role] = r.pin;
    });
    res.json({ success: true, data: pins });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to fetch pins" });
  }
});

// POST /api/auth/pin — verify a pin for a role
router.post("/pin", async (req, res) => {
  const { role, pin } = req.body;
  if (!role || !pin)
    return res
      .status(400)
      .json({ success: false, message: "role and pin required" });

  try {
    // Admin pin still comes from env only (security)
    if (role === "admin") {
      const adminPin = process.env.ADMIN_PIN || "9999";
      if (pin !== adminPin)
        return res
          .status(401)
          .json({ success: false, message: "Incorrect PIN" });
      return res.json({ success: true, role });
    }

    // Other roles: check DB
    const [rows] = await pool.query(
      "SELECT pin FROM staff_pins WHERE role = ?",
      [role],
    );
    if (!rows.length)
      return res.status(400).json({ success: false, message: "Invalid role" });

    if (pin !== rows[0].pin)
      return res.status(401).json({ success: false, message: "Incorrect PIN" });

    res.json({ success: true, role });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// PATCH /api/auth/pins/:role — update a role's pin (admin action)
router.patch("/pins/:role", async (req, res) => {
  const { role } = req.params;
  const { pin, adminPin } = req.body;

  // Must provide admin PIN to change any staff PIN
  const correctAdmin = process.env.ADMIN_PIN || "9999";
  if (adminPin !== correctAdmin)
    return res.status(401).json({
      success: false,
      message: "Admin PIN required to change staff PINs",
    });

  if (!pin || pin.length < 4 || pin.length > 8 || !/^\d+$/.test(pin))
    return res
      .status(400)
      .json({ success: false, message: "PIN must be 4-8 digits" });

  const allowed = ["kitchen", "service", "display"];
  if (!allowed.includes(role))
    return res.status(400).json({
      success: false,
      message: "Can only change kitchen, service, or display PINs",
    });

  try {
    await pool.query(
      "INSERT INTO staff_pins(role, pin) VALUES(?, ?) ON DUPLICATE KEY UPDATE pin = ?",
      [role, pin, pin],
    );
    res.json({ success: true, message: `${role} PIN updated` });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to update PIN" });
  }
});

module.exports = router;
