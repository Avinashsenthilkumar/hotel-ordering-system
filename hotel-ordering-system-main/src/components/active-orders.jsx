"use client";
import { useState } from "react";
import { api, autoKot, dateTime, MODE, place, printKot, rs, shortId, time } from "@/lib/client";
import { Empty, Loaded, Seg, Tag, useBusy, useUI } from "./ui";
import { emptyPad, padFrom } from "./pads";

const waiting = (o) => ["Draft", "Order Received"].includes(o.status);

export default function ActiveOrders({ user, live, go, openPad, setOpenBill }) {
  const sales = user.role === "sales";
  const [mode, setMode] = useState("all");
  return (
    <>
      <div className="head"><h1>Active orders</h1>
        {!sales && <Seg label="Show" value={mode} onChange={setMode} options={[["all", "All"], ...Object.entries(MODE)]} />}
      </div>
      <Loaded state={live}>{(all) => {
        const groups = new Map();
        for (const o of all) {
          if (sales ? o.mode !== "dining" : mode !== "all" && o.mode !== mode) continue;
          const k = o.mode === "dining" ? o.table_no : o.id;
          groups.set(k, [...(groups.get(k) || []), o]);
        }
        // Whatever needs a person comes first: to confirm, then ready to serve
        const rank = (g) => (g.some((o) => o.status === "Order Received") ? 0 : g.some((o) => o.status === "Ready") ? 1 : g.some(waiting) && g[0].mode !== "bulk" ? 2 : 3);
        const list = [...groups.values()].sort((a, b) => rank(a) - rank(b));
        return list.length ? <div className="cards">{list.map((g) => <Group key={g[0].id} {...{ g, user, live, go, openPad, setOpenBill }} />)}</div>
          : <Empty title="No active orders"><button className="b pri" style={{ marginTop: 12 }} onClick={() => go("order")}>New order</button></Empty>;
      }}</Loaded>
    </>
  );
}

function Group({ g, user, live, go, openPad, setOpenBill }) {
  const { run, ask } = useUI();
  const [busy, lock] = useBusy();
  const f = g[0];
  const unbilled = g.filter((o) => !o.bill_id);
  const billable = unbilled.filter((o) => !waiting(o));
  const total = unbilled.reduce((s, o) => s + o.total, 0);

  const act = (o, action, msg) => lock(async () => {
    const r = await run(() => api(`/orders/${o.id}/action`, { action }), msg);
    if (r && action === "confirm" && autoKot.get()) await run(() => printKot(o.id));
    live.reload();
  });
  const cancel = async (o) => {
    const yes = await ask({
      title: `Cancel order ${shortId(o.id)}?`, yes: "Cancel order", danger: true,
      body: o.advance > 0 ? `The advance of ${rs(o.advance)} will be recorded as refunded. Give it back to the customer.` : waiting(o) ? null : "The kitchen has already started this order.",
    });
    if (yes) act(o, "cancel", "Order cancelled");
  };
  const bill = async () => {
    const cooking = billable.filter((o) => o.status === "Preparing").length;
    if (f.mode === "dining" && cooking && !(await ask({ title: "Food is still being prepared", body: "Generate the bill now?", yes: "Generate bill" }))) return;
    lock(async () => {
      const b = await run(() => api("/bills", { order_ids: billable.map((o) => o.id) }), "Bill generated");
      live.reload();
      if (b) { setOpenBill(b.id); go("bills"); }
    });
  };
  return (
    <article className="oc">
      <header><h2>{place(f)}</h2><span className="mute">{f.customer !== place(f) && f.customer}</span><b className="sp">{total > 0 && rs(total)}</b></header>
      {g.map((o) => (
        <div className="ord" key={o.id}>
          <div className="row"><b>{shortId(o.id)}</b><Tag s={o.status} />{o.bill_id && <Tag s={o.bill_status} />}<span className="mute sp">{time(o.created_at)}</span></div>
          {o.due_at && <p className="note">Deliver on {dateTime(o.due_at)}{o.advance > 0 && `. Advance ${rs(o.advance)}`}</p>}
          <ul>{o.items.map((i) => <li key={i.id}><b>{i.qty}×</b>{i.name}</li>)}</ul>
          {o.note && <p className="note">{o.note}</p>}
          <div className="row">
            {waiting(o) && <>
              <button className="b sm pri" disabled={busy} onClick={() => act(o, "confirm", `${shortId(o.id)} sent to kitchen`)}>{o.mode === "bulk" ? "Send to kitchen" : "Confirm"}</button>
              <button className="b sm" onClick={() => { openPad(padFrom(o)); go("order"); }}>Edit</button></>}
            {o.status === "Ready" && <button className="b sm go" disabled={busy} onClick={() => act(o, "serve")}>{o.mode === "dining" ? "Mark served" : "Mark handed over"}</button>}
            {!waiting(o) && <button className="b sm" disabled={busy} onClick={() => run(() => printKot(o.id))}>Kitchen slip</button>}
            {!o.bill_id && o.status !== "Collected" && (waiting(o) || user.role !== "sales") && <button className="b sm quiet warn sp" onClick={() => cancel(o)}>Cancel</button>}
          </div>
        </div>))}
      {unbilled.length > 0 && <footer>
        {f.mode === "dining" && <button className="b" onClick={() => { const d = g.find(waiting); openPad(d ? padFrom(d) : { ...emptyPad, table: f.table_no }); go("order"); }}>Add items</button>}
        <button className="b pri" disabled={busy || !billable.length || unbilled.some(waiting)} onClick={bill}>Generate bill</button>
      </footer>}
    </article>
  );
}
