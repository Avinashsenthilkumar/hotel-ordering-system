import { q, one } from "@/lib/db";
import { route, fail, checkPin, startSession } from "@/lib/server";
import { ROLES } from "@/lib/users";

/** Role + PIN. Each person has their own PIN, so the PIN also tells who it is. */
export const POST = route("public", async ({ req, body }) => {
  const { role } = body;
  const pin = String(body.pin || "");
  if (!ROLES.includes(role) || !pin) fail("Enter your PIN");
  const users = await q("SELECT * FROM users WHERE role=? AND active=1 ORDER BY id", [role]);
  if (users.some((u) => u.locked_until && u.locked_until > new Date())) fail("Too many wrong PINs. Wait 5 minutes and try again.", 429);
  // Count the attempt before checking it, so parallel guesses cannot slip past the limit
  await q("UPDATE users SET failed=failed+1 WHERE role=?", [role]);
  const { n } = await one("SELECT MAX(failed) AS n FROM users WHERE role=? AND active=1", [role]);
  const u = n > 5 ? null : users.find((x) => checkPin(pin, x.pin_hash));
  if (!u) {
    if (n >= 5) await q("UPDATE users SET failed=0, locked_until=NOW() + INTERVAL 5 MINUTE WHERE role=?", [role]);
    fail("Incorrect PIN", 401);
  }
  await q("UPDATE users SET failed=0, locked_until=NULL WHERE role=?", [role]);
  await startSession(u, req);
  return { name: u.name, role: u.role };
});
