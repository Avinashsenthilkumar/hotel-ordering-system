"use client";
import { useState } from "react";
import { api, dateTime, MODE, rs, shortId } from "@/lib/client";
import { Boxes } from "./brand";
import { Empty, Loaded, Seg, Tag, useBusy, useLoad, useUI } from "./ui";
import { Period, periodOf } from "./period";

const paid = (o) => o.bill_status === "paid";
const FILTER = {
  all: () => true,
  paid,
  unpaid: (o) => !paid(o) && o.status !== "Cancelled" && !o.legacy,
  cancelled: (o) => o.status === "Cancelled",
};

/** One line per order. Paid orders leave Active Orders and are found here. */
export default function OrderHistory({ go, setOpenBill }) {
  const { run } = useUI();
  const [busy, lock] = useBusy();
  const [p, setP] = useState(() => periodOf("today"));
  const [show, setShow] = useState("all");
  const [find, setFind] = useState("");
  const [search, setSearch] = useState("");
  const list = useLoad(() => api(`/orders?scope=all&from=${p.from}&to=${p.to}&search=${encodeURIComponent(search)}`), [p.from, p.to, search], 10000);
  const open = (o) => { setOpenBill(o.bill_id); go("bills"); };
  const handOver = (o) => lock(async () => { await run(() => api(`/orders/${o.id}/action`, { action: "serve" }), `${shortId(o.id)} handed over`); await list.reload(); });
  return (
    <>
      <div className="head"><h1>All Orders</h1>
        <form className="row" onSubmit={(e) => { e.preventDefault(); setSearch(find); }}><input type="search" aria-label="Search orders" placeholder="Order, table, name, phone" value={find} onChange={(e) => { setFind(e.target.value); if (!e.target.value) setSearch(""); }} /><button className="b">Search</button></form>
        <Period value={p} onChange={setP} /></div>
      <Loaded state={list}>{(all) => {
        const n = (k) => all.filter(FILTER[k]).length;
        const rows = all.filter(FILTER[show]);
        const sum = all.filter(paid).reduce((s, o) => s + o.total, 0);
        return <>
          <Boxes items={[["Total Orders", all.length, "plain"], ["Paid", n("paid"), "green"], ["Not Paid", n("unpaid"), "orange"], ["Cancelled", n("cancelled"), "red"]]} />
          <div className="row" style={{ marginBottom: 16 }}><Seg label="Show" value={show} onChange={setShow} options={[["all", "All"], ["paid", "Paid"], ["unpaid", "Not paid"], ["cancelled", "Cancelled"]]} />
            <span className="mute sp">Paid orders, before discount: <b>{rs(sum)}</b></span></div>
          {rows.length ? <div className="panel flush"><table className="t hist">
            <thead><tr><th>Order</th><th>Type</th><th>Table</th><th>Customer</th><th>Items</th><th>Kitchen</th><th>Payment</th><th>Bill</th><th className="num">Total</th><th>Taken by</th><th>Ordered</th><th>Paid at</th></tr></thead>
            <tbody>{rows.map((o) => <tr key={o.id}>
              <td><span className="oid">{o.id}</span></td><td>{MODE[o.mode]}</td><td><b>{o.table_no || "–"}</b></td>
              <td>{o.customer === `Table ${o.table_no}` ? "Walk-in" : o.customer}{o.phone && <div className="mute">{o.phone}</div>}</td>
              <td className="its">{o.items.map((i) => `${i.qty}× ${i.name}`).join(", ")}</td>
              <td><Tag s={o.status} />{paid(o) && o.status === "Ready" && <button className="b sm go" disabled={busy} style={{ marginTop: 6 }} onClick={() => handOver(o)}>Handed over</button>}</td>
              <td>{o.bill_status ? <Tag s={o.bill_status} /> : o.status === "Cancelled" || o.legacy ? "–" : <span className="tag t-grey">No bill yet</span>}{paid(o) && o.paid_by && <div className="mute">{o.paid_by}</div>}</td>
              <td>{o.bill_no ? <button className="link" onClick={() => open(o)}>{o.bill_no}</button> : "–"}</td>
              <td className="num oid">{rs(o.total)}</td><td>{o.staff_name || "Guest"}</td><td>{dateTime(o.created_at)}</td><td>{paid(o) ? dateTime(o.paid_at) : "–"}</td></tr>)}</tbody>
          </table>{all.length === 500 && <p className="mute" style={{ padding: 12 }}>Showing the latest 500. Choose a shorter period to see the rest.</p>}</div> : <Empty title="No orders found" />}
        </>;
      }}</Loaded>
    </>
  );
}
