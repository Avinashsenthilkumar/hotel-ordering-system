"use client";
import { useCallback, useState } from "react";
import { usePathname } from "next/navigation";
import { api, FOOD_STOCK } from "@/lib/client";
import { UIProvider, useLoad } from "./ui";
import { Logo, ROLES } from "./brand";
import { Clock } from "./clock";
import OrderPad from "./order-pad";
import { usePads } from "./pads";
import ActiveOrders from "./active-orders";
import Bills from "./bills";
import Expenses from "./expenses";
import Employees from "./employees";
import Reports from "./reports";
import Dashboard from "./dashboard";
import OrderHistory from "./order-history";
import { MenuAdmin, SettingsAdmin, TablesAdmin, UsersAdmin } from "./admin";
import { Kitchen, useNewOrderBeep } from "./kitchen";
import Stock from "./stock";

const POS = [
  ["order", "New Order", OrderPad],
  ["active", "Active Orders", ActiveOrders],
];
const STOCK = FOOD_STOCK ? [["stock", "Food Stock", Stock]] : [];
const NAV = {
  sales: [...POS, ["bills", "Bill Generated", Bills]],
  cashier: [...POS, ["history", "All Orders", OrderHistory], ["bills", "Billing & Payment", Bills], ["expenses", "Expenses", Expenses], ["employees", "Employees", Employees], ["reports", "Reports", Reports]],
  kitchen: [["orders", "Orders", Kitchen], ...STOCK],
  admin: [
    ["analytics", "Analytics", Dashboard], ...POS, ["bills", "Invoice & Payment", Bills], ["reports", "Reports", Reports],
    ["expenses", "Expenses", Expenses], ["employees", "Employees", Employees], ["history", "All Orders", OrderHistory],
    ["tables", "Tables", TablesAdmin], ["menu", "Menu Management", MenuAdmin], ...STOCK, ["users", "Staff PINs", UsersAdmin], ["settings", "Settings", SettingsAdmin],
  ],
};

export default function Workspace(props) {
  return <UIProvider><Inner {...props} /></UIProvider>;
}

function Inner({ area, user, settings }) {
  const nav = NAV[area];
  const slug = usePathname().split("/")[2];
  const [id, , View] = nav.find(([k]) => k === slug) || nav[0];
  // Kept here so switching tabs does not lose a half-taken order
  const padState = usePads(user.id);
  const [openBill, setOpenBill] = useState(null);
  const [fresh, setFresh] = useState(0);
  const go = useCallback((t) => { window.history.pushState(null, "", `/${area}/${t}`); window.scrollTo(0, 0); }, [area]);
  const live = useLoad(() => api(`/orders?scope=${area === "kitchen" ? "kitchen" : "active"}`), [area], 4000);
  useNewOrderBeep(live, area === "kitchen");
  const counts = {};
  if (live.data && area === "kitchen") counts.orders = live.data.filter((o) => o.status === "Preparing").length;
  else if (live.data) {
    counts.active = live.data.filter((o) => ["Draft", "Order Received", "Ready"].includes(o.status) && (user.role !== "sales" || o.mode === "dining")).length;
  }
  const n = (st) => (live.data || []).filter((o) => o.status === st).length;
  return (
    <div className={`shell a-${area}`}>
      <div className="stripe" />
      <div className="top">
        <div className="top1">
          <Logo /><div><p className="over">{ROLES[area].over}</p><h1>{area === "kitchen" ? "Live Orders" : area === "sales" ? "Service Dashboard" : settings.hotel_name}</h1></div>
          {area === "kitchen" && <Clock />}
          <div className="end">
            {user.role === "admin" && area !== "admin" && <a className="b sm tint" href="/admin">&larr; Back to Admin</a>}
            {area === "kitchen" && <div className="mini">{[["Cook", n("Preparing"), "blue"], ["Ready", n("Ready"), "green"], ["All", (live.data || []).length, "plain"]].map(([l, v, c]) => <div key={l} className={`c-${c}`}><b>{v}</b><span>{l}</span></div>)}</div>}
            <span className="who">{user.name}</span>
            {area !== "kitchen" && <button className="b sm tint rf" onClick={() => { live.reload(); setFresh((x) => x + 1); }}>Refresh</button>}
            <button className="b sm out" onClick={async () => { await api("/auth/logout", {}).catch(() => {}); location.href = "/staff"; }}>Logout</button>
          </div>
        </div>
        {nav.length > 1 && <nav className="tabs" aria-label="Sections">
          {nav.map(([k, label]) => (
            <button key={k} aria-current={k === id ? "page" : undefined} onClick={() => go(k)}>
              {label}{counts[k] > 0 && <span className="n">{counts[k]}</span>}
            </button>
          ))}
          {area === "admin" && <><a href="/kitchen">Kitchen</a><a href="/monitor">Display Board</a></>}
        </nav>}
      </div>
      <main className="main" style={area === "kitchen" && id === "orders" ? { padding: 0, display: "flex", flexDirection: "column" } : undefined}>
        <View key={`${id}-${fresh}`} tab={id} {...{ area, user, settings, live, go, ...padState, openBill, setOpenBill }} />
      </main>
    </div>
  );
}
