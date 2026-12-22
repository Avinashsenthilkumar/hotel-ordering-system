"use client";
import { useCallback, useState } from "react";
import { usePathname } from "next/navigation";
import { api } from "@/lib/client";
import { UIProvider, useLoad } from "./ui";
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
import { Kitchen } from "./kitchen";

const POS = [
  ["order", "New Order", OrderPad],
  ["active", "Active Orders", ActiveOrders],
];
const NAV = {
  sales: [...POS, ["bills", "Bill Generated", Bills]],
  cashier: [...POS, ["bills", "Billing & Payment", Bills], ["expenses", "Expenses", Expenses], ["employees", "Employees", Employees], ["reports", "Reports", Reports]],
  kitchen: [["orders", "Orders", Kitchen]],
  admin: [
    ["dashboard", "Dashboard", Dashboard], ...POS, ["bills", "Billing & Payment", Bills], ["reports", "Reports", Reports],
    ["expenses", "Expenses", Expenses], ["employees", "Employees", Employees], ["history", "All Orders", OrderHistory],
    ["tables", "Tables", TablesAdmin], ["menu", "Menu", MenuAdmin], ["users", "Staff Logins", UsersAdmin], ["settings", "Settings", SettingsAdmin],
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
  const go = useCallback((t) => { window.history.pushState(null, "", `/${area}/${t}`); window.scrollTo(0, 0); }, [area]);
  const live = useLoad(() => api(`/orders?scope=${area === "kitchen" ? "kitchen" : "active"}`), [area], 4000);
  const counts = {};
  if (live.data) {
    counts.active = live.data.filter((o) => ["Draft", "Order Received", "Ready"].includes(o.status) && (user.role !== "sales" || o.mode === "dining")).length;
  }
  return (
    <div className={`shell ${area === "admin" ? "side" : ""}`}>
      <div className="top">
        <div className="brand">{settings.logo_url && <img src={settings.logo_url} alt="" />}{settings.hotel_name}</div>
        <span className="who">{user.name}</span>
        <button className="b sm" onClick={async () => { await api("/auth/logout", {}).catch(() => {}); location.href = "/staff"; }}>Log out</button>
      </div>
      {nav.length > 1 && <nav className="tabs" aria-label="Sections">
        {nav.map(([k, label]) => (
          <button key={k} aria-current={k === id ? "page" : undefined} onClick={() => go(k)}>
            {label}{counts[k] > 0 && <span className="n">{counts[k]}</span>}
          </button>
        ))}
        {area === "admin" && <><a href="/kitchen">Kitchen screen</a><a href="/monitor" target="_blank">TV monitor</a></>}
      </nav>}
      <main className="main">
        <View key={id} tab={id} {...{ area, user, settings, live, go, ...padState, openBill, setOpenBill }} />
      </main>
    </div>
  );
}
