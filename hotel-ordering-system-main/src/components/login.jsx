"use client";
import { useState } from "react";
import { api } from "@/lib/client";
import { useSettings } from "./settings";
import { Field, useBusy } from "./ui";

export default function Login() {
  const s = useSettings();
  const [err, setErr] = useState("");
  const [busy, go] = useBusy();
  const submit = (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.target));
    go(async () => {
      try {
        const u = await api("/auth/login", d);
        location.href = `/${u.role}`;
        await new Promise(() => {}); // stay busy until the page changes
      } catch (x) { setErr(x.message); }
    });
  };
  return (
    <main className="login">
      <form onSubmit={submit}>
        {s.logo_url && <img src={s.logo_url} alt="" />}
        <h1>{s.hotel_name}</h1>
        <p className="mute">Staff login</p>
        <div className="panel">
          <Field label="Username"><input name="username" autoComplete="username" autoCapitalize="none" required autoFocus /></Field>
          <Field label="PIN"><input name="pin" type="password" inputMode="numeric" autoComplete="current-password" maxLength={8} required /></Field>
          {err && <p className="neg" role="alert" style={{ marginBottom: 12 }}>{err}</p>}
          <button className="b pri full big" disabled={busy}>{busy ? "Logging in..." : "Log in"}</button>
        </div>
      </form>
    </main>
  );
}
