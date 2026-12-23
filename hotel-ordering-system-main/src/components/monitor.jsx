"use client";
import { useEffect, useRef, useState } from "react";
import { api, pref, shortId } from "@/lib/client";
import { Logo, ModeIcon } from "./brand";
import { useSettings } from "./settings";
import { Spinner, useLoad } from "./ui";

const SHOW = [["all", "All"], ["dining", "Dining"], ["parcel", "Parcel"]];
const TYPE = { dining: ["Dining", "t-orange"], parcel: ["Parcel", "t-gold"], bulk: ["Bulk", "t-gold"] };

export default function Monitor({ admin }) {
  const s = useSettings();
  const live = useLoad(() => api("/monitor"), [], 3000);
  const [show, setShow] = useState("all");
  const [fit, setFit] = useState(1000);
  const [page, setPage] = useState(0);
  const board = useRef(null);
  useEffect(() => {
    setShow(pref.get("tv-show", "all"));
    // A TV cannot be scrolled: count how many rows fit, then turn pages
    const size = () => {
      const b = board.current;
      if (!b) return;
      const row = b.querySelector("tbody tr")?.offsetHeight || 60, top = b.querySelector("thead")?.offsetHeight || 44;
      setFit(innerWidth <= 760 ? 1000 : Math.max(1, Math.floor((b.clientHeight - top - 4) / row)));
    };
    const ro = new ResizeObserver(size);
    ro.observe(board.current);
    const t = setInterval(() => setPage((p) => p + 1), 8000);
    const wake = () => !document.hidden && navigator.wakeLock?.request("screen").catch(() => {});
    wake(); document.addEventListener("visibilitychange", wake);
    return () => { ro.disconnect(); clearInterval(t); document.removeEventListener("visibilitychange", wake); };
  }, []);
  const all = live.data || [];
  const inView = (k) => all.filter((o) => k === "all" || o.mode === k);
  const rows = inView(show).sort((a, b) => (b.status === "Ready") - (a.status === "Ready") || (a.status === "Ready" ? new Date(b.ready_at) - new Date(a.ready_at) : 0));
  const ready = rows.filter((o) => o.status === "Ready");
  const pages = Math.max(1, Math.ceil(rows.length / fit)), pg = page % pages;
  const pick = (k) => { setShow(k); setPage(0); pref.set("tv-show", k); };
  return (
    <main className="tv">
      <div className="stripe" />
      <header>
        {admin && <a className="b sm tint a-admin" href="/admin">&larr; Back to Admin</a>}
        <div className="br"><Logo size={56} /><div><p className="over" style={{ color: "#E8541A", fontSize: 11 }}>Live Order Display</p><h1>{s.hotel_name}</h1>{s.tagline && <p>{s.tagline}</p>}</div></div>
        <div className="cnt">{[["Preparing", rows.length - ready.length, "blue"], ["Ready", ready.length, "green"], ["Total", rows.length, "plain"]].map(([l, v, c]) => <div key={l} className={`box c-${c}`}><b>{v}</b><span>{l}</span></div>)}</div>
      </header>
      <div className="pickl" role="group" aria-label="Show orders">
        {SHOW.map(([k, l]) => <button key={k} aria-pressed={show === k} onClick={() => pick(k)}>{l}<b>{inView(k).length}</b></button>)}
        {pages > 1 && <span>Page {pg + 1} of {pages}</span>}
      </div>
      <div className="board" ref={board}>
        {!live.data ? <Spinner text={live.error || "Loading orders..."} /> : rows.length === 0 ? <div className="empty" style={{ paddingTop: "14vh" }}><strong>No active {show === "all" ? "" : `${show} `}orders</strong>Orders will appear here as they come in</div>
          : <table>
            <thead><tr><th>Order No</th><th>Type</th><th>Table</th><th>Name</th><th>Status</th></tr></thead>
            <tbody>{rows.slice(pg * fit, pg * fit + fit).map((o) => { const ok = o.status === "Ready"; return (
              <tr key={o.id} className={ok ? "r" : ""}>
                <td><b>{shortId(o.id)}</b></td>
                <td><span className={`tag ${TYPE[o.mode][1]}`}><ModeIcon mode={o.mode} size={17} />{TYPE[o.mode][0]}</span></td>
                <td><b>{o.mode === "dining" ? o.table_no : "–"}</b></td>
                <td className="nm">{!o.customer || o.customer === `Table ${o.table_no}` ? "Walk-in" : o.customer}</td>
                <td><span className="pill"><i />{ok ? "READY" : "Preparing"}</span></td>
              </tr>); })}</tbody>
          </table>}
      </div>
      <footer><span>{live.error ? "Reconnecting..." : `${rows.length} orders in progress`}</span><span>
        <button onClick={() => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {})}>Full screen</button>
        <button onClick={async () => { await api("/auth/logout", {}).catch(() => {}); location.href = "/staff"; }}>Exit</button></span></footer>
    </main>
  );
}
