import crypto from "crypto";
import { q, hashPin } from "@/lib/db";
import { route } from "@/lib/server";
import { readUser, readPin, pinFree } from "@/lib/users";

export const GET = route(["admin"], () =>
  q("SELECT id, name, role, active, default_pin FROM users ORDER BY active DESC, FIELD(role,'admin','cashier','sales','kitchen','monitor'), name"));
export const POST = route(["admin"], async ({ body }) => {
  const u = readUser(body), pin = readPin(body.pin);
  await pinFree(pin, u.role);
  await q("INSERT INTO users SET ?", [{ ...u, username: `u-${crypto.randomUUID()}`, pin_hash: hashPin(pin) }]);
});
