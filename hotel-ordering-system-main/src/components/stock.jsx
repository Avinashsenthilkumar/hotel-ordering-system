"use client";
import { useState } from "react";
import { api, LOW_STOCK } from "@/lib/client";
import { Boxes, Pic } from "./brand";
import { Empty, Loaded, Seg, useLoad, useUI } from "./ui";

const state = (m) => (m.stock == null ? "none" : m.stock === 0 ? "out" : m.stock <= LOW_STOCK ? "low" : "ok");
const TAG = { none: ["No limit", "t-grey"], out: ["Sold out", "t-red"], low: ["Low", "t-amber"], ok: ["In stock", "t-green"] };

export default function Stock() {
  const { run } = useUI();
  const [find, setFind] = useState("");
  const [show, setShow] = useState("all");
  const list = useLoad(() => api("/stock"), [], 5000);
  const change = async (m, body, msg) => { await run(() => api(`/stock/${m.id}`, "PATCH", body), msg); await list.reload(); };
  return (
    <Loaded state={list}>{(all) => {
      const n = (s) => all.filter((m) => state(m) === s).length;
      const rows = all.filter((m) => (show === "all" || state(m) === show) && `${m.name} ${m.category}`.toLowerCase().includes(find.trim().toLowerCase()));
      return <>
        <div className="head"><h1>Food Stock</h1>
          <input type="search" placeholder="Search item" aria-label="Search item" value={find} onChange={(e) => setFind(e.target.value)} />
          <Seg label="Show" value={show} onChange={setShow} options={[["all", "All"], ["low", "Low"], ["out", "Sold out"]]} /></div>
        <Boxes items={[["In Stock", n("ok"), "green"], [`Low (${LOW_STOCK} or less)`, n("low"), "gold"], ["Sold Out", n("out"), "red"], ["No Limit", n("none"), "plain"]]} />
        {rows.length ? <div className="stock">{rows.map((m) => { const s = state(m); return (
          <article key={m.id} className={`panel st-${s}`}>
            <div className="st-top"><Pic src={m.img} /><div><b>{m.name}</b><p className="mute">{m.category} · {m.sold} sold today{!m.available && " · off the menu"}</p></div><span className={`tag sp ${TAG[s][1]}`}>{TAG[s][0]}</span></div>
            {s === "none" ? <Count m={m} label="Set quantity" onSet={(v) => change(m, { stock: v }, `${m.name}: ${v}`)} /> : <>
              <div className="row st-row">
                <div className="qty"><button aria-label={`One less ${m.name}`} disabled={!m.stock} onClick={() => change(m, { add: -1 })}>−</button><strong aria-label={`${m.name} left`}>{m.stock}</strong><button aria-label={`One more ${m.name}`} onClick={() => change(m, { add: 1 })}>+</button></div>
                <button className="b sm" onClick={() => change(m, { add: 10 })}>+10</button>
                <button className="b sm quiet sp" onClick={() => change(m, { stock: null }, `${m.name}: no limit`)}>No limit</button>
              </div>
              <Count m={m} label="Change to" onSet={(v) => change(m, { stock: v }, `${m.name}: ${v}`)} /></>}
          </article>); })}</div> : <Empty title="No item here" />}
      </>;
    }}</Loaded>
  );
}
function Count({ m, label, onSet }) {
  const [v, setV] = useState("");
  return <form className="row st-set" onSubmit={async (e) => { e.preventDefault(); if (v === "") return; await onSet(Number(v)); setV(""); }}>
    <input inputMode="numeric" maxLength={5} placeholder={label} aria-label={`${label}, ${m.name}`} value={v} onChange={(e) => setV(e.target.value.replace(/\D/g, ""))} /><button className="b sm pri" disabled={v === ""}>Save</button></form>;
}
