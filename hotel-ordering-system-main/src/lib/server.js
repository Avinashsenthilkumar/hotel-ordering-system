import crypto from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ready, q, one } from "./db";

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
export const fail = (message, status = 400) => {
  throw new HttpError(status, message);
};

const COOKIE = "hos_session";
// Kitchen screens and the wall TV stay logged in for 30 days, counter logins for one long shift
const hours = (role) => (role === "kitchen" || role === "monitor" ? 720 : 16);

/* ── settings ── */
export async function getSettings() {
  await ready();
  const out = {};
  for (const r of await q("SELECT k, v FROM settings WHERE k <> 'session_secret'")) out[r.k] = r.v;
  out.gst_percent = Number(out.gst_percent);
  out.expense_types = out.expense_types.split(",").map((s) => s.trim()).filter(Boolean);
  return out;
}

/* ── sessions ── */
let secret;
async function getSecret() {
  secret ||= process.env.SESSION_SECRET || (await one("SELECT v FROM settings WHERE k='session_secret'")).v;
  return secret;
}
const sign = async (s) => crypto.createHmac("sha256", await getSecret()).update(s).digest("base64url");

export function checkPin(pin, hash) {
  const [salt, key] = hash.split(":");
  const got = crypto.scryptSync(String(pin), salt, 32);
  return crypto.timingSafeEqual(got, Buffer.from(key, "hex"));
}

export async function startSession(user, req) {
  const body = Buffer.from(
    JSON.stringify({ id: user.id, v: user.session_version, exp: Date.now() + hours(user.role) * 3600000 }),
  ).toString("base64url");
  const https = (req.headers.get("x-forwarded-proto") || new URL(req.url).protocol).startsWith("https");
  (await cookies()).set(COOKIE, `${body}.${await sign(body)}`, {
    httpOnly: true, sameSite: "lax", secure: https, path: "/",
    maxAge: hours(user.role) * 3600,
  });
}
export const endSession = async () => (await cookies()).delete(COOKIE);

export async function getUser() {
  await ready();
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const [body, mac] = raw.split(".");
  const want = Buffer.from(await sign(body));
  const got = Buffer.from(mac || "");
  if (want.length !== got.length || !crypto.timingSafeEqual(want, got)) return null;
  const s = JSON.parse(Buffer.from(body, "base64url").toString());
  if (s.exp < Date.now()) return null;
  const u = await one("SELECT id, username, name, role, session_version, active FROM users WHERE id=?", [s.id]);
  if (!u || !u.active || u.session_version !== s.v) return null;
  return { id: u.id, username: u.username, name: u.name, role: u.role };
}

/**
 * Wrap a route handler. roles: "public", "staff" (any login) or a list. Admin always passes.
 */
export function route(roles, fn) {
  return async (req, ctx) => {
    try {
      await ready();
      const user = await getUser();
      if (roles !== "public") {
        if (!user) fail("Please log in again", 401);
        if (Array.isArray(roles) && user.role !== "admin" && !roles.includes(user.role))
          fail("Your login does not have access to this", 403);
      }
      const params = (await ctx?.params) || {};
      const query = Object.fromEntries(new URL(req.url).searchParams);
      const body = req.method === "GET" ? {} : (await req.json().catch(() => null)) || {};
      const data = await fn({ req, user, params, query, body });
      return NextResponse.json({ success: true, data: data ?? null });
    } catch (e) {
      if (e instanceof HttpError) return NextResponse.json({ success: false, message: e.message }, { status: e.status });
      console.error(req.method, req.url, e);
      return NextResponse.json({ success: false, message: "Something went wrong. Please try again." }, { status: 500 });
    }
  };
}

/* ── input checks ── */
export const text = (v, max, label, required = false) => {
  const s = String(v ?? "").trim();
  if (required && !s) fail(`${label} is required`);
  if (s.length > max) fail(`${label} is too long (max ${max} characters)`);
  return s;
};
export const int = (v, label, min = 1, max = 10000000) => {
  const n = Number(v);
  if (v === "" || v == null || !Number.isInteger(n) || n < min || n > max)
    fail(`${label} must be a whole number${min > 0 ? ` of ${min} or more` : ""}`);
  return n;
};
export const METHODS = ["Cash", "UPI", "Card"];
export const method = (v) => (METHODS.includes(v) ? v : fail("Choose Cash, UPI or Card"));
export const phone = (v, required = false) => {
  const s = String(v ?? "").trim();
  if (!s && !required) return "";
  return /^\d{10}$/.test(s) ? s : fail("Enter a valid 10-digit phone number");
};
