"use client";
import { useState } from "react";
import { api, dayLabel, rs } from "@/lib/client";
import { istDay } from "@/lib/dates";
import { Empty, Field, Loaded, Modal, Seg, useBusy, useForm, useLoad, useUI } from "./ui";

export default function Employees({ user }) {
  const [month, setMonth] = useState(istDay().slice(0, 7));
  const [edit, setEdit] = useState(null);
  const [pay, setPay] = useState(null);
  const list = useLoad(() => api(`/employees?month=${month}`), [month]);
  const done = () => { setEdit(null); setPay(null); list.reload(); };
  const sum = (rows, k) => rs(rows.reduce((s, r) => s + r[k], 0));
  return (
    <>
      <div className="head"><h1>Employees</h1><input type="month" aria-label="Salary month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} /><button className="b pri" onClick={() => setEdit({})}>Add employee</button></div>
      <Loaded state={list}>{(rows) => rows.length ? <div className="panel scroll"><table className="t">
        <thead><tr><th>Name</th><th className="num">Salary</th><th className="num">Advance taken</th><th className="num">Salary paid</th><th className="num">Balance</th><th /></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.id}>
          <td><button className="link" onClick={() => setPay({ ...r, view: true })}>{r.name}</button><div className="mute">{r.job}{!r.active && " (left)"}</div></td>
          <td className="num">{rs(r.month_salary)}</td><td className="num">{rs(r.advance)}</td><td className="num">{rs(r.paid)}</td>
          <td className="num"><b className={r.balance < 0 ? "neg" : ""}>{rs(r.balance)}</b></td>
          <td><div className="row" style={{ justifyContent: "end", flexWrap: "nowrap" }}>
            <button className="b sm" disabled={r.balance <= 0} onClick={() => setPay({ ...r, kind: "advance" })}>Advance</button>
            <button className="b sm" disabled={r.balance <= 0} onClick={() => setPay({ ...r, kind: "salary" })}>Pay salary</button>
            {user.role === "admin" && <button className="b sm quiet" onClick={() => setEdit(r)}>Edit</button>}</div></td></tr>)}</tbody>
        <tfoot><tr><td>Total</td><td className="num">{sum(rows, "month_salary")}</td><td className="num">{sum(rows, "advance")}</td><td className="num">{sum(rows, "paid")}</td><td className="num">{sum(rows, "balance")}</td><td /></tr></tfoot>
      </table></div> : <Empty title="No employees for this month">Add your staff to track salary and advances.</Empty>}</Loaded>
      {edit && <EmployeeForm e={edit} onDone={done} onClose={() => setEdit(null)} />}
      {pay && (pay.view ? <History e={pay} user={user} onDone={done} onClose={() => setPay(null)} /> : <PayForm e={pay} month={month} onDone={done} onClose={() => setPay(null)} />)}
    </>
  );
}
function EmployeeForm({ e, onDone, onClose }) {
  const { run } = useUI(); const [busy, lock] = useBusy();
  const { f, set, bind } = useForm({ name: "", phone: "", job: "", salary: "", joined_on: istDay(), active: 1, ...e });
  const save = (ev) => { ev.preventDefault(); lock(async () => {
    const body = { ...f, salary: Number(f.salary) };
    if (await run(() => (e.id ? api(`/employees/${e.id}`, "PUT", body) : api("/employees", body)), "Saved")) onDone();
  }); };
  return <Modal title={e.id ? `Edit ${e.name}` : "Add employee"} onClose={onClose}><form onSubmit={save}>
    <Field label="Name"><input required maxLength={100} {...bind("name")} /></Field>
    <div className="two"><Field label="Job"><input maxLength={60} placeholder="Cook, Waiter" {...bind("job")} /></Field><Field label="Phone"><input inputMode="numeric" maxLength={10} {...bind("phone")} /></Field>
      <Field label="Monthly salary (₹)"><input inputMode="numeric" required {...bind("salary")} /></Field><Field label="Joined on"><input type="date" required {...bind("joined_on")} /></Field></div>
    {e.id && <label className="check"><input type="checkbox" checked={!!f.active} onChange={(x) => set("active", x.target.checked ? 1 : 0)} />Still working here</label>}
    <button className="b pri full" disabled={busy}>Save</button>
  </form></Modal>;
}
function PayForm({ e, month, onDone, onClose }) {
  const { run } = useUI(); const [busy, lock] = useBusy();
  const adv = e.kind === "advance";
  const { f, set, bind } = useForm({ month, amount: adv ? "" : String(e.balance), method: "Cash", paid_on: istDay(), note: "" });
  const save = (ev) => { ev.preventDefault(); lock(async () => {
    if (await run(() => api(`/employees/${e.id}/payments`, { ...f, kind: e.kind, amount: Number(f.amount) }), adv ? "Advance saved" : "Salary saved")) onDone();
  }); };
  return <Modal title={`${adv ? "Advance to" : "Pay salary to"} ${e.name}`} onClose={onClose}><form onSubmit={save}>
    <p className="mute" style={{ marginBottom: 12 }}>Balance for the month: {rs(e.balance)}</p>
    <Field label="Amount (₹)"><input inputMode="numeric" required autoFocus {...bind("amount")} /></Field>
    <div className="two"><Field label={adv ? "Cut from salary of" : "Salary month"}><input type="month" required {...bind("month")} /></Field><Field label="Paid on"><input type="date" required max={istDay()} {...bind("paid_on")} /></Field></div>
    <Field label="Note"><input maxLength={255} {...bind("note")} /></Field>
    <div className="row"><Seg label="Paid by" value={f.method} onChange={(v) => set("method", v)} options={["Cash", "UPI", "Card"]} /><button className="b pri sp" disabled={busy}>Save</button></div>
  </form></Modal>;
}
function History({ e, user, onDone, onClose }) {
  const { run, ask } = useUI();
  const del = async (p) => (await ask({ title: `Delete this ${p.kind} of ${rs(p.amount)}?`, yes: "Delete", danger: true })) && (await run(() => api(`/employee-payments/${p.id}`, "DELETE"), "Deleted")) && onDone();
  return <Modal title={`${e.name}, ${e.phone || e.job || "payments"}`} onClose={onClose} wide>
    {e.payments.length ? <table className="t"><thead><tr><th>Paid on</th><th>For</th><th>By</th><th className="num">Amount</th><th /></tr></thead><tbody>{e.payments.map((p) => <tr key={p.id}><td>{dayLabel(p.paid_on)}</td><td>{p.kind === "advance" ? "Advance" : "Salary"}{p.note && <div className="mute">{p.note}</div>}</td><td>{p.method}</td><td className="num">{rs(p.amount)}</td><td>{user.role === "admin" && <button className="b sm quiet warn" onClick={() => del(p)}>Delete</button>}</td></tr>)}</tbody></table>
      : <Empty title="Nothing paid for this month yet" />}</Modal>;
}
