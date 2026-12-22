import { q } from "@/lib/db";
import { route, getSettings, fail, text } from "@/lib/server";

export const GET = route("staff", () => getSettings());
export const PATCH = route(["admin"], async ({ body }) => {
  const out = {
    hotel_name: text(body.hotel_name, 80, "Hotel name", true),
    tagline: text(body.tagline, 100, "Tagline"),
    address: text(body.address, 250, "Address"),
    phone: text(body.phone, 40, "Phone"),
    gstin: text(body.gstin, 15, "GSTIN").toUpperCase(),
    logo_url: text(body.logo_url, 500, "Logo link"),
    bill_footer: text(body.bill_footer, 200, "Bill footer"),
    gst_percent: String(body.gst_percent ?? "").trim(),
    expense_types: [...new Set(String(body.expense_types).split(",").map((s) => s.trim()).filter(Boolean))].join(", "),
  };
  const g = Number(out.gst_percent);
  if (out.gst_percent === "" || !(g >= 0 && g <= 40)) fail("GST must be between 0 and 40");
  if (out.logo_url && !/^https?:\/\//.test(out.logo_url)) fail("Logo link must start with https://");
  if (!out.expense_types) fail("Keep at least one expense type");
  if (out.expense_types.split(", ").some((s) => s.length > 50)) fail("Expense type is too long (max 50 characters)");
  for (const [k, v] of Object.entries(out)) await q("UPDATE settings SET v=? WHERE k=?", [v, k]);
  return getSettings();
});
