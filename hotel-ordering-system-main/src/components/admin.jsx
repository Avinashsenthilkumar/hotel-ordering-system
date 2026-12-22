"use client";
import { useState } from "react";
import { api, rs } from "@/lib/client";
import { Empty, Field, Loaded, Modal, useBusy, useForm, useLoad, useUI } from "./ui";

/* ── Menu ── */
export function MenuAdmin() {
  const { run, ask } = useUI();
  const [edit, setEdit] = useState(null);
  const [find, setFind] = useState("");
  const list = useLoad(() => api("/menu?all=1"));
  const flip = async (m) => (await run(() => api(`/menu/${m.id}`, "PUT", { available: m.available ? 0 : 1 }), m.available ? `${m.name} is off the menu` : `${m.name} is available`)) && list.reload();
  const del = async (m) => (await ask({ title: `Delete ${m.name}?`, body: "Old bills keep this item. To hide it for a while, mark it not available instead.", yes: "Delete", danger: true })) && (await run(() => api(`/menu/${m.id}`, "DELETE"), "Deleted")) && list.reload();
  return (
    <>
      <div className="head"><h1>Menu</h1><input type="search" placeholder="Search item" aria-label="Search item" value={find} onChange={(e) => setFind(e.target.value)} /><button className="b pri" onClick={() => setEdit({})}>Add item</button></div>
      <Loaded state={list}>{(all) => {
        const rows = all.filter((m) => `${m.name} ${m.category}`.toLowerCase().includes(find.toLowerCase()));
        return <><div className="panel scroll"><table className="t"><thead><tr><th>Item</th><th>Category</th><th className="num">Price</th><th>Available</th><th /></tr></thead>
          <tbody>{rows.map((m) => <tr key={m.id}><td><b>{m.name}</b><div className="mute">{m.description}</div></td><td>{m.category}</td><td className="num">{rs(m.price)}</td>
            <td><label className="check"><input type="checkbox" aria-label={`${m.name} available`} checked={!!m.available} onChange={() => flip(m)} />{m.available ? "Yes" : "No"}</label></td>
            <td><div className="row" style={{ justifyContent: "end", flexWrap: "nowrap" }}><button className="b sm" onClick={() => setEdit(m)}>Edit</button><button className="b sm quiet warn" onClick={() => del(m)}>Delete</button></div></td></tr>)}</tbody></table>
          {!rows.length && <Empty title="No item found" />}</div>
          {edit && <MenuForm m={edit} cats={[...new Set(all.map((x) => x.category))]} onClose={() => setEdit(null)} onDone={() => { setEdit(null); list.reload(); }} />}</>;
      }}</Loaded>
    </>
  );
}
function MenuForm({ m, cats, onDone, onClose }) {
  const { run } = useUI(); const [busy, lock] = useBusy();
  const { f, bind } = useForm({ name: "", category: "", price: "", description: "", img: "", available: 1, ...m });
  const save = (e) => { e.preventDefault(); lock(async () => (await run(() => (m.id ? api(`/menu/${m.id}`, "PUT", f) : api("/menu", f)), "Saved")) && onDone()); };
  return <Modal title={m.id ? `Edit ${m.name}` : "Add item"} onClose={onClose}><form onSubmit={save}>
    <Field label="Item name"><input required maxLength={100} {...bind("name")} /></Field>
    <div className="two"><Field label="Category"><input required maxLength={50} list="cats" {...bind("category")} /></Field><Field label="Price (₹)"><input required inputMode="numeric" {...bind("price")} /></Field></div>
    <datalist id="cats">{cats.map((c) => <option key={c} value={c} />)}</datalist>
    <Field label="Description"><input maxLength={255} {...bind("description")} /></Field>
    <Field label="Image link" hint="Shown to guests on the QR menu"><input type="url" maxLength={500} {...bind("img")} /></Field>
    <button className="b pri full" disabled={busy}>Save</button></form></Modal>;
}

/* ── Tables ── */
export function TablesAdmin() {
  const { run, ask, say } = useUI();
  const [no, setNo] = useState("");
  const list = useLoad(() => api("/tables"), [], 5000);
  const add = async (e) => { e.preventDefault(); if (await run(() => api("/tables", { table_no: no }), "Table added")) { setNo(""); list.reload(); } };
  const act = async (t, del) => {
    if (del && !(await ask({ title: `Delete table ${t.table_no}?`, yes: "Delete", danger: true }))) return;
    if (await run(() => api(`/tables/${encodeURIComponent(t.table_no)}`, del ? "DELETE" : "PATCH"), del ? "Deleted" : `${t.table_no} is free`)) list.reload();
  };
  const copy = async (t) => { const u = `${location.origin}/order?table=${t.table_no}`; try { await navigator.clipboard.writeText(u); say(`Copied ${u}`); } catch { say(u); } };
  return (
    <>
      <div className="head"><h1>Tables</h1><form className="row" onSubmit={add}><input required maxLength={10} placeholder="T21" aria-label="New table number" value={no} onChange={(e) => setNo(e.target.value)} style={{ width: 110 }} /><button className="b pri">Add table</button></form></div>
      <p className="mute" style={{ marginBottom: 14 }}>A table becomes free by itself once its bill is paid. The guest link is what goes into that table&apos;s QR code.</p>
      <Loaded state={list}>{(rows) => <div className="panel scroll"><table className="t"><thead><tr><th>Table</th><th>Status</th><th>Guest</th><th>Open orders</th><th className="num">Amount</th><th /></tr></thead>
        <tbody>{rows.map((t) => <tr key={t.table_no}><td><b>{t.table_no}</b></td><td><span className={`tag ${t.status === "free" ? "t-green" : "t-amber"}`}>{t.status === "free" ? "Free" : "Occupied"}</span></td><td>{t.guest_name}</td><td>{t.orders.map((o) => o.id.replace("ORD-", "#")).join(", ")}</td><td className="num">{t.total ? rs(t.total) : ""}</td>
          <td><div className="row" style={{ justifyContent: "end", flexWrap: "nowrap" }}><button className="b sm" onClick={() => copy(t)}>Copy guest link</button>{t.status === "free" ? <button className="b sm quiet warn" onClick={() => act(t, true)}>Delete</button> : !t.orders.length && <button className="b sm" onClick={() => act(t)}>Mark free</button>}</div></td></tr>)}</tbody></table></div>}</Loaded>
    </>
  );
}

