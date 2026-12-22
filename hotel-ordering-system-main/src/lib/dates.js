// The restaurant runs on India time; the database stores UTC.
const IST = 330 * 60000;
export const istDay = (d = new Date()) => new Date(new Date(d).getTime() + IST).toISOString().slice(0, 10);
export const isDay = (s) =>
  /^\d{4}-\d{2}-\d{2}$/.test(s || "") && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;
export const isMonth = (s) => /^\d{4}-(0[1-9]|1[0-2])$/.test(s || "");
export const addDays = (day, n) => new Date(Date.parse(day) + n * 86400000).toISOString().slice(0, 10);
/** [start, end) in UTC for a range of India days, both ends included */
export const utcRange = (from, to) => [new Date(Date.parse(from) - IST), new Date(Date.parse(to) + 86400000 - IST)];
/** 2026-12-22 -> "26-27" */
export function financialYear(day = istDay()) {
  const [y, m] = day.split("-").map(Number);
  const s = m >= 4 ? y : y - 1;
  return `${String(s).slice(2)}-${String(s + 1).slice(2)}`;
}
