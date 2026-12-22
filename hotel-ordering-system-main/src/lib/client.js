export * from "./format";

export async function api(path, methodOrBody, maybeBody) {
  const method = typeof methodOrBody === "string" ? methodOrBody : methodOrBody ? "POST" : "GET";
  const body = typeof methodOrBody === "string" ? maybeBody : methodOrBody;
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: method === "GET" ? undefined : JSON.stringify(body || {}),
    });
  } catch {
    throw new Error("No connection. Check the internet and try again.");
  }
  const json = await res.json().catch(() => null);
  if (res.status === 401 && !path.startsWith("/auth") && !location.pathname.startsWith("/order") && location.pathname !== "/parcel") {
    location.href = "/staff";
  }
  if (!json?.success) throw Object.assign(new Error(json?.message || "Server is not responding. Try again."), { status: res.status });
  return json.data;
}

/* used by the guest pages */
export const getMenu = () => api("/menu");
export const getTables = () => api("/tables");
export const getOrder = (id) => api(`/orders/${encodeURIComponent(id)}`);
export const placeOrder = (d) => api("/orders", { ...d, source: "guest" });

/* ── printing: load the slip in a hidden frame; the slip page prints itself ── */
export function printPage(url) {
  document.getElementById("print-frame")?.remove();
  const f = document.createElement("iframe");
  f.id = "print-frame";
  f.style.cssText = "position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0";
  f.src = url;
  document.body.appendChild(f);
}
export async function printKot(id) {
  const { copy } = await api(`/orders/${id}/kot`, {});
  printPage(`/print/kot/${id}?copy=${copy}&auto=1`);
}
export const printBill = (id) => printPage(`/print/bill/${id}?auto=1`);

export const pref = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
/** Print the kitchen slip from this device when an order is confirmed */
export const autoKot = { get: () => pref.get("auto-kot", false), set: (v) => pref.set("auto-kot", v) };
