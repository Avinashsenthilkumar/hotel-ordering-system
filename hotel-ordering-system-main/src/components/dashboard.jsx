"use client";
import { api, rs } from "@/lib/client";
import { addDays, istDay } from "@/lib/dates";
import { Loaded, useLoad } from "./ui";
import { Stat, Table } from "./reports";

const Bars = ({ title, rows, fmt = (v) => v }) => {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return <section className="panel"><h2>{title}</h2><div className="bars" role="img" aria-label={rows.map(([l, v]) => `${l}: ${fmt(v)}`).join(", ")}>
    {rows.map(([l, v]) => <div key={l}>{v > 0 && <span>{fmt(v)}</span>}<i style={{ height: `${(v / max) * 72}%` }} /><span>{l}</span></div>)}</div></section>;
};
const short = (v) => (v >= 100000 ? `${(v / 100000).toFixed(1)}L` : v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v);

export default function Dashboard({ live, go }) {
  const today = istDay();
  const s = useLoad(async () => {
    const [day, week, tables] = await Promise.all([api(`/reports?from=${today}`), api(`/reports?from=${addDays(today, -6)}&to=${today}`), api("/tables")]);
    return { day, week, tables };
  }, [today], 30000);
  return (
    <>
      <div className="head"><h1>Today</h1><button className="b" onClick={() => go("reports")}>All reports</button></div>
      <Loaded state={s}>{({ day, week, tables }) => {
        const cooking = (live.data || []).filter((o) => o.status === "Preparing").length;
        const hours = [...day.hours].sort((a, b) => a.hour - b.hour);
        const lo = Math.min(9, hours[0]?.hour ?? 9), hi = Math.max(22, hours.at(-1)?.hour ?? 22);
        return <>
          <div className="stats">
            <Stat label="Sales today" value={rs(day.sales.total)} sub={`${day.sales.bills} bills`} />
            <Stat label="Average bill" value={rs(day.sales.bills ? Math.round(day.sales.total / day.sales.bills) : 0)} />
            <Stat label="Expenses and staff" value={rs(day.expenses + day.staff)} />
            <Stat label="Cash balance today" value={rs(day.money[0].net)} sub="Cash received minus cash paid out" />
            <Stat label="Waiting for payment" value={rs(day.unpaid.due)} sub={`${day.unpaid.bills} bills`} />
            <Stat label="Tables occupied" value={`${tables.filter((t) => t.status === "occupied").length} of ${tables.length}`} sub={`${cooking} orders in kitchen`} />
          </div>
          <div className="grid2">
            <Bars title="Sales, last 7 days (₹)" fmt={short} rows={week.days.map((d) => [new Date(d.day).toLocaleDateString("en-IN", { weekday: "short", timeZone: "UTC" }), d.sales])} />
            <Bars title="Bills by hour today" rows={Array.from({ length: hi - lo + 1 }, (_, i) => [String(lo + i), hours.find((h) => h.hour === lo + i)?.bills || 0])} />
            <Table title="Top items today" head={["Item", "Qty", "Amount"]} rows={day.topItems.slice(0, 6).map((m) => [m.name, m.qty, rs(m.total)])} empty="No bills yet today" />
            <Table title="Orders by staff today" head={["Name", "Orders", "Before GST"]} rows={day.byStaff.map((m) => [m.name, m.orders, rs(m.total)])} empty="No bills yet today" />
          </div>
        </>;
      }}</Loaded>
    </>
  );
}
