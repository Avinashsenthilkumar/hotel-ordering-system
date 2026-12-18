require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const { initDB } = require("./database");

const menuRoutes = require("./routes/menu");
const orderRoutes = require("./routes/orders");
const authRoutes = require("./routes/auth");
const tableRoutes = require("./routes/Tables");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: [
      "http://localhost:3000",
      "http://127.0.0.1:3000",
      // Live frontend URL(s), comma-separated, e.g. https://hotel-ordering-system.vercel.app
      ...(process.env.CORS_ORIGIN || "").split(",").map((o) => o.trim()).filter(Boolean),
    ],
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type"],
  }),
);
app.use(express.json());
app.use((req, _, next) => {
  console.log(`${new Date().toLocaleTimeString()}  ${req.method}  ${req.path}`);
  next();
});

app.use("/api/menu", menuRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/tables", tableRoutes);
app.get("/api/health", (_, res) =>
  res.json({
    success: true,
    message: "API running",
    time: new Date().toISOString(),
  }),
);

// Serve React build in production
const buildPath = path.join(__dirname, "../frontend/build");
app.use(express.static(buildPath));
app.get("*", (_, res) => {
  res.sendFile(path.join(buildPath, "index.html"), (err) => {
    if (err) res.send("Backend running. Start React dev server on :3000");
  });
});

async function start() {
  try {
    await initDB();
    app.listen(PORT, () => {
      console.log("");
      console.log("🏨  The Grand Thanjavur v2 — Hotel Ordering");
      console.log(`🚀  Backend  → http://localhost:${PORT}`);
      console.log(`📡  API      → http://localhost:${PORT}/api`);
      console.log(
        `🗄️  Database → MySQL (${process.env.DB_NAME || "hotel_ordering"})`,
      );
      console.log("");
      console.log("📱  Guest QR URLs (T01 → T20):");
      for (let i = 1; i <= 20; i++) {
        const t = `T${String(i).padStart(2, "0")}`;
        console.log(`    http://localhost:3000/table/${t}   → Table ${i}`);
      }
      console.log("");
      console.log("👨‍💼  Staff URL:  http://localhost:3000/staff");
      console.log("");
    });
  } catch (err) {
    console.error("❌ Failed to start:", err.message);
    console.error(
      "👉 Check backend/.env — DB_PASSWORD must match your MySQL password",
    );
    process.exit(1);
  }
}

start();
