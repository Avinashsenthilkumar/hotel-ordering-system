"use client";
import { useMemo, useState } from "react";
import { api, autoKot, printKot, rs, shortId, MODE } from "@/lib/client";
import { Empty, Field, Loaded, Seg, useBusy, useLoad, useUI } from "./ui";
import { emptyPad, isBlank, padFrom } from "./pads";

export default function OrderPad({ user, settings, pads, pad, setPad, showPad, openPad, closePad, go, live }) {
  const { say, run, ask } = useUI();
  const [busy, lock] = useBusy();
  const [cat, setCat] = useState("All");
  const [find, setFind] = useState("");
  const [show, setShow] = useState(false);
  const [slip, setSlip] = useState(autoKot.get);
  const menu = useLoad(() => api("/menu"));
  const set = (p) => setPad((x) => ({ ...x, ...p }));
  const setQty = (id, n) => setPad((x) => {
    const cart = { ...x.cart };
    if (n > 0) cart[id] = Math.min(n, 5000); else delete cart[id];
    return { ...x, cart };
  });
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
  return (
    <>
      {strip}
      <div className="head">
        <h1>{title}{pad.editing && ` · editing ${shortId(pad.editing)}`}</h1>
        {pad.editing ? <button className="b" onClick={() => close(pad)}>Stop editing</button> : <>
          {pad.mode === "dining" && <button className="b" onClick={() => set({ table: "" })}>Change table</button>}{modes}</>}
      </div>
      <div className={`pad ${show ? "show" : ""}`}>
        <div className="picker">
          <div className="cats">{cats.map((c) => <button key={c} aria-pressed={c === cat} onClick={() => setCat(c)}>{c}</button>)}</div>
          <input type="search" placeholder="Search item" aria-label="Search item" value={find} onChange={(e) => setFind(e.target.value)} style={{ marginBottom: 12 }} />
          <Loaded state={menu}>{() => shown.length ? (
            <div className="prods">{shown.map((m) => (
              <button key={m.id} className={`prod ${pad.cart[m.id] ? "on" : ""}`} onClick={() => setQty(m.id, (pad.cart[m.id] || 0) + 1)}>
                {m.name}<span>{rs(m.price)}</span>{pad.cart[m.id] && <i>{pad.cart[m.id]}</i>}
              </button>))}</div>
          ) : <Empty title="No item found" />}</Loaded>
        </div>
        <aside className="ticket" aria-label="Order">
          {show && <button className="b sm" onClick={() => setShow(false)} style={{ marginBottom: 8 }}>Add more items</button>}
          {!count && <p className="mute">Tap an item to add it.</p>}
          {gone > 0 && menu.data && <p className="note">{gone} item{gone > 1 ? "s are" : " is"} not available now and will be left out.</p>}
          {lines.map((m) => (
            <div className="line" key={m.id}>
              <b>{m.name}<br /><span className="mute">{rs(m.price * pad.cart[m.id])}</span></b>
              <div className="qty">
                <button aria-label={`One less ${m.name}`} onClick={() => setQty(m.id, pad.cart[m.id] - 1)}>−</button>
                <input inputMode="numeric" aria-label={`Quantity of ${m.name}`} value={pad.cart[m.id]} onFocus={(e) => e.target.select()}
                  onChange={(e) => { const n = parseInt(e.target.value.replace(/\D/g, "") || "1", 10); setQty(m.id, Math.max(n, 1)); }} />
                <button aria-label={`One more ${m.name}`} onClick={() => setQty(m.id, pad.cart[m.id] + 1)}>+</button>
              </div>
            </div>))}
          <div style={{ marginTop: 12 }}>
            <Field label="Note for kitchen"><input maxLength={255} placeholder="Less spicy, no onion" value={pad.note} onChange={(e) => set({ note: e.target.value })} /></Field>
            <div className="two">
              <Field label={bulk ? "Customer name" : "Name (optional)"}><input maxLength={100} value={pad.customer} onChange={(e) => set({ customer: e.target.value })} /></Field>
              <Field label={bulk ? "Phone" : "Phone (optional)"}><input inputMode="numeric" maxLength={10} value={pad.phone} onChange={(e) => set({ phone: e.target.value.replace(/\D/g, "") })} /></Field>
            </div>
            {bulk && <>
              <Field label="Deliver on"><input type="datetime-local" value={pad.due_at} onChange={(e) => set({ due_at: e.target.value })} /></Field>
              {!pad.editing && <div className="two">
                <Field label="Advance (₹)"><input inputMode="numeric" value={pad.advance} onChange={(e) => set({ advance: e.target.value.replace(/\D/g, "") })} /></Field>
                <Field label="Paid by"><select value={pad.advance_method} onChange={(e) => set({ advance_method: e.target.value })}><option>Cash</option><option>UPI</option><option>Card</option></select></Field>
              </div>}
            </>}
          </div>
          <div className="sum"><span>Subtotal</span><span>{rs(sub)}</span></div>
          <div className="sum"><span>GST {settings.gst_percent}%</span><span>{rs(gst)}</span></div>
          <div className="sum tot"><span>Total</span><span>{rs(sub + gst)}</span></div>
          <label className="check"><input type="checkbox" checked={slip} onChange={(e) => { setSlip(e.target.checked); autoKot.set(e.target.checked); }} />Print kitchen slip on confirm</label>
          <button className="b pri full big" disabled={busy || !count} style={{ margin: "8px 0" }} onClick={() => save(true)}>Confirm, send to kitchen</button>
          <button className="b full" disabled={busy || !count} onClick={() => save(false)}>{bulk ? "Save, send to kitchen later" : "Save as draft"}</button>
          {count > 0 && !pad.editing && <button className="b quiet full" onClick={async () => (await ask({ title: "Clear this order?", yes: "Clear", danger: true })) && closePad(pad.key)}>Clear</button>}
        </aside>
        {!show && count > 0 && <div className="padbar"><button className="b pri big full" onClick={() => { setShow(true); window.scrollTo(0, 0); }}>View order: {count} item{count > 1 ? "s" : ""}, {rs(sub + gst)}</button></div>}
      </div>
    </>
  );
}

function TablePicker({ onPick }) {
  const t = useLoad(() => api("/tables"), [], 5000);
  return <Loaded state={t}>{(rows) => (
    <div className="tables">{rows.map((x) => (
      <button key={x.table_no} className={`tbl ${x.status === "occupied" ? "occ" : ""}`} onClick={() => onPick(x.table_no)}>
        <b>{x.table_no}</b>{x.status === "occupied" ? <span>Occupied{x.total > 0 && <><br />{rs(x.total)}</>}</span> : "Free"}
      </button>))}</div>)}</Loaded>;
}
