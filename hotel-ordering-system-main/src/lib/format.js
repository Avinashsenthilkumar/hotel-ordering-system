/* ── formatting ── */
export const rs = (n) => `${n < 0 ? "-" : ""}₹${Math.abs(Number(n) || 0).toLocaleString("en-IN")}`;
const TZ = { timeZone: "Asia/Kolkata" };
export const time = (d) => (d ? new Date(d).toLocaleTimeString("en-IN", { ...TZ, hour: "2-digit", minute: "2-digit" }) : "");
export const dateTime = (d) =>
  d ? new Date(d).toLocaleString("en-IN", { ...TZ, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "";
export const dayLabel = (d) => new Date(d).toLocaleDateString("en-IN", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" });
export const MODE = { dining: "Dine-in", parcel: "Parcel", bulk: "Bulk" };
export const place = (o) => (o.mode === "dining" ? `Table ${o.table_no}` : MODE[o.mode]);
export const shortId = (id) => id.replace("ORD-", "#");
/** This many plates or fewer counts as low */
export const LOW_STOCK = 5;
/** Food stock is hidden for now. Change to true to bring back the Food Stock tabs, "3 left" and "Sold out". */
export const FOOD_STOCK = false;