/* ── Staff logins ── */
const ROLES = { admin: "Admin", cashier: "Cashier", sales: "Sales", kitchen: "Kitchen manager", monitor: "TV monitor" };
export function UsersAdmin({ user }) {
  const [edit, setEdit] = useState(null);
  const list = useLoad(() => api("/users"));
  return (
    <>
      <div className="head"><h1>Staff logins</h1><button className="b pri" onClick={() => setEdit({})}>Add login</button></div>
      <Loaded state={list}>{(rows) => <>
        {rows.some((u) => u.default_pin && u.active) && <p className="note" role="alert">Some logins still use the starting PIN. Change them before going live: anyone can guess 1234 or 9999.</p>}
        <div className="panel scroll"><table className="t"><thead><tr><th>Name</th><th>Username</th><th>Role</th><th>PIN</th><th /></tr></thead>
          <tbody>{rows.map((u) => <tr key={u.id}><td><b>{u.name}</b>{!u.active && <> <span className="tag t-grey">Switched off</span></>}</td><td>{u.username}</td><td>{ROLES[u.role]}</td><td>{u.default_pin ? <b className="neg">Starting PIN</b> : "Changed"}</td><td className="num"><button className="b sm" onClick={() => setEdit(u)}>Edit</button></td></tr>)}</tbody></table></div></>}</Loaded>
      {edit && <UserForm u={edit} self={edit.id === user.id} onClose={() => setEdit(null)} onDone={() => { setEdit(null); list.reload(); }} />}
    </>
  );
}
function UserForm({ u, self, onDone, onClose }) {
  const { run } = useUI(); const [busy, lock] = useBusy();
  const { f, set, bind } = useForm({ name: "", username: "", role: "sales", active: 1, ...u, pin: "" });
  const save = (e) => { e.preventDefault(); lock(async () => (await run(() => (u.id ? api(`/users/${u.id}`, "PUT", f) : api("/users", f)), "Saved")) && onDone()); };
  return <Modal title={u.id ? `Edit ${u.name}` : "Add login"} onClose={onClose}><form onSubmit={save}>
    <Field label="Name"><input required maxLength={100} {...bind("name")} /></Field>
    <div className="two"><Field label="Username"><input required maxLength={40} autoCapitalize="none" autoComplete="off" {...bind("username")} /></Field>
      <Field label="Role"><select {...bind("role")} disabled={self}>{Object.entries(ROLES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field></div>
    <Field label={u.id ? "New PIN (leave empty to keep the old one)" : "PIN"} hint="4 to 8 digits"><input type="password" inputMode="numeric" autoComplete="new-password" maxLength={8} required={!u.id} {...bind("pin")} /></Field>
    {u.id && !self && <label className="check"><input type="checkbox" checked={!!f.active} onChange={(e) => set("active", e.target.checked ? 1 : 0)} />Can log in</label>}
    <button className="b pri full" disabled={busy}>Save</button></form></Modal>;
}

/* ── Settings ── */
export function SettingsAdmin({ settings }) {
  const { run } = useUI(); const [busy, lock] = useBusy();
  const { f, bind } = useForm({ ...settings, expense_types: settings.expense_types.join(", ") });
  const save = (e) => { e.preventDefault(); lock(async () => { if (await run(() => api("/settings", "PATCH", f), "Settings saved")) location.reload(); }); };
  return (
    <>
      <div className="head"><h1>Settings</h1></div>
      <form onSubmit={save} style={{ maxWidth: 640 }}>
        <section className="panel" style={{ marginBottom: 16 }}><h2>Branding: TV header, login and printed bill</h2>
          <Field label="Hotel name"><input required maxLength={80} {...bind("hotel_name")} /></Field>
          <Field label="Line under the name on the TV"><input maxLength={100} {...bind("tagline")} /></Field>
          <Field label="Logo link" hint="An https:// link to a PNG or JPG"><input type="url" maxLength={500} {...bind("logo_url")} /></Field></section>
        <section className="panel" style={{ marginBottom: 16 }}><h2>Bill</h2>
          <Field label="Address"><textarea rows={2} maxLength={250} {...bind("address")} /></Field>
          <div className="two"><Field label="Phone"><input maxLength={40} {...bind("phone")} /></Field><Field label="GSTIN"><input maxLength={15} {...bind("gstin")} /></Field>
            <Field label="GST %"><input inputMode="decimal" required {...bind("gst_percent")} /></Field></div>
          <Field label="Last line on the bill"><input maxLength={200} {...bind("bill_footer")} /></Field></section>
        <section className="panel" style={{ marginBottom: 16 }}><h2>Expenses</h2><Field label="Expense types" hint="Separate with commas"><input required {...bind("expense_types")} /></Field></section>
        <button className="b pri" disabled={busy}>Save settings</button>
      </form>
    </>
  );
}
