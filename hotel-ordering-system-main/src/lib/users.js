import { q } from "./db";
import { text, fail, checkPin } from "./server";

export const ROLES = ["admin", "cashier", "sales", "kitchen", "monitor"];
export const readPin = (p) => (/^\d{4,8}$/.test(String(p || "")) ? String(p) : fail("PIN must be 4 to 8 digits"));
export function readUser(b) {
  if (!ROLES.includes(b.role)) fail("Choose a role");
  return { name: text(b.name, 100, "Name", true), role: b.role, active: b.active === false || b.active === 0 ? 0 : 1 };
}
/** Two people in one role cannot share a PIN, or the app could not tell who logged in. */
export async function pinFree(pin, role, exceptId = 0) {
  const others = await q("SELECT pin_hash FROM users WHERE role=? AND active=1 AND id<>?", [role, exceptId]);
  if (others.some((o) => checkPin(pin, o.pin_hash))) fail("Another login in this role already uses that PIN. Choose a different one.", 409);
}
