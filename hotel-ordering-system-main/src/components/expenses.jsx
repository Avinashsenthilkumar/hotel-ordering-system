"use client";
import { useState } from "react";
import { api, dayLabel, rs } from "@/lib/client";
import { istDay } from "@/lib/dates";
import { Empty, Field, Loaded, Seg, useBusy, useForm, useLoad, useUI } from "./ui";
import { Period, periodOf } from "./period";

export default function Expenses({ user, settings }) {
  const { run, ask } = useUI();
  const [busy, lock] = useBusy();
  const today = istDay();
  const [p, setP] = useState(() => periodOf("today"));
  const list = useLoad(() => api(`/expenses?from=${p.from}&to=${p.to}`), [p.from, p.to]);
  const blank = { type: settings.expense_types[0], amount: "", method: "Cash", paid_to: "", note: "", spent_on: today };
  const { f, setF, set, bind } = useForm(blank);
  const add = (e) => { e.preventDefault(); lock(async () => {
    if (await run(() => api("/expenses", { ...f, amount: Number(f.amount) }), "Expense saved")) { setF({ ...blank, type: f.type, spent_on: f.spent_on }); list.reload(); }
  }); };
  const del = async (x) => (await ask({ title: `Delete ${x.type} ${rs(x.amount)}?`, yes: "Delete", danger: true })) && (await run(() => api(`/expenses/${x.id}`, "DELETE"), "Deleted")) && list.reload();
  return (
    <>
      <div className="head"><h1>Expenses</h1><Period value={p} onChange={setP} /></div>
      <div className="grid2">
        <form className="panel" onSubmit={add} style={{ alignSelf: "start" }}>
          <h2>Add expense</h2>
          <Field label="Type"><select {...bind("type")}>{settings.expense_types.map((t) => <option key={t}>{t}</option>)}</select></Field>
          <div className="two"><Field label="Amount (₹)"><input inputMode="numeric" required value={f.amount} onChange={(e) => set("amount", e.target.value.replace(/\D/g, ""))} /></Field>
            <Field label="Date"><input type="date" max={today} required {...bind("spent_on")} /></Field></div>
          <Field label="Paid to"><input maxLength={100} placeholder="Shop or person" {...bind("paid_to")} /></Field>
          <Field label="Note"><input maxLength={255} {...bind("note")} /></Field>
          <div className="row"><Seg label="Paid by" value={f.method} onChange={(v) => set("method", v)} options={["Cash", "UPI", "Card"]} /><button className="b pri sp" disabled={busy}>Save expense</button></div>
        </form>
        <div className="panel scroll"><Loaded state={list}>{(rows) => rows.length ? <table className="t">
          <thead><tr><th>Date</th><th>Type</th><th>Paid to</th><th>By</th><th className="num">Amount</th><th /></tr></thead>
          <tbody>{rows.map((x) => <tr key={x.id}><td>{dayLabel(x.spent_on)}</td><td>{x.type}</td><td>{x.paid_to}{x.note && <div className="mute">{x.note}</div>}</td><td>{x.method}</td><td className="num">{rs(x.amount)}</td>
            <td>{(user.role === "admin" || (x.created_by === user.id && istDay(x.created_at) === today)) && <button className="b sm quiet warn" onClick={() => del(x)}>Delete</button>}</td></tr>)}</tbody>
          <tfoot><tr><td colSpan={4}>Total</td><td className="num">{rs(rows.reduce((s, x) => s + x.amount, 0))}</td><td /></tr></tfoot>
        </table> : <Empty title="No expenses in this period" />}</Loaded></div>
      </div>
    </>
  );
}
