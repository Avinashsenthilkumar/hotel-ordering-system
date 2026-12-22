import { q, one, hashPin } from "@/lib/db";
import { route, fail, startSession } from "@/lib/server";
import { readUser, readPin, dup } from "@/lib/users";

export const PUT = route(["admin"], async ({ req, params, body, user }) => {
  const cur = await one("SELECT * FROM users WHERE id=?", [params.id]);
  if (!cur) fail("User not found", 404);
  const next = readUser({ ...cur, ...body });
  if (cur.id === user.id && (next.role !== "admin" || !next.active)) fail("You cannot remove your own admin access");
  if (body.pin) Object.assign(next, { pin_hash: hashPin(readPin(body.pin)), default_pin: 0, failed: 0, locked_until: null });
  // A new PIN, role or switched-off login ends that person's open sessions
  if (body.pin || next.role !== cur.role || !next.active) next.session_version = cur.session_version + 1;
  await q("UPDATE users SET ? WHERE id=?", [next, cur.id]).catch(dup);
  if (cur.id === user.id && next.session_version) await startSession({ id: cur.id, role: next.role, session_version: next.session_version }, req);
});
