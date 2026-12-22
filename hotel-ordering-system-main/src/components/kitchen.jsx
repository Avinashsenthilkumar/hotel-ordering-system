"use client";
import { useEffect, useRef, useState } from "react";
import { api, dateTime, place, printKot, shortId, time } from "@/lib/client";
import { Empty, Loaded, useBusy, useUI } from "./ui";

function beep() {
  try {
    const c = new AudioContext();
    [0, 0.22].forEach((t) => {
      const o = c.createOscillator(), g = c.createGain();
      o.frequency.value = 880; g.gain.value = 0.25;
      o.connect(g).connect(c.destination); o.start(c.currentTime + t); o.stop(c.currentTime + t + 0.15);
    });
    setTimeout(() => c.close(), 800);
  } catch {}
}

/** One screen: what to cook on top, what is ready below. Marking ready prints the slip. */
export function Kitchen({ live }) {
  const { run, say } = useUI();
  const [busy, lock] = useBusy();
  const [now, setNow] = useState(() => Date.now());
  const seen = useRef(null);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 15000); return () => clearInterval(t); }, []);
  useEffect(() => {
    if (!live.data) return;
    if (seen.current && live.data.some((o) => o.status === "Preparing" && !seen.current.has(o.id))) beep();
    seen.current = new Set([...(seen.current || []), ...live.data.map((o) => o.id)]);
  }, [live.data]);
  const act = (o, action, msg) => lock(async () => {
    const done = await run(() => api(`/orders/${o.id}/action`, { action }));
    if (done) {
      say(msg);
      if (action === "ready") await run(() => printKot(o.id));
    }
    await live.reload();
  });
  const card = (o) => {
    const ready = o.status === "Ready";
    const min = Math.max(0, Math.floor((now - new Date(o.confirmed_at || o.created_at)) / 60000));
    return (
      <article key={o.id} className={`oc ${!ready && min >= 15 && !o.due_at ? "late" : ""} ${ready ? "done" : ""}`}>
        <header><h2>{place(o)}</h2><b>{shortId(o.id)}</b><b className="sp">{ready ? `Ready ${time(o.ready_at)}` : `${min} min`}</b></header>
        <div className="ord">
          {o.due_at && <p className="note">Needed by {dateTime(o.due_at)}</p>}
          <ul>{o.items.map((i) => <li key={i.id}><b>{i.qty}×</b>{i.name}</li>)}</ul>
          {o.note && <p className="note">{o.note}</p>}
          <span className="mute">{o.staff_name || "Guest order"}</span>
        </div>
        <footer>{ready ? <>
          <button className="b" disabled={busy} onClick={() => run(() => printKot(o.id))}>Print slip again</button>
          <button className="b" disabled={busy} onClick={() => act(o, "recall", "Moved back to preparing")}>Not ready yet</button>
        </> : <button className="b go big" disabled={busy} onClick={() => act(o, "ready", `${shortId(o.id)} is ready, printing slip`)}>Ready, print slip</button>}</footer>
      </article>
    );
  };
  return (
    <div className="kit">
      <Loaded state={live}>{(all) => {
        const cooking = all.filter((o) => o.status === "Preparing");
        const ready = all.filter((o) => o.status === "Ready").sort((a, b) => new Date(b.ready_at) - new Date(a.ready_at));
        return <>
          <div className="head"><h1>Preparing ({cooking.length})</h1></div>
          {cooking.length ? <div className="cards">{cooking.map(card)}</div>
            : <Empty title="No orders to prepare">New orders show up here once sales or the cashier confirms them.</Empty>}
          {ready.length > 0 && <><div className="head" style={{ marginTop: 28 }}><h1>Ready to serve ({ready.length})</h1></div><div className="cards">{ready.map(card)}</div></>}
        </>;
      }}</Loaded>
    </div>
  );
}
