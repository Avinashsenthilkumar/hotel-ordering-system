// Live: set REACT_APP_API_URL on Vercel (e.g. https://your-backend.onrender.com/api)
// Local: falls back to /api, which the CRA "proxy" sends to localhost:5000
const BASE = process.env.REACT_APP_API_URL || "/api";

async function request(method, path, body = null) {
  const opts = { method, headers: { "Content-Type": "application/json" } };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(`${BASE}${path}`, opts);
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(data.message || "API error");
  return data.data;
}

// ── AUTH ─────────────────────────────────────────────────────────────────────
export const verifyPin = (role, pin) =>
  request("POST", "/auth/pin", { role, pin });

// ── MENU ─────────────────────────────────────────────────────────────────────
export const getMenu = (all = false) =>
  request("GET", `/menu${all ? "?all=true" : ""}`);
export const addMenuItem = (data) => request("POST", "/menu", data);
export const updateMenuItem = (id, data) => request("PUT", `/menu/${id}`, data);
export const toggleMenuItem = (id) => request("PATCH", `/menu/${id}/toggle`);
export const deleteMenuItem = (id) => request("DELETE", `/menu/${id}`);

// ── ORDERS ────────────────────────────────────────────────────────────────────
export const getAllOrders = (filters = {}) => {
  const q = new URLSearchParams(filters).toString();
  return request("GET", `/orders${q ? "?" + q : ""}`);
};
export const getOrder = (id) => request("GET", `/orders/${id}`);
export const placeOrder = (data) => request("POST", "/orders", data);
export const updateOrderStatus = (id, status) =>
  request("PATCH", `/orders/${id}/status`, { status });

// ── TABLES ────────────────────────────────────────────────────────────────────
export const getAllTables = () => request("GET", "/tables");
export const occupyTable = (tableNo, guest_name, guest_phone) =>
  request("PATCH", `/tables/${tableNo}/occupy`, { guest_name, guest_phone });
export const freeTable = (tableNo) =>
  request("PATCH", `/tables/${tableNo}/free`, {});

// ── PINS ──────────────────────────────────────────────────────────────────────
export const getAllPins = () => request("GET", "/auth/pins");
export const updatePin = (role, pin, adminPin) =>
  request("PATCH", `/auth/pins/${role}`, { pin, adminPin });
