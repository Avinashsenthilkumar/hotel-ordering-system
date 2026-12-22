"use client";
import { useEffect, useState } from "react";
import { api, MODE, shortId, time } from "@/lib/client";
import { useSettings } from "./settings";
import { useLoad } from "./ui";

const PER = 10;
export default function Monitor() {
  const s = useSettings();
  const live = useLoad(() => api("/monitor"), [], 3000);
  const [now, setNow] = useState(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    setNow(new Date());
    const a = setInterval(() => setNow(new Date()), 5000), b = setInterval(() => setTick((t) => t + 1), 8000);
    // Keep the TV awake where the browser supports it
    const wake = () => !document.hidden && navigator.wakeLock?.request("screen").catch(() => {});
    wake(); document.addEventListener("visibilitychange", wake);
    return () => { clearInterval(a); clearInterval(b); document.removeEventListener("visibilitychange", wake); };
  }, []);
  const all = live.data || [];
  const col = (title, status) => {
    // Newest ready order first, longest-waiting preparing order first
    const rows = all.filter((o) => o.status === status).sort((a, b) => (status === "Ready" ? new Date(b.ready_at) - new Date(a.ready_at) : 0));
    const pages = Math.max(1, Math.ceil(rows.length / PER)), pg = tick % pages;
    return <div className="col"><h2>{title}{pages > 1 && <small>{pg + 1} of {pages}</small>}</h2>
      <ul>{rows.slice(pg * PER, pg * PER + PER).map((o) => <li key={o.id}><b>{shortId(o.id)}</b><span>{o.mode === "dining" ? `Table ${o.table_no}` : MODE[o.mode]}</span></li>)}</ul></div>;
  };
  return (
    <main className="tv">
      <header>{s.logo_url && <img src={s.logo_url} alt="" />}<div><h1>{s.hotel_name}</h1>{s.tagline && <p>{s.tagline}</p>}</div><time>{now && time(now)}</time></header>
      <section>{col("Preparing", "Preparing")}{col("Ready", "Ready")}</section>
      <footer><span>{live.error ? "Reconnecting..." : ""}</span><span>
        <button onClick={() => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {})}>Full screen</button>
        <button onClick={async () => { await api("/auth/logout", {}).catch(() => {}); location.href = "/staff"; }}>Log out</button></span></footer>
    </main>
  );
}
