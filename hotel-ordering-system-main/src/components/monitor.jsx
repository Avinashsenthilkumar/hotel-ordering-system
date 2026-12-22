"use client";
import { useEffect, useRef, useState } from "react";
import { api, pref, shortId } from "@/lib/client";
import { Logo, ModeIcon } from "./brand";
import { clock, longDay, useNow } from "./clock";
import { useSettings } from "./settings";
import { Spinner, useLoad } from "./ui";

const SHOW = [["all", "All"], ["dining", "Dining"], ["parcel", "Parcel"]];
const TYPE = { dining: ["Dining", "t-orange"], parcel: ["Parcel", "t-gold"], bulk: ["Bulk", "t-gold"] };
const STEPS = [["Confirmed", "#E65100"], ["Preparing", "#1565C0"], ["READY", "#1A8F6B"]];
const CARD_W = 320, CARD_H = 232, GAP = 18;

export default function Monitor() {
  const s = useSettings();
  const live = useLoad(() => api("/monitor"), [], 3000);
  const now = useNow();
  const [show, setShow] = useState("all");
  const [fit, setFit] = useState(1000);
  const [page, setPage] = useState(0);
  const board = useRef(null);
  useEffect(() => {
    setShow(pref.get("tv-show", "all"));
    // A TV cannot be scrolled: count how many cards fit, then turn pages
    const size = () => {
      const b = board.current;
      if (!b) return;
      const cs = getComputedStyle(b);
      const w = b.clientWidth - parseFloat(cs.paddingLeft) * 2, h = b.clientHeight - parseFloat(cs.paddingTop) * 2;
      setFit(innerWidth <= 760 ? 1000 : Math.max(1, Math.floor((w + GAP) / (CARD_W + GAP))) * Math.max(1, Math.floor((h + GAP) / (CARD_H + GAP))));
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
  const where = (o) => (o.mode === "dining" ? `Table ${o.table_no}` : TYPE[o.mode][0]);
  return (
    <main className="tv">
      <div className="stripe" />
      <header>
        <div className="br"><Logo size={56} /><div><p className="over" style={{ color: "#E8541A", fontSize: 11 }}>Live Order Display</p><h1>{s.hotel_name}</h1>{s.tagline && <p>{s.tagline}</p>}</div></div>
        <div className="cnt">{[["Preparing", rows.length - ready.length, "blue"], ["Ready", ready.length, "green"], ["Total", rows.length, "plain"]].map(([l, v, c]) => <div key={l} className={`box c-${c}`}><b>{v}</b><span>{l}</span></div>)}</div>
        <div className="ck"><div><b>{clock(now)}</b><span>{longDay(now)}</span></div></div>
      </header>
      {ready.length > 0 && <div className="tick"><i />READY &mdash; {ready.map((o) => `${shortId(o.id)} ${where(o)}`).join("   ·   ")}</div>}
      <div className="pickl" role="group" aria-label="Show orders">
        {SHOW.map(([k, l]) => <button key={k} aria-pressed={show === k} onClick={() => pick(k)}>{l}<b>{inView(k).length}</b></button>)}
        {pages > 1 && <span>Page {pg + 1} of {pages}</span>}
      </div>
      <div className="board" ref={board}>
        {!live.data ? <Spinner text={live.error || "Loading orders..."} /> : rows.length === 0 ? <div className="empty" style={{ paddingTop: "14vh" }}><strong>No active {show === "all" ? "" : `${show} `}orders</strong>Orders will appear here as they come in</div>
          : <div className="grid">{rows.slice(pg * fit, pg * fit + fit).map((o) => {
            const at = o.status === "Ready" ? 2 : 1;
            return <article key={o.id} className={`tc ${at === 2 ? "r" : ""}`}>
              <div className="hd"><div><span className={`tag ${TYPE[o.mode][1]}`}><ModeIcon mode={o.mode} />&nbsp;{TYPE[o.mode][0]}</span><b>{shortId(o.id)}</b><strong>{o.mode === "dining" ? `Table ${o.table_no}` : "Counter pickup"}</strong></div>
                <span className="pill"><i />{at === 2 ? "READY" : "Preparing"}</span></div>
              <div className="steps">{STEPS.flatMap(([l, c], i) => [
                i > 0 && <hr key={`h${l}`} style={i <= at ? { background: STEPS[i - 1][1] } : undefined} />,
                <div key={l} style={{ color: i <= at ? c : "#C4A882" }}><i style={i <= at ? { background: c, borderColor: c, boxShadow: i === at ? `0 0 0 5px ${c}22` : "none" } : undefined}>
                  {i < at ? <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg> : i === at && <span style={{ width: 8, height: 8, borderRadius: 8, background: "#fff" }} />}</i>{l}</div>])}</div>
            </article>;
          })}</div>}
      </div>
      <footer><span>{live.error ? "Reconnecting..." : `${rows.length} orders in progress`}</span><span>
        <button onClick={() => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {})}>Full screen</button>
        <button onClick={async () => { await api("/auth/logout", {}).catch(() => {}); location.href = "/staff"; }}>Exit</button></span></footer>
    </main>
  );
}
