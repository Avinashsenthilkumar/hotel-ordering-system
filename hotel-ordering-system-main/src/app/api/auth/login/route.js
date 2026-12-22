import { q, one } from "@/lib/db";
import { route, fail, checkPin, startSession } from "@/lib/server";

export const POST = route("public", async ({ req, body }) => {
  const username = String(body.username || "").trim().toLowerCase();
  const pin = String(body.pin || "");
  if (!username || !pin) fail("Enter your username and PIN");
  const u = await one("SELECT * FROM users WHERE username=? AND active=1", [username]);
  if (!u) fail("Wrong username or PIN", 401);
  if (u.locked_until && u.locked_until > new Date()) fail("Too many wrong PINs. Wait 5 minutes and try again.", 429);
  // Count the attempt before checking it, so parallel guesses cannot slip past the limit
  await q("UPDATE users SET failed=failed+1 WHERE id=?", [u.id]);
  const { failed } = await one("SELECT failed FROM users WHERE id=?", [u.id]);
  if (failed > 5 || !checkPin(pin, u.pin_hash)) {
    if (failed >= 5) await q("UPDATE users SET failed=0, locked_until=NOW() + INTERVAL 5 MINUTE WHERE id=?", [u.id]);
    fail("Wrong username or PIN", 401);
  }
  await q("UPDATE users SET failed=0, locked_until=NULL WHERE id=?", [u.id]);
  await startSession(u, req);
  return { name: u.name, role: u.role };
});
