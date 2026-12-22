"use client";
import { useState } from "react";
import { api } from "@/lib/client";
import { Logo, ROLES } from "./brand";
import { useSettings } from "./settings";
import { useBusy } from "./ui";

export default function Login() {
  const s = useSettings();
  const [role, setRole] = useState(null);
  if (role) return <Pin role={role} onBack={() => setRole(null)} />;
  return (
    <main className="portal">
      <div className="stripe" />
      <div className="fu"><Logo size={76} /><p className="over">{s.hotel_name}</p><h1>Staff Portal</h1><p className="sub">Select your role to get started</p></div>
      <div className="roles fu">
        {Object.entries(ROLES).map(([k, r]) => <button key={k} className={`role a-${k}`} onClick={() => setRole(k)}><div className="ico">{r.icon(30)}</div><b>{r.title}</b><span>{r.sub}</span></button>)}
      </div>
      <p style={{ marginTop: 36, fontSize: 13, color: "#C4A882" }}>&copy; {new Date().getFullYear()} {s.hotel_name}</p>
    </main>
  );
}

function Pin({ role, onBack }) {
  const r = ROLES[role];
  const [pin, setPin] = useState("");
  const [err, setErr] = useState("");
  const [busy, go] = useBusy();
  const submit = (e) => {
    e.preventDefault();
    if (!pin) return setErr("Please enter your PIN");
    go(async () => {
      try {
        const u = await api("/auth/login", { role, pin });
        location.href = `/${u.role}`;
        await new Promise(() => {}); // stay busy until the page changes
      } catch (x) { setErr(x.message); setPin(""); }
    });
  };
  return (
    <main className={`portal a-${role}`}>
      <div className="stripe" />
      <form className="pin fu" onSubmit={submit}>
        <button type="button" className="back" onClick={onBack}>&larr; Back</button>
        <div className="ico">{r.icon(30)}</div>
        <h1>{r.title} Access</h1><p className="sub">Enter your staff PIN to continue</p>
        <div className="card">
          <input className="input" type="password" inputMode="numeric" autoComplete="off" aria-label="PIN" placeholder="Enter PIN" maxLength={8} autoFocus value={pin} onChange={(e) => { setPin(e.target.value.replace(/\D/g, "")); setErr(""); }} />
          {err && <p className="bad" role="alert">{err}</p>}
          <button className="b pri full big" disabled={busy}>{busy ? "Verifying..." : `Enter ${r.title} →`}</button>
        </div>
      </form>
    </main>
  );
}
