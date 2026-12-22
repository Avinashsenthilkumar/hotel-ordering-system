"use client";
import { useEffect, useState } from "react";
/** Current time, ticking. null until the page is in the browser. */
export function useNow(ms = 1000) {
  const [now, set] = useState(null);
  useEffect(() => { set(new Date()); const t = setInterval(() => set(new Date()), ms); return () => clearInterval(t); }, [ms]);
  return now;
}
export const clock = (d) => (d ? d.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", second: "2-digit" }) : "");
export const longDay = (d) => (d ? d.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", weekday: "long", day: "numeric", month: "long", year: "numeric" }) : "");
export function Clock() { return <p className="clock">{clock(useNow())}</p>; }
