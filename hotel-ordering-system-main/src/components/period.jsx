"use client";
import { istDay, addDays } from "@/lib/dates";

const LABELS = { today: "Today", yesterday: "Yesterday", week: "This week", month: "This month", last: "Last month", custom: "Custom dates" };
export function periodOf(k) {
  const t = istDay(), first = `${t.slice(0, 7)}-01`;
  const dow = (new Date(t).getUTCDay() + 6) % 7; // week starts on Monday
  const y = addDays(t, -1), endLast = addDays(first, -1);
  return { k, ...{
    today: { from: t, to: t }, yesterday: { from: y, to: y }, week: { from: addDays(t, -dow), to: t },
    month: { from: first, to: t }, last: { from: `${endLast.slice(0, 7)}-01`, to: endLast }, custom: { from: t, to: t },
  }[k] };
}
export function Period({ value, onChange }) {
  const put = (k) => (e) => {
    if (!e.target.value) return;
    const v = { ...value, [k]: e.target.value };
    if (v.from > v.to) v[k === "from" ? "to" : "from"] = e.target.value;
    onChange(v);
  };
  return (
    <div className="row no-print">
      <select aria-label="Period" value={value.k} onChange={(e) => onChange(e.target.value === "custom" ? { ...value, k: "custom" } : periodOf(e.target.value))}>
        {Object.entries(LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
      </select>
      {value.k === "custom" && <><input type="date" aria-label="From" value={value.from} max={istDay()} onChange={put("from")} /><input type="date" aria-label="To" value={value.to} max={istDay()} onChange={put("to")} /></>}
    </div>
  );
}
