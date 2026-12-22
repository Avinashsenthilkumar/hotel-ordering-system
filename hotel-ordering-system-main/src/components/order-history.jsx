"use client";
import { useState } from "react";
import { api, dateTime, place, rs } from "@/lib/client";
import { Boxes } from "./brand";
import { Empty, Loaded, Tag, useLoad } from "./ui";
import { Period, periodOf } from "./period";

export default function OrderHistory() {
  const [p, setP] = useState(() => periodOf("today"));
  const [find, setFind] = useState("");
  const [search, setSearch] = useState("");
  const list = useLoad(() => api(`/orders?scope=all&from=${p.from}&to=${p.to}&search=${encodeURIComponent(search)}`), [p.from, p.to, search]);
  return (
    <>
      <div className="head"><h1>All orders</h1>
        <form className="row" onSubmit={(e) => { e.preventDefault(); setSearch(find); }}><input type="search" aria-label="Search orders" placeholder="Order, table, name, phone" value={find} onChange={(e) => setFind(e.target.value)} /><button className="b">Search</button></form>
        <Period value={p} onChange={setP} /></div>
      <Loaded state={list}>{(rows) => <><Boxes items={[["Total", rows.length, "plain"], ["Active", rows.filter((o) => ["Draft", "Order Received", "Preparing", "Ready"].includes(o.status)).length, "orange"], ["Ready", rows.filter((o) => o.status === "Ready").length, "green"], ["Served", rows.filter((o) => o.status === "Collected").length, "plain"], ["Cancelled", rows.filter((o) => o.status === "Cancelled").length, "red"]]} />{rows.length ? <div className="panel flush"><table className="t">
        <thead><tr><th>Order</th><th>For</th><th>Customer</th><th>Items</th><th>Status</th><th>Bill</th><th className="num">Total</th><th>Taken by</th><th>Time</th></tr></thead>
        <tbody>{rows.map((o) => <tr key={o.id}><td><span className="oid">{o.id}</span></td><td>{place(o)}</td><td>{o.customer}{o.phone && <div className="mute">{o.phone}</div>}</td><td style={{ minWidth: 200 }}>{o.items.map((i) => `${i.qty}× ${i.name}`).join(", ")}</td><td><Tag s={o.status} /></td><td>{o.bill_no}</td><td className="num oid">{rs(o.total)}</td><td>{o.staff_name || "Guest"}</td><td>{dateTime(o.created_at)}</td></tr>)}</tbody>
      </table>{rows.length === 500 && <p className="mute">Showing the latest 500. Choose a shorter period to see the rest.</p>}</div> : <Empty title="No orders found" />}</>}</Loaded>
    </>
  );
}
