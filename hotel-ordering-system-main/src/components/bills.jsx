"use client";
import { useEffect, useState } from "react";
import { api, dateTime, place, printBill, rs, shortId } from "@/lib/client";
import { istDay } from "@/lib/dates";
import { Empty, Field, Loaded, Modal, Seg, Tag, useBusy, useLoad, useUI } from "./ui";

export default function Bills({ user, openBill, setOpenBill, live }) {
  const today = istDay();
  const [day, setDay] = useState(today);
  const [show, setShow] = useState("all");
  const bills = useLoad(() => api(`/bills?from=${day}`), [day], 5000);
  return (
    <>
      <div className="head"><h1>{user.role === "sales" ? "Bills generated" : "Billing and payment"}</h1>
        <input type="date" aria-label="Bill date" value={day} max={today} onChange={(e) => e.target.value && setDay(e.target.value)} />
        <Seg label="Show" value={show} onChange={setShow} options={[["all", "All"], ["unpaid", "Unpaid"], ["paid", "Paid"]]} />
      </div>
      <Loaded state={bills}>{(all) => {
        const rows = all.filter((b) => show === "all" || b.status === show).sort((a, b) => (b.status === "unpaid") - (a.status === "unpaid"));
        return rows.length ? <div className="panel flush"><table className="t">
          <thead><tr><th>Bill</th><th>For</th><th>Status</th><th className="num">Total</th><th className="num">Due</th><th>Time</th></tr></thead>
          <tbody>{rows.map((b) => (
            <tr key={b.id} className="click" onClick={() => setOpenBill(b.id)}>
              <td><button className="link">{b.bill_no}</button></td><td>{place(b)}</td><td><Tag s={b.status} /></td>
              <td className="num oid">{rs(b.total)}</td><td className="num">{b.balance > 0 ? <b>{rs(b.balance)}</b> : ""}</td><td>{dateTime(b.created_at)}</td>
            </tr>))}</tbody>
        </table></div> : <Empty title="No bills here">Bills appear once you generate them from Active Orders.</Empty>;
      }}</Loaded>
      {openBill && <BillModal key={openBill} id={openBill} user={user} onClose={() => setOpenBill(null)} changed={() => { bills.reload(); live.reload(); }} />}
    </>
  );
}

function BillModal({ id, user, onClose, changed }) {
  const { run, ask, say } = useUI();
  const [busy, lock] = useBusy();
  const [b, setB] = useState(null);
  const [method, setMethod] = useState("Cash");
  const [amount, setAmount] = useState("");
  const [given, setGiven] = useState("");
  const [discount, setDiscount] = useState("");
  const take = (x) => { setB(x); setAmount(String(x.balance)); setDiscount(x.discount ? String(x.discount) : ""); setGiven(""); };
  useEffect(() => { api(`/bills/${id}`).then(take).catch((e) => { say(e.message, true); onClose(); }); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!b) return null;
  const cashier = user.role !== "sales";
  const digits = (fn) => (e) => fn(e.target.value.replace(/\D/g, ""));
  const change = async (fn, msg) => { const r = await lock(() => run(fn, msg)); if (r) { take(r); changed(); } };
  const collected = b.status === "paid" || b.payments.some((p) => p.kind === "bill");
  const cancel = async () => {
    const reason = await ask({
      title: `Cancel bill ${b.bill_no}?`, yes: "Cancel bill", danger: true, reason: "Reason",
      body: collected ? `${rs(b.paid)} will be recorded as refunded and the orders cancelled.` : "The orders go back to Active Orders so you can change them and bill again.",
    });
    if (reason) change(() => api(`/bills/${id}/void`, { reason }), "Bill cancelled");
  };
  return (
    <Modal title={`Bill ${b.bill_no}`} onClose={onClose} wide={b.status === "unpaid" && cashier ? "pay" : true}>
      <div className="row" style={{ marginBottom: 10 }}><b>{place(b)}</b><Tag s={b.status} /><span className="mute">{b.orders.map((o) => shortId(o.id)).join(", ")}</span><span className="mute sp">{b.created_name}, {dateTime(b.created_at)}</span></div>
      <div className="bill2"><div>
      <div className="bill-items"><table className="t"><thead><tr><th>Item</th><th className="num">Qty</th><th className="num">Rate</th><th className="num">Amount</th></tr></thead>
        <tbody>{b.items.map((i, n) => <tr key={n}><td>{i.name}</td><td className="num">{i.qty}</td><td className="num">{rs(i.price)}</td><td className="num">{rs(i.price * i.qty)}</td></tr>)}</tbody></table></div>
      <div style={{ margin: "10px 0" }}>
        <div className="sum"><span>Subtotal</span><span>{rs(b.sub)}</span></div>
        {b.discount > 0 && <div className="sum"><span>Discount</span><span>-{rs(b.discount)}</span></div>}
        <div className="sum"><span>GST {b.gst_percent}%</span><span>{rs(b.gst)}</span></div>
        <div className="sum tot" style={{ paddingBottom: 4 }}><span>Total</span><span>{rs(b.total)}</span></div>
        {b.payments.map((p) => <div className="sum" key={p.id}><span>{{ advance: "Advance", bill: "Paid", refund: "Refund" }[p.kind]} by {p.method}, {dateTime(p.created_at)}</span><span>{rs(p.amount)}</span></div>)}
        {b.void_reason && <p className="note">Cancelled: {b.void_reason}</p>}
      </div></div>
      {b.status === "unpaid" && cashier && <div className="panel" style={{ background: "#FFF8F0", marginBottom: 12 }}>
        <form className="row" style={{ alignItems: "end", marginBottom: 12 }} onSubmit={(e) => { e.preventDefault(); change(() => api(`/bills/${id}`, "PATCH", { discount: Number(discount || 0) }), "Discount updated"); }}>
          <div style={{ flex: 1 }}><Field label="Discount (₹, before GST)"><input inputMode="numeric" value={discount} onChange={digits(setDiscount)} placeholder="0" /></Field></div>
          <button className="b" style={{ marginBottom: 12 }} disabled={busy || Number(discount || 0) === b.discount}>Apply</button>
        </form>
        <form onSubmit={(e) => { e.preventDefault(); change(() => api(`/bills/${id}/pay`, { amount: Number(amount), method }), "Payment saved"); }}>
          <Seg label="Payment method" value={method} onChange={setMethod} options={["Cash", "UPI", "Card"]} />
          <div className="two" style={{ marginTop: 12 }}>
            <Field label="Amount to collect"><input inputMode="numeric" value={amount} onChange={digits(setAmount)} required /></Field>
            {method === "Cash" && <Field label="Cash given (optional)"><input inputMode="numeric" value={given} onChange={digits(setGiven)} /></Field>}
          </div>
          {method === "Cash" && Number(given) > Number(amount) && <p style={{ fontSize: 18, fontWeight: 800, marginBottom: 10 }}>Give back {rs(given - amount)}</p>}
          <button className="b go full big" disabled={busy || !Number(amount)}>Collect {rs(amount)}{Number(amount) < b.balance ? ` of ${rs(b.balance)}` : ""}</button>
        </form>
      </div>}
      </div>
      <div className="row">
        <button className={`b ${b.status === "paid" || !cashier ? "pri" : ""}`} onClick={() => printBill(id)}>Print bill</button>
        {b.status !== "void" && cashier && (!collected || user.role === "admin") && <button className="b quiet warn sp" disabled={busy} onClick={cancel}>Cancel bill</button>}
      </div>
    </Modal>
  );
}
