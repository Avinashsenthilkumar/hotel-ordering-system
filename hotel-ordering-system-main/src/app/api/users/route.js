import { q, hashPin } from "@/lib/db";
import { route } from "@/lib/server";
import { readUser, readPin, dup } from "@/lib/users";

export const GET = route(["admin"], () =>
  q("SELECT id, username, name, role, active, default_pin FROM users ORDER BY active DESC, FIELD(role,'admin','cashier','sales','kitchen','monitor'), name"));
export const POST = route(["admin"], async ({ body }) => {
  await q("INSERT INTO users SET ?", [{ ...readUser(body), pin_hash: hashPin(readPin(body.pin)) }]).catch(dup);
});
