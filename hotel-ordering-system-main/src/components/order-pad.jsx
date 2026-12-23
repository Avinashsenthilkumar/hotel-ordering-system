"use client";
import { useMemo, useState } from "react";
import { api, autoKot, LOW_STOCK, printKot, rs, shortId, MODE } from "@/lib/client";
import { Empty, Field, Loaded, Seg, useBusy, useLoad, useUI } from "./ui";
import { Pic } from "./brand";
import { emptyPad, isBlank, padFrom } from "./pads";

export default function OrderPad({ user, settings, pads, pad, setPad, showPad, openPad, closePad, go, live }) {
  const { say, run, ask } = useUI();
  const [busy, lock] = useBusy();
  const [cat, setCat] = useState("All");
  const [find, setFind] = useState("");
  const [show, setShow] = useState(false);
  const [slip, setSlip] = useState(autoKot.get);
  const menu = useLoad(() => api("/menu?pos=1"), [], 8000);
  const set = (p) => setPad((x) => ({ ...x, ...p }));
  const setQty = (id, want) => {
    // Bulk orders are for another day, so today's stock does not limit them
    const m = (menu.data || []).find((x) => x.id === id);
    const max = pad.mode !== "bulk" && m?.stock != null ? m.stock : 5000;
    if (want > max && max < 5000) say(max ? `Only ${max} left of ${m.name}` : `${m.name} is sold out`, true);
    const n = want > (pad.cart[id] || 0) ? Math.max(Math.min(want, max), Math.min(pad.cart[id] || 0, max)) : want;
    setPad((x) => {
      const cart = { ...x.cart };
      if (n > 0) cart[id] = n; else delete cart[id];
      return { ...x, cart };
    });
  };
  const left = (m) => (pad.mode === "bulk" || m.stock == null ? null : m.stock);
  const short = (m) => left(m) != null && (pad.cart[m.id] || 0) > left(m);
  const items = menu.data || [];
  const cats = useMemo(() => ["All", ...new Set((menu.data || []).map((m) => m.category))], [menu.data]);
  const lines = items.filter((m) => pad.cart[m.id]);
  const gone = Object.keys(pad.cart).length - lines.length;
  const sub = lines.reduce((s, m) => s + m.price * pad.cart[m.id], 0);
  const gst = Math.round((sub * settings.gst_percent) / 100);
  const count = lines.reduce((s, m) => s + pad.cart[m.id], 0);
  const bulk = pad.mode === "bulk";

  const save = (confirm) => lock(async () => {
    if (!count) return say("Add at least one item", true);
    const body = {
      mode: pad.mode, table_no: pad.table, customer: pad.customer, phone: pad.phone, note: pad.note,
      items: lines.map((m) => ({ id: m.id, qty: pad.cart[m.id] })),
      ...(bulk && { due_at: pad.due_at ? new Date(pad.due_at).toISOString() : "", advance: pad.advance, advance_method: pad.advance_method }),
    };
    const o = await run(async () => {
      if (!pad.editing) return api("/orders", { ...body, confirm });
      const e = await api(`/orders/${pad.editing}`, "PUT", body);
      return confirm ? api(`/orders/${e.id}/action`, { action: "confirm" }) : e;
    });
    if (!o) return;
    say(confirm ? `${shortId(o.id)} sent to kitchen` : `${shortId(o.id)} saved as draft`);
    await live.reload(); // the draft's tab is there before this one closes
    closePad(pad.key);
    setShow(false);
    if (confirm && slip) await run(() => printKot(o.id));
    // A draft leaves you here, ready for the next table
    if (confirm || bulk) go("active");
  });

  // Tabs: orders open on this device, then this person's saved drafts
  const drafts = (live.data || []).filter((o) => o.status === "Draft" && o.mode !== "bulk");
  const saved = drafts.filter((o) => o.created_by === user.id && !pads.some((p) => p.editing === o.id));
  const name = (p) => (isBlank(p) && p.mode === "dining" ? "New order" : p.mode === "dining" ? p.table || "New order" : `${MODE[p.mode]}${p.customer ? ` ${p.customer}` : ""}`);
  const open = (p) => { setShow(false); openPad(p); };
  const close = async (p) => {
    const lose = Object.keys(p.cart).length > 0;
    if (lose && !(await ask({ title: `Close ${name(p)}?`, body: p.editing ? "Changes you have not saved will be lost. The draft stays." : "This order is not saved and will be lost.", yes: "Close", danger: true }))) return;
    closePad(p.key);
  };
  const strip = (pads.length > 1 || saved.length > 0 || !isBlank(pad)) && (
    <div className="otabs" role="group" aria-label="Open orders">
      {pads.map((p) => (
        <span key={p.key} className={p.key === pad.key ? "on" : ""}>
          <button aria-pressed={p.key === pad.key} onClick={() => { setShow(false); showPad(p.key); }}>{name(p)}{p.editing && <small>Draft</small>}</button>
          {!isBlank(p) && <button className="x" aria-label={`Close ${name(p)}`} onClick={() => close(p)}>×</button>}
        </span>))}
      {saved.map((o) => <span key={o.id}><button aria-pressed={false} onClick={() => open(padFrom(o))}>{o.mode === "dining" ? o.table_no : `${MODE[o.mode]} ${shortId(o.id)}`}<small>Draft</small></button></span>)}
      {!pads.some(isBlank) && <span className="add"><button onClick={() => open(emptyPad)}>+ Another order</button></span>}
    </div>
  );
  const pick = (table) => {
    // One draft per table: open it instead of starting a second one
    const d = drafts.find((o) => o.mode === "dining" && o.table_no === table);
    open(d ? padFrom(d) : { ...emptyPad, table });
  };

  const modes = user.role === "sales" ? null : (
    <Seg label="Order type" value={pad.mode} options={Object.entries(MODE)}
      onChange={(mode) => set({ mode, table: "" })} />
  );

  if (pad.mode === "dining" && !pad.table)
    return <>{strip}<div className="head"><h1>Choose a table</h1>{modes}</div><TablePicker onPick={pick} /></>;

  const shown = items.filter((m) => (cat === "All" || m.category === cat) && m.name.toLowerCase().includes(find.trim().toLowerCase()));
  const title = pad.mode === "dining" ? `Table ${pad.table}` : `${MODE[pad.mode]} order`;
  const digits = (v) => v.replace(/\D/g, "");
  const stepper = (m) => (
    <div className="qty">
      <button aria-label={`One less ${m.name}`} onClick={() => setQty(m.id, pad.cart[m.id] - 1)}>−</button>
      <input inputMode="numeric" aria-label={`Quantity of ${m.name}`} value={pad.cart[m.id]} onFocus={(e) => e.target.select()} onChange={(e) => setQty(m.id, Math.max(parseInt(digits(e.target.value) || "1", 10), 1))} />
      <button aria-label={`One more ${m.name}`} onClick={() => setQty(m.id, pad.cart[m.id] + 1)}>+</button>
    </div>
  );
  const head = (h) => (
    <div className="head">
      <h1>{h} <span className="tag t-orange" style={{ verticalAlign: "middle" }}>{title}</span>{pad.editing && <> <span className="tag t-grey" style={{ verticalAlign: "middle" }}>Draft {pad.editing}</span></>}</h1>
      {pad.editing ? <button className="b sm" onClick={() => close(pad)}>Stop editing</button> : <>
        {pad.mode === "dining" && <button className="b sm" onClick={() => set({ table: "" })}>Change table</button>}{modes}</>}
    </div>
  );
  if (show) return (
    <div className="review fit">
      <div className="rv-head"><button className="b sm" onClick={() => setShow(false)}>&larr; Back to Menu</button>{head("Review Order")}</div>
      {gone > 0 && menu.data && <p className="note">{gone} item{gone > 1 ? "s are" : " is"} not available now and will be left out.</p>}
      <div className="rv">
        <section className="panel rv-items">
          <h2>Items <span className="mute">{count}</span></h2>
          <div className="rv-scroll">{lines.length ? lines.map((m) => <div className="line" key={m.id}><Pic src={m.img} /><b>{m.name}<span className="mute">{rs(m.price)}</span>{short(m) && <span className="neg">{m.stock ? `Only ${m.stock} left` : "Sold out"}</span>}</b>{stepper(m)}<em>{rs(m.price * pad.cart[m.id])}</em></div>) : <p className="empty">No items. Go back to the menu and add some.</p>}</div>
        </section>
        <section className="panel rv-side">
          <h2>{bulk ? "Customer and delivery" : "Guest details (optional)"}</h2>
          <div className="two">
            <Field label="Name"><input maxLength={100} placeholder="Guest name" value={pad.customer} onChange={(e) => set({ customer: e.target.value })} /></Field>
            <Field label="Phone"><input inputMode="numeric" maxLength={10} placeholder="10-digit" value={pad.phone} onChange={(e) => set({ phone: digits(e.target.value) })} /></Field>
          </div>
          {bulk && <div className={pad.editing ? "" : "three"}>
            <Field label="Deliver on"><input type="datetime-local" value={pad.due_at} onChange={(e) => set({ due_at: e.target.value })} /></Field>
            {!pad.editing && <>
              <Field label="Advance (₹)"><input inputMode="numeric" value={pad.advance} onChange={(e) => set({ advance: digits(e.target.value) })} /></Field>
              <Field label="Paid by"><select value={pad.advance_method} onChange={(e) => set({ advance_method: e.target.value })}><option>Cash</option><option>UPI</option><option>Card</option></select></Field></>}
          </div>}
          <Field label="Note for kitchen"><input maxLength={255} placeholder="Less spicy, no onion" value={pad.note} onChange={(e) => set({ note: e.target.value })} /></Field>
          <div className="rv-pay">
            <div className="sum"><span>Subtotal</span><span>{rs(sub)}</span></div>
            <div className="sum"><span>GST ({settings.gst_percent}%)</span><span>{rs(gst)}</span></div>
            <div className="sum tot"><span>Total</span><span>{rs(sub + gst)}</span></div>
            <label className="check"><input type="checkbox" checked={slip} onChange={(e) => { setSlip(e.target.checked); autoKot.set(e.target.checked); }} />Print kitchen slip on confirm</label>
            <div className="rv-btns">
              <button className="b big" disabled={busy || !count} onClick={() => save(false)}>{bulk ? "Save, send later" : "Save as draft"}</button>
              <button className="b pri big" disabled={busy || !count} onClick={() => save(true)}>Confirm, Send to Kitchen &rarr;</button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
  return (
    <>
      {strip}
      {head("Select Items")}
      <div className="cats">{cats.map((c) => <button key={c} className={`chip ${c === cat ? "chip-active" : "chip-idle"}`} aria-pressed={c === cat} onClick={() => setCat(c)}>{c}</button>)}</div>
      <input type="search" placeholder="Search menu items..." aria-label="Search item" value={find} onChange={(e) => setFind(e.target.value)} style={{ marginBottom: 16, maxWidth: 340 }} />
      <Loaded state={menu}>{() => shown.length ? (
        <div className="prods">{shown.map((m) => (
          <div key={m.id} className={`prod ${pad.cart[m.id] ? "on" : ""} ${left(m) === 0 ? "out" : ""}`}>
            <div className="pic"><Pic src={m.img} /><span className="price">{rs(m.price)}</span>{left(m) != null && <span className={`left ${left(m) <= LOW_STOCK ? "low" : ""}`}>{left(m) ? `${left(m)} left` : "Sold out"}</span>}</div>
            <div className="bd"><b>{m.name}</b><div>{pad.cart[m.id] ? stepper(m) : <button className="addb" disabled={left(m) === 0} aria-label={`Add ${m.name}`} onClick={() => setQty(m.id, 1)}>+ Add</button>}</div></div>
          </div>))}</div>
      ) : <Empty title="No item found" />}</Loaded>
      {count > 0 && <div className="cartbar"><button onClick={() => { setShow(true); window.scrollTo(0, 0); }}><i>{count} item{count > 1 ? "s" : ""}</i>Review &amp; Confirm<span>{rs(sub)} &rarr;</span></button></div>}
    </>
  );
}

function TablePicker({ onPick }) {
  const t = useLoad(() => api("/tables"), [], 5000);
  return <Loaded state={t}>{(rows) => (
    <div className="tables pick">{rows.map((x) => { const occ = x.status === "occupied"; return (
      <button key={x.table_no} className={`tbl ${occ ? "occ" : ""}`} onClick={() => onPick(x.table_no)}>
        <span className="row"><b className="no">{x.table_no}</b><span className={`tag sp ${occ ? "t-orange" : "t-green"}`} style={{ fontSize: 11 }}>{occ ? "Occupied" : "Free"}</span></span>{occ ? x.total > 0 && rs(x.total) : "Available"}
      </button>); })}</div>)}</Loaded>;
}
