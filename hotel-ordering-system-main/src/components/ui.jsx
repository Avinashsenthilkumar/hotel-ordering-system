"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

export const Spinner = ({ text = "Loading..." }) => (
  <div className="empty"><div className="spinner" /><p style={{ marginTop: 12 }}>{text}</p></div>
);
export const ErrMsg = ({ msg, onRetry }) => (
  <div className="empty" role="alert">
    <p className="neg">{msg}</p>
    {onRetry && <button className="b" onClick={onRetry} style={{ marginTop: 12 }}>Try again</button>}
  </div>
);
export const Empty = ({ title, children }) => (
  <div className="empty"><strong>{title}</strong>{children && <p>{children}</p>}</div>
);

const LABEL = { "Order Received": "New from guest", Collected: "Served" };
const TONE = {
  Draft: "t-grey", "Order Received": "t-amber", Preparing: "t-blue", Ready: "t-green", Collected: "t-grey",
  Cancelled: "t-red", unpaid: "t-amber", paid: "t-green", void: "t-red",
};
const BILL = { unpaid: "Unpaid", paid: "Paid", void: "Cancelled" };
export const Tag = ({ s }) => <span className={`tag ${TONE[s]}`}>{LABEL[s] || BILL[s] || s}</span>;

export const Field = ({ label, children, hint }) => (
  <label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>
);
export function Seg({ value, onChange, options, label }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((o) => {
        const [v, l] = Array.isArray(o) ? o : [o, o];
        return <button type="button" key={v} aria-pressed={value === v} onClick={() => onChange(v)}>{l}</button>;
      })}
    </div>
  );
}

export function Modal({ title, onClose, children, wide }) {
  const ref = useRef(null);
  useEffect(() => { ref.current.showModal(); }, []);
  return (
    <dialog ref={ref} className={wide ? `wide ${wide === true ? "" : wide}` : ""} onClose={onClose} onMouseDown={(e) => e.target === ref.current && ref.current.close()}>
      <div className="modal">
        <header><h2>{title}</h2><button className="b quiet" onClick={() => ref.current.close()}>Close</button></header>
        {children}
      </div>
    </dialog>
  );
}

/* ── toasts + ask ── */
// Top layer, so a message is visible above an open dialog too
const pop = (el) => { if (el?.showPopover && !el.matches(":popover-open")) el.showPopover(); };
const UI = createContext(null);
export const useUI = () => useContext(UI);
export function UIProvider({ children }) {
  const [toast, setToast] = useState(null);
  const [q, setQ] = useState(null);
  const timer = useRef();
  const say = useCallback((msg, bad) => {
    clearTimeout(timer.current);
    setToast({ msg, bad });
    timer.current = setTimeout(() => setToast(null), bad ? 6000 : 3000);
  }, []);
  /** ask({title, body, yes, reason}) -> true / reason text, or null when closed */
  const ask = useCallback((opts) => new Promise((resolve) => setQ({ ...opts, resolve })), []);
  /** Run an action and show its error; returns undefined when it failed */
  const run = useCallback(async (fn, ok) => {
    try {
      const r = await fn();
      if (ok) say(ok);
      return r ?? true;
    } catch (e) { say(e.message, true); }
  }, [say]);
  const [ui] = useState({ say, ask, run });
  const close = (v) => { q.resolve(v); setQ(null); };
  return (
    <UI value={ui}>
      {children}
      {q && (
        <Modal title={q.title} onClose={() => close(null)}>
          <form onSubmit={(e) => { e.preventDefault(); close(q.reason ? new FormData(e.target).get("r") : true); }}>
            {q.body && <p style={{ marginBottom: 14 }}>{q.body}</p>}
            {q.reason && <Field label={q.reason}><input name="r" required maxLength={200} autoFocus /></Field>}
            <button className={`b ${q.danger ? "danger" : "pri"} full`}>{q.yes || "Yes"}</button>
          </form>
        </Modal>
      )}
      <div aria-live="polite">{toast && <div popover="manual" ref={pop} key={toast.msg} className={`toast ${toast.bad ? "bad" : ""}`}>{toast.msg}</div>}</div>
    </UI>
  );
}

/** Load now, then again every `ms`. Pauses while the tab is hidden. */
export function useLoad(fn, deps = [], ms = 0) {
  const [state, set] = useState({ data: null, error: "" });
  const seq = useRef(0);
  const cb = useCallback(fn, deps); // eslint-disable-line react-hooks/exhaustive-deps
  const reload = useCallback(async () => {
    const n = ++seq.current;
    try {
      const data = await cb();
      if (n === seq.current) set({ data, error: "" });
    } catch (e) {
      if (n === seq.current) set((s) => ({ ...s, error: e.message }));
    }
  }, [cb]);
  useEffect(() => {
    reload();
    if (!ms) return;
    const t = setInterval(() => !document.hidden && reload(), ms);
    const wake = () => !document.hidden && reload();
    document.addEventListener("visibilitychange", wake);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", wake); };
  }, [reload, ms]);
  return { ...state, reload };
}
export function Loaded({ state, children }) {
  if (state.data == null) return state.error ? <ErrMsg msg={state.error} onRetry={state.reload} /> : <Spinner />;
  return <>{state.error && <p className="offline" role="alert">{state.error} Showing the last update.</p>}{children(state.data)}</>;
}

/** Form helper: controlled fields from one object */
export function useForm(init) {
  const [f, setF] = useState(init);
  const bind = (k) => ({ value: f[k] ?? "", onChange: (e) => setF((x) => ({ ...x, [k]: e.target.value })) });
  return { f, setF, set: (k, v) => setF((x) => ({ ...x, [k]: v })), bind };
}
export function useBusy() {
  const [busy, set] = useState(false);
  const lock = useRef(false);
  const go = async (fn) => {
    if (lock.current) return;
    lock.current = true; set(true);
    try { return await fn(); } finally { lock.current = false; set(false); }
  };
  return [busy, go];
}
