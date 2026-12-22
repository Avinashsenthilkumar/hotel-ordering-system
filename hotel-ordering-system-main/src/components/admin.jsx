"use client";
import { useState } from "react";
import { api, rs, time } from "@/lib/client";
import { Boxes, Pic } from "./brand";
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
      <div className="head"><h1>Menu Management</h1><input type="search" placeholder="Search item" aria-label="Search item" value={find} onChange={(e) => setFind(e.target.value)} /><button className="b pri" onClick={() => setEdit({})}>+ Add Item</button></div>
      <Loaded state={list}>{(all) => {
        const rows = all.filter((m) => `${m.name} ${m.category}`.toLowerCase().includes(find.toLowerCase()));
        return <><Boxes items={[["Total Items", all.length, "plain"], ["Available", all.filter((m) => m.available).length, "green"], ["Unavailable", all.filter((m) => !m.available).length, "red"]]} />
          <div className="panel flush"><table className="t"><thead><tr><th>Image</th><th>Name</th><th>Category</th><th className="num">Price</th><th>Available</th><th /></tr></thead>
          <tbody>{rows.map((m) => <tr key={m.id}><td><Pic src={m.img} /></td><td><b>{m.name}</b><div className="mute">{m.description}</div></td><td><span className="tag t-orange">{m.category}</span></td><td className="num oid">{rs(m.price)}</td>
            <td><label className="tog"><input type="checkbox" aria-label={`${m.name} available`} checked={!!m.available} onChange={() => flip(m)} /><i /></label></td>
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
      <div className="head"><h1>Table Status Board</h1><form className="row" onSubmit={add}><input required maxLength={10} placeholder="T21" aria-label="New table number" value={no} onChange={(e) => setNo(e.target.value)} style={{ width: 110 }} /><button className="b pri">+ Add Table</button></form></div>
      <Loaded state={list}>{(rows) => {
        const free = rows.filter((t) => t.status === "free").length;
        return <><Boxes cls="wide3" items={[["Tables Free", free, "green"], ["Tables Occupied", rows.length - free, "orange"], ["Total Tables", rows.length, "plain"]]} />
          <div className="tables">{rows.map((t) => { const occ = t.status !== "free"; return (
            <div key={t.table_no} className={`tbl ${occ ? "occ" : ""}`}>
              <div className="row"><b className="no">{t.table_no}</b><span className={`tag sp ${occ ? "t-orange" : "t-green"}`} style={{ fontSize: 11 }}>{occ ? "Occupied" : "Free"}</span></div>
              {occ ? <><strong>{t.guest_name || "Guest"}</strong>{t.guest_phone && <p>{t.guest_phone}</p>}{t.orders.length > 0 && <p>{t.orders.length} open order{t.orders.length > 1 ? "s" : ""} · {rs(t.total)}</p>}{t.occupied_at && <p>Since {time(t.occupied_at)}</p>}</> : "Available"}
              <div className="acts"><button className="b sm" onClick={() => copy(t)}>QR link</button>{!occ ? <button className="b sm warn" onClick={() => act(t, true)}>Delete</button> : !t.orders.length && <button className="b sm go" onClick={() => act(t)}>Mark as Free</button>}</div>
            </div>); })}</div>
          <p className="mute" style={{ marginTop: 16 }}>A table becomes free by itself once its bill is paid. The QR link opens the guest menu for that table.</p></>;
      }}</Loaded>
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
      <div className="head"><h1>Staff PIN Management</h1><button className="b pri" onClick={() => setEdit({})}>+ Add Staff</button></div>
      <Loaded state={list}>{(rows) => <>
        {rows.some((u) => u.default_pin && u.active) && <p className="note" role="alert">Some staff still use the starting PIN. Change them before going live: anyone can guess 1234 or 9999.</p>}
        <div className="panel flush"><table className="t"><thead><tr><th>Name</th><th>Role</th><th>PIN</th><th /></tr></thead>
          <tbody>{rows.map((u) => <tr key={u.id}><td><b>{u.name}</b>{!u.active && <> <span className="tag t-grey">Switched off</span></>}</td><td><span className="tag t-grey">{ROLES[u.role]}</span></td><td>{u.default_pin ? <b className="neg">Starting PIN</b> : "Changed"}</td><td className="num"><button className="b sm" onClick={() => setEdit(u)}>Edit</button></td></tr>)}</tbody></table></div></>}</Loaded>
      {edit && <UserForm u={edit} self={edit.id === user.id} onClose={() => setEdit(null)} onDone={() => { setEdit(null); list.reload(); }} />}
    </>
  );
}
function UserForm({ u, self, onDone, onClose }) {
  const { run } = useUI(); const [busy, lock] = useBusy();
  const { f, set, bind } = useForm({ name: "", role: "sales", active: 1, ...u, pin: "" });
  const save = (e) => { e.preventDefault(); lock(async () => (await run(() => (u.id ? api(`/users/${u.id}`, "PUT", f) : api("/users", f)), "Saved")) && onDone()); };
  return <Modal title={u.id ? `Edit ${u.name}` : "Add staff"} onClose={onClose}><form onSubmit={save}>
    <Field label="Name"><input required maxLength={100} {...bind("name")} /></Field>
    <Field label="Role"><select {...bind("role")} disabled={self}>{Object.entries(ROLES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
    <Field label={u.id ? "New PIN (leave empty to keep the old one)" : "PIN"} hint="4 to 8 digits. Each person needs a different PIN; it shows who took the order."><input type="password" inputMode="numeric" autoComplete="new-password" maxLength={8} required={!u.id} {...bind("pin")} /></Field>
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
