"use client";
import { api, MODE, rs } from "@/lib/client";
import { addDays, istDay } from "@/lib/dates";
import { longDay } from "./clock";
import { Loaded, useLoad } from "./ui";
import { Stat, Table } from "./reports";

/** rows: [label, value, isNow] */
const Bars = ({ title, rows, fmt = (v) => v, foot }) => {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return <section className="panel"><h2>{title}</h2><div className="bars" role="img" aria-label={rows.map(([l, v]) => `${l}: ${fmt(v)}`).join(", ")}>
    {rows.map(([l, v, now]) => <div key={l} className={now ? "now" : ""}>{v > 0 && <em>{fmt(v)}</em>}<i className={v ? "" : "z"} style={{ height: `${(v / max) * 74}%` }} /><span>{l}</span></div>)}</div>
    {foot && <p style={{ fontSize: 12, color: "#C4A882", textAlign: "center", marginTop: 8 }}>{foot}</p>}</section>;
};
const short = (v) => (v >= 100000 ? `${(v / 100000).toFixed(1)}L` : v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v);
const COLORS = ["#E8541A", "#1565C0", "#1A8F6B", "#6B3FA0", "#D4841A", "#C62828"];
const MC = { dining: "#E8541A", parcel: "#6B3FA0", bulk: "#D4841A" };

export default function Dashboard({ live }) {
  const today = istDay();
  const s = useLoad(async () => {
    const [day, week, tables] = await Promise.all([api(`/reports?from=${today}`), api(`/reports?from=${addDays(today, -6)}&to=${today}`), api("/tables")]);
    return { day, week, tables };
  }, [today], 30000);
  return (
    <Loaded state={s}>{({ day, week, tables }) => {
      const active = (live.data || []).length;
      const h = Number(new Date().toLocaleString("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", hour12: false }));
      const mode = (m) => day.byMode.find((x) => x.mode === m)?.bills || 0;
      const top = day.topItems.slice(0, 6);
      return <>
        <div className="head"><h2>Today&apos;s Summary</h2><span className="mute" style={{ fontSize: 14, fontWeight: 500 }}>{longDay(new Date())}</span></div>
        <div className="stats">
          <Stat c="orange" label="Revenue today" value={rs(day.sales.total)} sub={`${day.sales.bills} bills`} />
          <Stat c="blue" label="Active right now" value={active} sub="live orders" />
          <Stat c="purple" label="Avg bill value" value={rs(day.sales.bills ? Math.round(day.sales.total / day.sales.bills) : 0)} sub="per bill today" />
          <Stat c="green" label="Tables occupied" value={tables.filter((t) => t.status === "occupied").length} sub={`of ${tables.length} tables`} />
          <Stat c="red" label="Waiting for payment" value={rs(day.unpaid.due)} sub={`${day.unpaid.bills} bills`} />
          <Stat c="plain" label="GST today" value={rs(day.sales.gst)} sub="on today's bills" />
          <Stat c="gold" label="Expenses & staff" value={rs(day.expenses + day.staff)} sub="paid out today" />
          <Stat c="green" label="Cash balance" value={rs(day.money[0].net)} sub="cash in minus cash out" />
        </div>
        <div className="grid2">
          <section className="panel"><h2>Top Items Today</h2>{top.length ? top.map((m, i) => <div className="top-i" key={m.name}><p><i style={{ background: COLORS[i] }}>{i + 1}</i>{m.name}<b style={{ color: COLORS[i] }}>{m.qty} sold</b></p><div><div style={{ width: `${(m.qty / top[0].qty) * 100}%`, background: COLORS[i] }} /></div></div>) : <p className="empty">No bills yet today</p>}</section>
          <Bars title="Bills by Hour" foot="Orange = current hour" rows={Array.from({ length: 15 }, (_, i) => [String(8 + i), day.hours.find((x) => x.hour === 8 + i)?.bills || 0, h === 8 + i])} />
          <Bars title="Sales, Last 7 Days (₹)" fmt={short} rows={week.days.map((d) => [new Date(d.day).toLocaleDateString("en-IN", { weekday: "short", timeZone: "UTC" }), d.sales, d.day === today])} />
          <Table title="Orders by Staff Today" head={["Name", "Orders", "Before GST"]} rows={day.byStaff.map((m) => [m.name, m.orders, rs(m.total)])} empty="No bills yet today" />
        </div>
        <section className="panel"><h2>Order Type Split, Today</h2>{day.sales.bills ? <>
          <div className="split">{Object.keys(MODE).filter(mode).map((m) => <div key={m} style={{ flex: mode(m), background: MC[m] }}>{MODE[m]} {Math.round((mode(m) / day.sales.bills) * 100)}%</div>)}</div>
          <div className="legend">{Object.keys(MODE).map((m) => <span key={m}><i style={{ background: MC[m] }} />{MODE[m]}: <strong>{mode(m)} bills</strong></span>)}</div></> : <p className="empty">No bills today</p>}</section>
      </>;
    }}</Loaded>
  );
}
