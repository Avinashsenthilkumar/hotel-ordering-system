"use client";
import { useEffect, useRef } from "react";
import { api, dateTime, place, printKot, time } from "@/lib/client";
import { ModeIcon, Pic } from "./brand";
import { useNow } from "./clock";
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

/** Rings for each new order, whichever kitchen tab is open */
export function useNewOrderBeep(live, on) {
  const seen = useRef(null);
  useEffect(() => {
    if (!on || !live.data) return;
    if (seen.current && live.data.some((o) => o.status === "Preparing" && !seen.current.has(o.id))) beep();
    seen.current = new Set([...(seen.current || []), ...live.data.map((o) => o.id)]);
  }, [live.data, on]);
}

/** One screen: preparing on the left, ready on the right. Marking ready prints the slip. */
export function Kitchen({ live }) {
  const { run, say } = useUI();
  const [busy, lock] = useBusy();
  const now = useNow();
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
    const sec = now ? Math.max(0, Math.floor((now - new Date(o.confirmed_at || o.created_at)) / 1000)) : 0;
    const col = o.due_at ? "#A8876E" : sec > 900 ? "#C62828" : sec > 480 ? "#E65100" : "#1A8F6B";
    return (
      <article key={o.id} className={`oc ${ready ? "r" : ""}`}>
        <div className="ord">
          <div className="row"><div><span className="oid">{o.id}</span><p className="mute">{o.customer}{o.staff_name && ` · via ${o.staff_name}`}</p></div>
            {ready ? <p className="tm" style={{ color: "#1A8F6B" }}>{time(o.ready_at)}<small>ready at</small></p>
              : <p className="tm" style={{ color: col }}>{sec < 60 ? `${sec}s` : sec < 3600 ? `${Math.floor(sec / 60)}m ${sec % 60}s` : `${Math.floor(sec / 3600)}h ${Math.floor(sec / 60) % 60}m`}<small>elapsed</small></p>}</div>
          <p className="where"><span><ModeIcon mode={o.mode} />{place(o)}</span><span className="mute">{o.items.reduce((s, i) => s + i.qty, 0)} items</span></p>
        </div>
        <div className="ord">
          {o.due_at && <p className="note">Needed by {dateTime(o.due_at)}</p>}
          <ul className="items">{o.items.map((i) => <li key={i.id}><Pic src={i.img} />{i.name}<b>x{i.qty}</b></li>)}</ul>
          {o.note && <p className="note">{o.note}</p>}
        </div>
        <footer>{ready ? <>
          <button className="b" disabled={busy} onClick={() => run(() => printKot(o.id))}>Print slip again</button>
          <button className="b" disabled={busy} onClick={() => act(o, "recall", "Moved back to preparing")}>Not ready yet</button>
        </> : <button className="b pri big" disabled={busy} onClick={() => act(o, "ready", `${o.id} is ready, printing slip`)}>Ready &amp; Print Slip &rarr;</button>}</footer>
      </article>
    );
  };
  return <Loaded state={live}>{(all) => {
    const cooking = all.filter((o) => o.status === "Preparing");
    const ready = all.filter((o) => o.status === "Ready").sort((a, b) => new Date(b.ready_at) - new Date(a.ready_at));
    const col = (title, rows, none) => <section><h2><i />{title}<b>{rows.length}</b></h2>{rows.length ? <div className="list">{rows.map(card)}</div> : <Empty title={none} />}</section>;
    return <div className="kan">{col("Preparing", cooking, "No orders to prepare")}{col("Ready", ready, "Nothing ready yet")}</div>;
  }}</Loaded>;
}
