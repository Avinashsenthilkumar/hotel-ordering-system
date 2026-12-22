"use client";
import { useSettings } from "./settings";

const P = (c) => ({ stroke: c, strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round" });
/** Role look: name, one line, colour and icon. Same artwork as v2. */
export const ROLES = {
  admin: { title: "Admin", over: "Admin Panel", sub: "Full access: reports, menu, tables & staff", icon: (s) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" {...P("#E8541A")}><path d="M12 2L4 6v5c0 5.25 3.5 10.15 8 11.5C16.5 21.15 20 16.25 20 11V6l-8-4z" fill="#E8541A" fillOpacity=".15" /><circle cx="12" cy="10" r="2.5" fill="#E8541A" fillOpacity=".3" /><path d="M7.5 17c0-2.5 2-4.5 4.5-4.5s4.5 2 4.5 4.5" /></svg> },
  cashier: { title: "Cashier", over: "Cash Counter", sub: "Orders, billing, payments & expenses", icon: (s) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" {...P("#1A8F6B")}><rect x="3" y="6" width="18" height="12" rx="2" fill="#1A8F6B" fillOpacity=".15" /><circle cx="12" cy="12" r="2.6" fill="#1A8F6B" fillOpacity=".3" /><path d="M6.5 9.5v5M17.5 9.5v5" /></svg> },
  sales: { title: "Sales", over: "Service Station", sub: "Take table orders & generate bills", icon: (s) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" {...P("#6B3FA0")}><path d="M5 16c0-4 3.13-7 7-7s7 3 7 7" fill="#6B3FA0" fillOpacity=".12" /><path d="M3 18h18M10 20h4" /><circle cx="12" cy="7" r="2" fill="#6B3FA0" fillOpacity=".3" /></svg> },
  kitchen: { title: "Kitchen", over: "Kitchen Station", sub: "Prepare live orders & print slips", icon: (s) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" {...P("#1565C0")}><path d="M8 11V9a4 4 0 118 0v2" /><rect x="6" y="11" width="12" height="8" rx="1" fill="#1565C0" fillOpacity=".12" /><path d="M9.5 15.5h5M9.5 18h3" /></svg> },
  monitor: { title: "Display Board", over: "Display", sub: "Wall TV showing live order status", icon: (s) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" {...P("#1A8F6B")}><rect x="2" y="3" width="20" height="14" rx="2" fill="#1A8F6B" fillOpacity=".12" /><path d="M6 8h12M6 11h8M6 14h5" /><path d="M8 21h8M12 17v4" /></svg> },
};

export function Logo({ size = 44 }) {
  const { logo_url } = useSettings();
  const box = { width: size, height: size, borderRadius: size * 0.28 };
  if (logo_url) return <span className="logo img" style={box}><img src={logo_url} alt="" /></span>;
  return <span className="logo" style={box}><svg width={size * 0.54} height={size * 0.54} viewBox="0 0 24 24" fill="none"><path d="M3 10.5L12 3l9 7.5V21a1 1 0 01-1 1H4a1 1 0 01-1-1V10.5z" fill="rgba(255,255,255,.25)" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" /><rect x="9" y="12" width="6" height="10" rx=".5" fill="rgba(255,255,255,.4)" stroke="#fff" strokeWidth="1.2" /></svg></span>;
}
export const ModeIcon = ({ mode, size = 15 }) => mode === "dining"
  ? <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#E8541A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 11l1-7h16l1 7" /><path d="M3 11h18v2a4 4 0 01-4 4H7a4 4 0 01-4-4v-2z" /></svg>
  : <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#D4841A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 8l-9-5-9 5v8l9 5 9-5V8z" /><path d="M12 3v18M3 8l9 5 9-5" /></svg>;
/** Food photo that disappears if the link is broken */
export const Pic = ({ src }) => (src ? <img src={src} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} /> : null);
export const Boxes = ({ items, cls = "" }) => <div className={`boxes ${cls}`}>{items.map(([l, v, c]) => <div key={l} className={`box c-${c}`}><b>{v}</b><span>{l}</span></div>)}</div>;
