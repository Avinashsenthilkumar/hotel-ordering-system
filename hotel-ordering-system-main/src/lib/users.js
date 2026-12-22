import { text, fail } from "./server";
export const ROLES = ["admin", "cashier", "sales", "kitchen", "monitor"];
export const readPin = (p) => (/^\d{4,8}$/.test(String(p || "")) ? String(p) : fail("PIN must be 4 to 8 digits"));
export function readUser(b) {
  const username = text(b.username, 40, "Username", true).toLowerCase();
  if (!/^[a-z0-9._-]+$/.test(username)) fail("Username can have only letters, numbers, dot, - and _");
  if (!ROLES.includes(b.role)) fail("Choose a role");
  return { username, name: text(b.name, 100, "Name", true), role: b.role, active: b.active === false || b.active === 0 ? 0 : 1 };
}
export const dup = (e) => (e.code === "ER_DUP_ENTRY" ? fail("That username is already taken", 409) : Promise.reject(e));
