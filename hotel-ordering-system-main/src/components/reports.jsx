"use client";
import { useState } from "react";
import { api, dayLabel, MODE, rs } from "@/lib/client";
import { Loaded, useLoad } from "./ui";
import { Period, periodOf } from "./period";

const Table = ({ title, head, rows, empty = "Nothing in this period" }) => (
  <section className="panel scroll"><h2>{title}</h2>{rows.length ? <table className="t"><thead><tr>{head.map((h, i) => <th key={h} className={i ? "num" : ""}>{h}</th>)}</tr></thead>
    <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className={j ? "num" : ""}>{c}</td>)}</tr>)}</tbody></table> : <p className="mute">{empty}</p>}</section>
);
const Stat = ({ label, value, sub, cls, c = "plain" }) => <div className={`stat c-${c}`}><span>{label}</span><b className={cls}>{value}</b>{sub && <small>{sub}</small>}</div>;
export { Stat, Table };

function csv(r) {
  const cell = (v) => { let s = String(v ?? ""); if (/^[=+@-]/.test(s) && Number.isNaN(Number(s))) s = `'${s}`; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const rows = [
    ["Report", r.from, r.to], [], ["Bills", r.sales.bills], ["Sales before GST", r.sales.sub - r.sales.discount], ["Discount", r.sales.discount], ["GST", r.sales.gst], ["Total sales", r.sales.total],
    ["Expenses", r.expenses], ["Salary and advances", r.staff], [], ["Payment method", "Received", "Expenses", "Salary and advances", "Net"],
    ...r.money.map((m) => [m.method, m.in, m.expenses, m.staff, m.net]), [], ["Day", "Bills", "Sales", "Expenses", "Salary and advances"],
    ...r.days.map((d) => [d.day, d.bills, d.sales, d.expenses, d.staff]), [], ["Expense type", "Amount"], ...r.expenseTypes.map((x) => [x.type, x.total]),
    [], ["Item", "Qty", "Amount"], ...r.topItems.map((x) => [x.name, x.qty, x.total]), [], ["Staff", "Orders", "Amount before GST"], ...r.byStaff.map((x) => [x.name, x.orders, x.total]),
  ];
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff" + rows.map((x) => x.map(cell).join(",")).join("\r\n")], { type: "text/csv" }));
  a.download = `report_${r.from}_to_${r.to}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

export default function Reports() {
  const [p, setP] = useState(() => periodOf("today"));
  const rep = useLoad(() => api(`/reports?from=${p.from}&to=${p.to}`), [p.from, p.to]);
  return (
    <>
      <div className="head"><h1>Report: {dayLabel(p.from)}{p.from !== p.to && ` to ${dayLabel(p.to)}`}</h1><Period value={p} onChange={setP} />
        <button className="b no-print" disabled={!rep.data} onClick={() => csv(rep.data)}>Download for Excel</button><button className="b no-print" onClick={() => window.print()}>Print</button></div>
      <Loaded state={rep}>{(r) => {
        const profit = r.sales.sub - r.sales.discount - r.expenses - r.staff;
        return <>
          <div className="stats">
            <Stat c="orange" label="Total sales" value={rs(r.sales.total)} sub={`${r.sales.bills} bills, GST ${rs(r.sales.gst)}`} />
            <Stat c="green" label="Money received" value={rs(r.collected)} sub="After refunds, with advances" />
            <Stat c="gold" label="Expenses" value={rs(r.expenses)} />
            <Stat c="purple" label="Salary and advances" value={rs(r.staff)} />
            <Stat c={profit < 0 ? "red" : "blue"} label="Sales minus costs" value={rs(profit)} sub="Without GST" />
          </div>
          <div className="grid2">
            <Table title="Money in and out" head={["Method", "Received", "Expenses", "Staff", "Net"]} rows={r.money.map((m) => [m.method, rs(m.in), rs(m.expenses), rs(m.staff), <b key="n">{rs(m.net)}</b>])} />
            <Table title="Sales by order type" head={["Type", "Bills", "Sales"]} rows={r.byMode.map((m) => [MODE[m.mode], m.bills, rs(m.total)])} />
            <Table title="Expenses by type" head={["Type", "Amount"]} rows={r.expenseTypes.map((m) => [m.type, rs(m.total)])} />
            <Table title="Items sold" head={["Item", "Qty", "Amount"]} rows={r.topItems.map((m) => [m.name, m.qty, rs(m.total)])} />
            <Table title="Orders by staff" head={["Name", "Orders", "Before GST"]} rows={r.byStaff.map((m) => [m.name, m.orders, rs(m.total)])} />
          </div>
          {r.days.length > 1 && <Table title="Day by day" head={["Day", "Bills", "Sales", "Expenses", "Staff"]} rows={r.days.map((d) => [dayLabel(d.day), d.bills, rs(d.sales), rs(d.expenses), rs(d.staff)])} />}
        </>;
      }}</Loaded>
    </>
  );
}
