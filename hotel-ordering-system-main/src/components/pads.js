"use client";
import { useCallback, useEffect, useState } from "react";
import { pref } from "@/lib/client";

export const emptyPad = {
  mode: "dining", table: "", cart: {}, editing: null, customer: "", phone: "", note: "",
  due_at: "", advance: "", advance_method: "Cash",
};
const toLocal = (d) => { const x = new Date(d); return new Date(x - x.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
/** Open a saved order for editing */
export const padFrom = (o) => ({
  ...emptyPad, mode: o.mode, table: o.table_no, editing: o.id, note: o.note,
  customer: o.customer === `Table ${o.table_no}` || o.customer === "Walk-in" ? "" : o.customer, phone: o.phone,
  due_at: o.due_at ? toLocal(o.due_at) : "", cart: Object.fromEntries(o.items.map((i) => [i.item_id, i.qty])),
});

export const isBlank = (p) => !p.editing && !p.table && !p.customer && !p.phone && !p.note && !Object.keys(p.cart).length;
const withKey = (p) => ({ ...p, key: `${Date.now()}-${Math.random()}` });
const same = (a, b) => (b.editing ? a.editing === b.editing : b.mode === "dining" && b.table && !a.editing && a.mode === "dining" && a.table === b.table);
const start = { list: [{ ...emptyPad, key: "first" }], cur: "first" };

/** Several orders being taken at once, one tab each. Kept on this device, so a refresh does not lose them. */
export function usePads(userId) {
  const [s, setS] = useState(start);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const old = pref.get(`pads-${userId}`, null);
    if (old?.list?.length && old.list.some((p) => p.key === old.cur)) setS(old);
    setLoaded(true);
  }, [userId]);
  useEffect(() => { if (loaded) pref.set(`pads-${userId}`, s); }, [s, loaded, userId]);

  const setPad = useCallback((v) => setS((x) => ({
    ...x, list: x.list.map((p) => (p.key === x.cur ? { ...(typeof v === "function" ? v(p) : v), key: p.key } : p)),
  })), []);
  const showPad = useCallback((cur) => setS((x) => ({ ...x, cur })), []);
  /** Go to the tab that already has this order or table, or open a new one */
  const openPad = useCallback((next = emptyPad) => setS((x) => {
    const hit = x.list.find((p) => (isBlank(next) ? isBlank(p) : same(p, next)));
    if (hit) return { ...x, cur: hit.key };
    const p = withKey(next);
    return { list: [...x.list.filter((q) => !isBlank(q)), p], cur: p.key };
  }), []);
  const closePad = useCallback((key) => setS((x) => {
    const list = x.list.filter((p) => p.key !== key);
    if (x.cur !== key && list.length) return { ...x, list };
    // The order on screen is finished: start at the table picker, the other tabs stay open
    const p = list.find(isBlank) || withKey(emptyPad);
    return { list: list.includes(p) ? list : [...list, p], cur: p.key };
  }), []);
  return { pads: s.list, pad: s.list.find((p) => p.key === s.cur), setPad, showPad, openPad, closePad };
}
