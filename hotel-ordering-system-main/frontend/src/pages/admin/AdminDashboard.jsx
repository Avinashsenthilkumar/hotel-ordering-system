import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  getMenu,
  addMenuItem,
  updateMenuItem,
  toggleMenuItem,
  deleteMenuItem,
  getAllOrders,
  getAllTables,
  freeTable,
  getAllPins,
  updatePin,
} from "../../api";
import { PinAuth, Spinner, ErrMsg } from "../../components/Shared";

const CATEGORIES = ["Starters", "Mains", "Breads", "Beverages", "Desserts"];
const EMPTY_FORM = {
  category: "Starters",
  name: "",
  price: "",
  description: "",
  img: "",
  available: true,
};

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [auth, setAuth] = useState(false);
  if (!auth)
    return (
      <PinAuth
        role="admin"
        accentColor="#E8541A"
        icon={
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
            <path
              d="M12 2L4 6v5c0 5.25 3.5 10.15 8 11.5C16.5 21.15 20 16.25 20 11V6l-8-4z"
              fill="#E8541A"
              fillOpacity=".15"
              stroke="#E8541A"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <circle
              cx="12"
              cy="10"
              r="2.5"
              fill="#E8541A"
              fillOpacity=".3"
              stroke="#E8541A"
              strokeWidth="1.5"
            />
            <path
              d="M7.5 17c0-2.5 2-4.5 4.5-4.5s4.5 2 4.5 4.5"
              stroke="#E8541A"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        }
        title="Admin"
        onSuccess={() => setAuth(true)}
        onBack={() => navigate("/staff")}
      />
    );
  return <AdminPanel onLogout={() => navigate("/staff")} />;
}

/* ── ANALYTICS ────────────────────────────────────────────── */
function calcAnalytics(orders) {
  const today = new Date().toDateString();
  const todayOrders = orders.filter(
    (o) => new Date(o.created_at).toDateString() === today,
  );
  const totalRev = todayOrders.reduce((s, o) => s + o.total, 0);
  const totalCount = todayOrders.length;
  const served = todayOrders.filter((o) => o.status === "Collected").length;
  const active = orders.filter((o) => o.status !== "Collected").length;
  const dineIn = todayOrders.filter((o) => o.mode === "dining").length;
  const parcel = todayOrders.filter((o) => o.mode === "parcel").length;
  const avgOrder = totalCount > 0 ? Math.round(totalRev / totalCount) : 0;
  const gstTotal = todayOrders.reduce((s, o) => s + o.gst, 0);
  const allRev = orders.reduce((s, o) => s + o.total, 0);
  const allCount = orders.length;
  const itemMap = {};
  todayOrders.forEach((o) =>
    o.items?.forEach((i) => {
      itemMap[i.name] = (itemMap[i.name] || 0) + i.qty;
    }),
  );
  const topItems = Object.entries(itemMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);
  const hourMap = {};
  for (let h = 8; h <= 22; h++) hourMap[h] = 0;
  todayOrders.forEach((o) => {
    const h = new Date(o.created_at).getHours();
    if (h >= 8 && h <= 22) hourMap[h] = (hourMap[h] || 0) + 1;
  });
  const hourData = Object.entries(hourMap).map(([h, v]) => ({
    h: parseInt(h),
    count: v,
  }));
  const maxHour = Math.max(...hourData.map((d) => d.count), 1);
  return {
    totalRev,
    totalCount,
    served,
    active,
    dineIn,
    parcel,
    avgOrder,
    gstTotal,
    allRev,
    allCount,
    topItems,
    hourData,
    maxHour,
  };
}

function StatCard({ label, value, sub, color, bg, border }) {
  return (
    <div
      style={{
        background: bg || "#fff",
        border: `1.5px solid ${border || "#F0E4D4"}`,
        borderRadius: 14,
        padding: "18px 20px",
        boxShadow: "0 2px 10px rgba(100,60,20,.05)",
      }}
    >
      <p
        style={{
          fontSize: 12,
          color: "#A8876E",
          textTransform: "uppercase",
          letterSpacing: 0.7,
          marginBottom: 8,
          fontWeight: 500,
        }}
      >
        {label}
      </p>
      <p
        style={{
          fontSize: 32,
          fontWeight: 800,
          color: color || "#1A1209",
          lineHeight: 1,
          marginBottom: sub ? 6 : 0,
        }}
      >
        {value}
      </p>
      {sub && (
        <p style={{ fontSize: 13, color: "#A8876E", fontWeight: 500 }}>{sub}</p>
      )}
    </div>
  );
}

function AnalyticsTab({ orders }) {
  const a = calcAnalytics(orders);
  const itemColors = [
    "#E8541A",
    "#1565C0",
    "#1A8F6B",
    "#6B3FA0",
    "#D4841A",
    "#C62828",
  ];
  return (
    <div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 20,
        }}
      >
        <h3 style={{ fontSize: 22, fontWeight: 800, color: "#1A1209" }}>
          Today's Summary
        </h3>
        <span style={{ fontSize: 14, color: "#A8876E", fontWeight: 500 }}>
          {new Date().toLocaleDateString("en-IN", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </span>
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill,minmax(160px,1fr))",
          gap: 13,
          marginBottom: 14,
        }}
      >
        <StatCard
          label="Revenue Today"
          value={`\u20B9${a.totalRev.toLocaleString()}`}
          color="#E8541A"
          bg="#FFF0E8"
          border="#FFCBA8"
        />
        <StatCard
          label="Orders Today"
          value={a.totalCount}
          sub={`${a.served} served`}
          color="#1A8F6B"
          bg="#E8F5EF"
          border="#A8DFC9"
        />
        <StatCard
          label="Active Right Now"
          value={a.active}
          sub="live orders"
          color="#1565C0"
          bg="#E8F0FB"
          border="#AABFE8"
        />
        <StatCard
          label="Avg Order Value"
          value={`\u20B9${a.avgOrder}`}
          sub="per order today"
          color="#6B3FA0"
          bg="#F3E8FB"
          border="#D4A8F0"
        />
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill,minmax(160px,1fr))",
          gap: 13,
          marginBottom: 28,
        }}
      >
        <StatCard
          label="Dine In Today"
          value={a.dineIn}
          sub="table orders"
          color="#E8541A"
        />
        <StatCard
          label="Parcel Today"
          value={a.parcel}
          sub="takeaway"
          color="#D4841A"
          bg="#FFF8E1"
          border="#FFE082"
        />
        <StatCard
          label="GST Collected"
          value={`\u20B9${a.gstTotal}`}
          sub="today"
          color="#A8876E"
        />
        <StatCard
          label="All-time Revenue"
          value={`\u20B9${a.allRev.toLocaleString()}`}
          sub={`${a.allCount} total orders`}
          color="#E8541A"
          bg="#FFF0E8"
          border="#FFCBA8"
        />
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill,minmax(280px,1fr))",
          gap: 16,
          marginBottom: 16,
        }}
      >
        <div className="card" style={{ padding: 22 }}>
          <h4
            style={{
              fontSize: 16,
              fontWeight: 700,
              color: "#1A1209",
              marginBottom: 18,
            }}
          >
            Top Items Today
          </h4>
          {a.topItems.length === 0 ? (
            <div style={{ textAlign: "center", padding: "24px 0" }}>
              <p style={{ color: "#C4A882", fontSize: 14 }}>
                No orders yet today
              </p>
            </div>
          ) : (
            a.topItems.map(([name, qty], i) => (
              <div key={name} style={{ marginBottom: 14 }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 6,
                  }}
                >
                  <div
                    style={{ display: "flex", alignItems: "center", gap: 8 }}
                  >
                    <div
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: "50%",
                        background: itemColors[i],
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 11,
                        fontWeight: 700,
                        color: "#fff",
                      }}
                    >
                      {i + 1}
                    </div>
                    <span
                      style={{
                        fontSize: 14,
                        color: "#1A1209",
                        fontWeight: 500,
                      }}
                    >
                      {name}
                    </span>
                  </div>
                  <span
                    style={{
                      fontSize: 14,
                      fontWeight: 700,
                      color: itemColors[i],
                    }}
                  >
                    {qty} sold
                  </span>
                </div>
                <div
                  style={{
                    height: 7,
                    background: "#F5EDE4",
                    borderRadius: 4,
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      height: "100%",
                      width: `${Math.round((qty / a.topItems[0][1]) * 100)}%`,
                      background: itemColors[i],
                      borderRadius: 4,
                      transition: "width .5s ease",
                    }}
                  />
                </div>
              </div>
            ))
          )}
        </div>
        <div className="card" style={{ padding: 22 }}>
          <h4
            style={{
              fontSize: 16,
              fontWeight: 700,
              color: "#1A1209",
              marginBottom: 18,
            }}
          >
            Orders by Hour
          </h4>
          <div
            style={{
              display: "flex",
              alignItems: "flex-end",
              gap: 4,
              height: 130,
              marginBottom: 10,
            }}
          >
            {a.hourData.map(({ h, count }) => {
              const pct =
                count > 0 ? Math.max((count / a.maxHour) * 100, 8) : 0;
              const isNow = new Date().getHours() === h;
              return (
                <div
                  key={h}
                  style={{
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 3,
                  }}
                >
                  {count > 0 && (
                    <span
                      style={{
                        fontSize: 10,
                        color: "#E8541A",
                        fontWeight: 700,
                      }}
                    >
                      {count}
                    </span>
                  )}
                  <div
                    style={{
                      width: "100%",
                      height: `${Math.max(pct, 5)}%`,
                      background: isNow
                        ? "#E8541A"
                        : count > 0
                          ? "#FFCBA8"
                          : "#F5EDE4",
                      borderRadius: "4px 4px 0 0",
                      minHeight: 5,
                      transition: "height .4s ease",
                    }}
                  />
                  <span
                    style={{
                      fontSize: 9,
                      color: isNow ? "#E8541A" : "#C4A882",
                      fontWeight: isNow ? 700 : 400,
                    }}
                  >
                    {h}
                  </span>
                </div>
              );
            })}
          </div>
          <p
            style={{
              fontSize: 12,
              color: "#C4A882",
              textAlign: "center",
              fontWeight: 500,
            }}
          >
            Orange = current hour
          </p>
        </div>
      </div>
      <div className="card" style={{ padding: 22 }}>
        <h4
          style={{
            fontSize: 16,
            fontWeight: 700,
            color: "#1A1209",
            marginBottom: 16,
          }}
        >
          Order Type Split — Today
        </h4>
        {a.totalCount === 0 ? (
          <p
            style={{
              color: "#C4A882",
              fontSize: 14,
              textAlign: "center",
              padding: "12px 0",
            }}
          >
            No orders today
          </p>
        ) : (
          <>
            <div
              style={{
                display: "flex",
                height: 32,
                borderRadius: 10,
                overflow: "hidden",
                marginBottom: 14,
                gap: 2,
              }}
            >
              {a.dineIn > 0 && (
                <div
                  style={{
                    flex: a.dineIn,
                    background: "#E8541A",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: "10px 0 0 10px",
                  }}
                >
                  <span
                    style={{ fontSize: 13, fontWeight: 700, color: "#fff" }}
                  >
                    Dine In {Math.round((a.dineIn / a.totalCount) * 100)}%
                  </span>
                </div>
              )}
              {a.parcel > 0 && (
                <div
                  style={{
                    flex: a.parcel,
                    background: "#6B3FA0",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: "0 10px 10px 0",
                  }}
                >
                  <span
                    style={{ fontSize: 13, fontWeight: 700, color: "#fff" }}
                  >
                    Parcel {Math.round((a.parcel / a.totalCount) * 100)}%
                  </span>
                </div>
              )}
            </div>
            <div style={{ display: "flex", gap: 28 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div
                  style={{
                    width: 14,
                    height: 14,
                    borderRadius: 4,
                    background: "#E8541A",
                  }}
                />
                <span
                  style={{ fontSize: 14, color: "#6B4F3A", fontWeight: 500 }}
                >
                  Dine In:{" "}
                  <strong style={{ color: "#1A1209" }}>
                    {a.dineIn} orders
                  </strong>
                </span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div
                  style={{
                    width: 14,
                    height: 14,
                    borderRadius: 4,
                    background: "#6B3FA0",
                  }}
                />
                <span
                  style={{ fontSize: 14, color: "#6B4F3A", fontWeight: 500 }}
                >
                  Parcel:{" "}
                  <strong style={{ color: "#1A1209" }}>
                    {a.parcel} orders
                  </strong>
                </span>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* ── TABLES TAB ───────────────────────────────────────────── */
function TablesTab({ onRefreshOrders }) {
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [freeing, setFreeing] = useState(null);
  const pollRef = useRef(null);

  const load = useCallback(async () => {
    try {
      setTables(await getAllTables());
    } catch (e) {
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    pollRef.current = setInterval(load, 8000);
    return () => clearInterval(pollRef.current);
  }, [load]);

  const handleFree = async (tableNo) => {
    if (
      !window.confirm(
        `Mark Table ${tableNo} as FREE? This means the guest has left.`,
      )
    )
      return;
    setFreeing(tableNo);
    try {
      await freeTable(tableNo);
      await load();
      onRefreshOrders?.();
    } catch (e) {
      alert(e.message);
    } finally {
      setFreeing(null);
    }
  };

  const occupied = tables.filter((t) => t.status === "occupied").length;
  const free = tables.filter((t) => t.status === "free").length;

  return (
    <div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 20,
        }}
      >
        <h3 style={{ fontSize: 22, fontWeight: 800, color: "#1A1209" }}>
          Table Status Board
        </h3>
        <button
          onClick={load}
          style={{
            background: "#FFF0E8",
            border: "1.5px solid #FFCBA8",
            borderRadius: 9,
            color: "#E8541A",
            fontSize: 13,
            padding: "7px 14px",
            cursor: "pointer",
            fontFamily: "'DM Sans',sans-serif",
            fontWeight: 600,
          }}
        >
          Refresh
        </button>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3,1fr)",
          gap: 12,
          marginBottom: 24,
        }}
      >
        <div
          style={{
            background: "#E8F5EF",
            border: "1.5px solid #A8DFC9",
            borderRadius: 12,
            padding: "14px 18px",
            textAlign: "center",
          }}
        >
          <p
            style={{
              fontSize: 28,
              fontWeight: 800,
              color: "#1A8F6B",
              lineHeight: 1,
            }}
          >
            {free}
          </p>
          <p
            style={{
              fontSize: 13,
              color: "#A8876E",
              marginTop: 4,
              fontWeight: 500,
            }}
          >
            Tables Free
          </p>
        </div>
        <div
          style={{
            background: "#FFF0E8",
            border: "1.5px solid #FFCBA8",
            borderRadius: 12,
            padding: "14px 18px",
            textAlign: "center",
          }}
        >
          <p
            style={{
              fontSize: 28,
              fontWeight: 800,
              color: "#E8541A",
              lineHeight: 1,
            }}
          >
            {occupied}
          </p>
          <p
            style={{
              fontSize: 13,
              color: "#A8876E",
              marginTop: 4,
              fontWeight: 500,
            }}
          >
            Tables Occupied
          </p>
        </div>
        <div
          style={{
            background: "#FFF8F0",
            border: "1.5px solid #F0E4D4",
            borderRadius: 12,
            padding: "14px 18px",
            textAlign: "center",
          }}
        >
          <p
            style={{
              fontSize: 28,
              fontWeight: 800,
              color: "#6B4F3A",
              lineHeight: 1,
            }}
          >
            {tables.length}
          </p>
          <p
            style={{
              fontSize: 13,
              color: "#A8876E",
              marginTop: 4,
              fontWeight: 500,
            }}
          >
            Total Tables
          </p>
        </div>
      </div>

      {loading ? (
        <Spinner />
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill,minmax(200px,1fr))",
            gap: 12,
          }}
        >
          {tables.map((t) => {
            const isOcc = t.status === "occupied";
            return (
              <div
                key={t.table_no}
                style={{
                  background: isOcc ? "#FFF8F0" : "#F8FFF8",
                  border: `2px solid ${isOcc ? "#FFCBA8" : "#A8DFC9"}`,
                  borderRadius: 14,
                  padding: "16px 16px 14px",
                  transition: "all .2s",
                  boxShadow: isOcc
                    ? "0 3px 12px rgba(232,84,26,.08)"
                    : "0 2px 8px rgba(26,143,107,.06)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: 10,
                  }}
                >
                  <p
                    style={{
                      fontSize: 20,
                      fontWeight: 800,
                      color: isOcc ? "#E8541A" : "#1A8F6B",
                    }}
                  >
                    {t.table_no}
                  </p>
                  <span
                    className={`bdg ${isOcc ? "bg-saffron" : "bg-green"}`}
                    style={{ fontSize: 11 }}
                  >
                    {isOcc ? "Occupied" : "Free"}
                  </span>
                </div>
                {isOcc ? (
                  <>
                    <p
                      style={{
                        fontSize: 13,
                        fontWeight: 600,
                        color: "#1A1209",
                        marginBottom: 2,
                      }}
                    >
                      {t.guest_name || "Guest"}
                    </p>
                    {t.guest_phone && (
                      <p
                        style={{
                          fontSize: 12,
                          color: "#A8876E",
                          marginBottom: 6,
                        }}
                      >
                        {t.guest_phone}
                      </p>
                    )}
                    {t.orderCount > 0 && (
                      <p
                        style={{
                          fontSize: 12,
                          color: "#6B4F3A",
                          marginBottom: 8,
                          fontWeight: 500,
                        }}
                      >
                        {t.orderCount} active order{t.orderCount > 1 ? "s" : ""}
                        {t.total > 0 && ` · \u20B9${t.total}`}
                      </p>
                    )}
                    {t.occupied_at && (
                      <p
                        style={{
                          fontSize: 11,
                          color: "#C4A882",
                          marginBottom: 10,
                        }}
                      >
                        Since{" "}
                        {new Date(t.occupied_at).toLocaleTimeString("en-IN", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    )}
                    <button
                      onClick={() => handleFree(t.table_no)}
                      disabled={freeing === t.table_no}
                      style={{
                        width: "100%",
                        padding: "8px",
                        borderRadius: 9,
                        border: "1.5px solid #A8DFC9",
                        background: "#E8F5EF",
                        color: "#1A8F6B",
                        fontSize: 13,
                        cursor: "pointer",
                        fontFamily: "'DM Sans',sans-serif",
                        fontWeight: 600,
                        transition: "all .2s",
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = "#1A8F6B";
                        e.currentTarget.style.color = "#fff";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = "#E8F5EF";
                        e.currentTarget.style.color = "#1A8F6B";
                      }}
                    >
                      {freeing === t.table_no ? "Freeing..." : "Mark as Free"}
                    </button>
                  </>
                ) : (
                  <p
                    style={{ fontSize: 12, color: "#A8DFC9", fontWeight: 500 }}
                  >
                    Available
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ── INVOICE TAB ──────────────────────────────────────────── */
function InvoiceTab({ orders }) {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(new Set());
  const [showPreview, setShowPreview] = useState(false);
  const printRef = useRef(null);

  const searchLower = search.toLowerCase().trim();
  const filtered = searchLower
    ? orders.filter(
        (o) =>
          o.customer?.toLowerCase().includes(searchLower) ||
          o.phone?.includes(searchLower) ||
          o.table_no?.toLowerCase().includes(searchLower) ||
          o.id?.toLowerCase().includes(searchLower),
      )
    : [...orders].reverse().slice(0, 50);

  const toggle = (id) => {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const selectedOrders = orders.filter((o) => selected.has(o.id));
  const invoiceSub = selectedOrders.reduce((s, o) => s + o.sub, 0);
  const invoiceGst = selectedOrders.reduce((s, o) => s + o.gst, 0);
  const invoiceTotal = selectedOrders.reduce((s, o) => s + o.total, 0);

  // Merge all items across selected orders
  const mergedItems = {};
  selectedOrders.forEach((o) =>
    o.items?.forEach((item) => {
      const key = item.name;
      if (mergedItems[key]) {
        mergedItems[key].qty += item.qty;
        mergedItems[key].amount += item.price * item.qty;
      } else
        mergedItems[key] = {
          name: item.name,
          price: item.price,
          qty: item.qty,
          amount: item.price * item.qty,
        };
    }),
  );
  const itemsList = Object.values(mergedItems);

  const guestName = selectedOrders[0]?.customer || "";
  const guestPhone = selectedOrders[0]?.phone || "";
  const tables = [
    ...new Set(selectedOrders.filter((o) => o.table_no).map((o) => o.table_no)),
  ].join(", ");

  const handlePrint = () => {
    const win = window.open("", "_blank");
    win.document.write(`
      <html><head><title>Invoice - ${guestName}</title>
      <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: 'DM Sans', Arial, sans-serif; color: #1A1209; background: #fff; padding: 32px; max-width: 480px; margin: 0 auto; }
        .header { text-align: center; padding-bottom: 20px; border-bottom: 2px solid #F0E4D4; margin-bottom: 20px; }
        .brand { font-size: 22px; font-weight: 800; color: #E8541A; }
        .sub-brand { font-size: 12px; color: #A8876E; letter-spacing: 2px; text-transform: uppercase; margin-top: 4px; }
        .meta { font-size: 13px; color: #6B4F3A; margin-top: 14px; line-height: 1.7; }
        .meta strong { color: #1A1209; }
        table { width: 100%; border-collapse: collapse; margin: 20px 0; }
        th { font-size: 11px; color: #A8876E; text-transform: uppercase; letter-spacing: .5px; padding: 8px 0; border-bottom: 1.5px solid #F0E4D4; text-align: left; }
        th:last-child, td:last-child { text-align: right; }
        td { font-size: 14px; padding: 9px 0; border-bottom: 1px solid #FBF3EB; color: #1A1209; }
        .totals { margin-top: 16px; }
        .totals-row { display: flex; justify-content: space-between; padding: 5px 0; font-size: 14px; color: #6B4F3A; }
        .totals-final { display: flex; justify-content: space-between; padding: 12px 0 0; font-size: 18px; font-weight: 800; color: #E8541A; border-top: 2px solid #F0E4D4; margin-top: 8px; }
        .footer { text-align: center; margin-top: 28px; padding-top: 16px; border-top: 1.5px solid #F0E4D4; font-size: 13px; color: #A8876E; line-height: 1.8; }
        @media print { body { padding: 16px; } }
      </style></head><body>
      <div class="header">
        <div class="brand">The Grand Thanjavur</div>
        <div class="sub-brand">Restaurant Invoice</div>
        <div class="meta">
          <strong>${guestName}</strong>${guestPhone ? ` &middot; ${guestPhone}` : ""}<br/>
          ${tables ? `Table: <strong>${tables}</strong><br/>` : ""}
          Date: <strong>${new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</strong>
          &nbsp;&nbsp;Time: <strong>${new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</strong><br/>
          ${selectedOrders.length > 1 ? `Orders: <strong>${selectedOrders.map((o) => o.id).join(", ")}</strong>` : `Order: <strong>${selectedOrders[0]?.id}</strong>`}
        </div>
      </div>
      <table>
        <thead><tr><th>Item</th><th style="text-align:center">Qty</th><th style="text-align:right">Rate</th><th>Amount</th></tr></thead>
        <tbody>
          ${itemsList.map((i) => `<tr><td>${i.name}</td><td style="text-align:center">${i.qty}</td><td style="text-align:right">\u20B9${i.price}</td><td>\u20B9${i.amount}</td></tr>`).join("")}
        </tbody>
      </table>
      <div class="totals">
        <div class="totals-row"><span>Subtotal</span><span>\u20B9${invoiceSub}</span></div>
        <div class="totals-row"><span>GST (5%)</span><span>\u20B9${invoiceGst}</span></div>
        <div class="totals-final"><span>Total Payable</span><span>\u20B9${invoiceTotal}</span></div>
      </div>
      <div class="footer">
        Thank you for dining with us!<br/>
        We hope to see you again soon.<br/>
        <strong style="color:#E8541A">The Grand Thanjavur</strong>
      </div>
      <script>window.onload = () => { window.print(); window.onafterprint = () => window.close(); }</script>
      </body></html>
    `);
    win.document.close();
  };

  return (
    <div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 20,
        }}
      >
        <h3 style={{ fontSize: 22, fontWeight: 800, color: "#1A1209" }}>
          Generate Invoice
        </h3>
        {selected.size > 0 && (
          <button
            className="btn-primary"
            style={{ padding: "9px 20px", fontSize: 14 }}
            onClick={() => setShowPreview(true)}
          >
            Preview Invoice ({selected.size} order{selected.size > 1 ? "s" : ""}
            )
          </button>
        )}
      </div>

      {/* Search */}
      <div style={{ marginBottom: 16, position: "relative" }}>
        <svg
          style={{
            position: "absolute",
            left: 14,
            top: "50%",
            transform: "translateY(-50%)",
          }}
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#A8876E"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <circle cx="10" cy="10" r="7" />
          <path d="M15.5 15.5L20 20" />
        </svg>
        <input
          className="input"
          placeholder="Search by name, phone, table, or order ID..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ paddingLeft: 42 }}
        />
      </div>

      {selected.size > 0 && (
        <div
          style={{
            background: "#FFF0E8",
            border: "1.5px solid #FFCBA8",
            borderRadius: 12,
            padding: "12px 16px",
            marginBottom: 16,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <p style={{ fontSize: 14, color: "#E8541A", fontWeight: 600 }}>
            {selected.size} order{selected.size > 1 ? "s" : ""} selected
            &middot; Total: <strong>&#8377;{invoiceTotal}</strong>
          </p>
          <button
            onClick={() => setSelected(new Set())}
            style={{
              background: "none",
              border: "none",
              color: "#A8876E",
              cursor: "pointer",
              fontSize: 13,
              fontFamily: "'DM Sans',sans-serif",
            }}
          >
            Clear
          </button>
        </div>
      )}

      <div className="card" style={{ overflow: "hidden" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: "#FFF8F0" }}>
                <th className="th" style={{ width: 44 }}>
                  <input
                    type="checkbox"
                    onChange={(e) =>
                      setSelected(
                        e.target.checked
                          ? new Set(filtered.map((o) => o.id))
                          : new Set(),
                      )
                    }
                    checked={
                      filtered.length > 0 &&
                      filtered.every((o) => selected.has(o.id))
                    }
                    style={{ cursor: "pointer", width: 16, height: 16 }}
                  />
                </th>
                {[
                  "Order ID",
                  "Guest",
                  "Type",
                  "Items",
                  "Amount",
                  "Status",
                  "Time",
                ].map((h) => (
                  <th key={h} className="th">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((order) => (
                <tr
                  key={order.id}
                  style={{
                    cursor: "pointer",
                    background: selected.has(order.id)
                      ? "#FFF8F0"
                      : "transparent",
                  }}
                  onClick={() => toggle(order.id)}
                >
                  <td className="td">
                    <input
                      type="checkbox"
                      checked={selected.has(order.id)}
                      onChange={() => toggle(order.id)}
                      style={{ cursor: "pointer", width: 16, height: 16 }}
                      onClick={(e) => e.stopPropagation()}
                    />
                  </td>
                  <td className="td">
                    <p
                      style={{
                        fontWeight: 700,
                        color: "#E8541A",
                        fontSize: 15,
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      {order.id}
                    </p>
                  </td>
                  <td className="td">
                    <p
                      style={{
                        fontWeight: 600,
                        fontSize: 14,
                        color: "#1A1209",
                      }}
                    >
                      {order.customer}
                    </p>
                    <p style={{ fontSize: 12, color: "#A8876E" }}>
                      {order.phone}
                    </p>
                  </td>
                  <td className="td" style={{ fontSize: 13, color: "#6B4F3A" }}>
                    {order.mode === "dining"
                      ? `Table ${order.table_no}`
                      : "Parcel"}
                  </td>
                  <td className="td" style={{ fontSize: 13 }}>
                    {order.items?.reduce((s, i) => s + i.qty, 0)} items
                  </td>
                  <td className="td">
                    <span
                      style={{
                        color: "#E8541A",
                        fontWeight: 700,
                        fontSize: 15,
                      }}
                    >
                      &#8377;{order.total}
                    </span>
                  </td>
                  <td className="td">
                    <span
                      className={`bdg ${{ "Order Received": "bg-orange", Preparing: "bg-blue", Ready: "bg-green", Collected: "bg-gray" }[order.status] || "bg-saffron"}`}
                      style={{ fontSize: 11 }}
                    >
                      {order.status}
                    </span>
                  </td>
                  <td
                    className="td"
                    style={{
                      fontSize: 12,
                      color: "#A8876E",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {order.created_at
                      ? new Date(order.created_at).toLocaleTimeString("en-IN", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div
              style={{
                textAlign: "center",
                padding: "40px 20px",
                color: "#A8876E",
              }}
            >
              <p style={{ fontSize: 15 }}>No orders found for "{search}"</p>
            </div>
          )}
        </div>
      </div>

      {/* Invoice Preview Modal */}
      {showPreview && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(26,18,9,.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 100,
            padding: 16,
            backdropFilter: "blur(4px)",
          }}
          onClick={(e) => e.target === e.currentTarget && setShowPreview(false)}
        >
          <div
            className="card"
            style={{
              width: "100%",
              maxWidth: 480,
              maxHeight: "90vh",
              overflowY: "auto",
              padding: 28,
            }}
          >
            {/* Invoice header */}
            <div
              style={{
                textAlign: "center",
                paddingBottom: 20,
                borderBottom: "2px solid #F0E4D4",
                marginBottom: 20,
              }}
            >
              <p style={{ fontSize: 24, fontWeight: 800, color: "#E8541A" }}>
                The Grand Thanjavur
              </p>
              <p
                style={{
                  fontSize: 11,
                  color: "#A8876E",
                  letterSpacing: 2,
                  textTransform: "uppercase",
                  marginTop: 4,
                }}
              >
                Restaurant Invoice
              </p>
              <div
                style={{
                  marginTop: 14,
                  fontSize: 13,
                  color: "#6B4F3A",
                  lineHeight: 1.8,
                }}
              >
                <p>
                  <strong style={{ color: "#1A1209" }}>{guestName}</strong>
                  {guestPhone ? ` · ${guestPhone}` : ""}
                </p>
                {tables && (
                  <p>
                    Table:{" "}
                    <strong style={{ color: "#1A1209" }}>{tables}</strong>
                  </p>
                )}
                <p>
                  {new Date().toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}{" "}
                  &nbsp;{" "}
                  {new Date().toLocaleTimeString("en-IN", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
                <p style={{ color: "#C4A882", fontSize: 12 }}>
                  {selectedOrders.map((o) => o.id).join(" + ")}
                </p>
              </div>
            </div>

            {/* Items */}
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                marginBottom: 16,
              }}
            >
              <thead>
                <tr>
                  {["Item", "Qty", "Rate", "Amount"].map((h, i) => (
                    <th
                      key={h}
                      style={{
                        fontSize: 11,
                        color: "#A8876E",
                        textTransform: "uppercase",
                        letterSpacing: 0.5,
                        padding: "6px 0",
                        borderBottom: "1.5px solid #F0E4D4",
                        textAlign:
                          i > 1 ? "right" : i === 1 ? "center" : "left",
                        fontWeight: 600,
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {itemsList.map((item) => (
                  <tr key={item.name}>
                    <td
                      style={{
                        padding: "9px 0",
                        fontSize: 14,
                        color: "#1A1209",
                        borderBottom: "1px solid #FBF3EB",
                      }}
                    >
                      {item.name}
                    </td>
                    <td
                      style={{
                        padding: "9px 0",
                        fontSize: 14,
                        color: "#1A1209",
                        borderBottom: "1px solid #FBF3EB",
                        textAlign: "center",
                      }}
                    >
                      {item.qty}
                    </td>
                    <td
                      style={{
                        padding: "9px 0",
                        fontSize: 14,
                        color: "#1A1209",
                        borderBottom: "1px solid #FBF3EB",
                        textAlign: "right",
                      }}
                    >
                      &#8377;{item.price}
                    </td>
                    <td
                      style={{
                        padding: "9px 0",
                        fontSize: 14,
                        fontWeight: 600,
                        color: "#1A1209",
                        borderBottom: "1px solid #FBF3EB",
                        textAlign: "right",
                      }}
                    >
                      &#8377;{item.amount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Totals */}
            <div style={{ borderTop: "1.5px solid #F0E4D4", paddingTop: 12 }}>
              {[
                ["Subtotal", invoiceSub],
                ["GST (5%)", invoiceGst],
              ].map(([l, v]) => (
                <div
                  key={l}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginBottom: 8,
                  }}
                >
                  <span style={{ fontSize: 14, color: "#A8876E" }}>{l}</span>
                  <span style={{ fontSize: 14, color: "#1A1209" }}>
                    &#8377;{v}
                  </span>
                </div>
              ))}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  paddingTop: 12,
                  borderTop: "2px solid #F0E4D4",
                  marginTop: 4,
                }}
              >
                <span
                  style={{ fontSize: 18, fontWeight: 800, color: "#1A1209" }}
                >
                  Total Payable
                </span>
                <span
                  style={{ fontSize: 24, fontWeight: 800, color: "#E8541A" }}
                >
                  &#8377;{invoiceTotal}
                </span>
              </div>
            </div>

            <p
              style={{
                textAlign: "center",
                fontSize: 13,
                color: "#A8876E",
                marginTop: 20,
                lineHeight: 1.7,
              }}
            >
              Thank you for dining with us!
              <br />
              We hope to see you again soon.
            </p>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 12,
                marginTop: 20,
              }}
            >
              <button
                className="btn-ghost"
                style={{ padding: 13 }}
                onClick={() => setShowPreview(false)}
              >
                Close
              </button>
              <button
                className="btn-primary"
                style={{ padding: 13 }}
                onClick={handlePrint}
              >
                Print / Download
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── SETTINGS TAB (PIN MANAGEMENT) ───────────────────────── */
function SettingsTab() {
  const [pins, setPins] = useState({});
  const [loading, setLoading] = useState(true);
  const [adminPin, setAdminPin] = useState("");
  const [form, setForm] = useState({ kitchen: "", service: "", display: "" });
  const [saving, setSaving] = useState(null);
  const [msgs, setMsgs] = useState({});

  useEffect(() => {
    getAllPins()
      .then((data) => {
        setPins(data);
        setForm({
          kitchen: data.kitchen || "",
          service: data.service || "",
          display: data.display || "",
        });
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (role) => {
    if (!adminPin)
      return setMsgs((m) => ({
        ...m,
        [role]: { type: "err", text: "Enter your Admin PIN first" },
      }));
    const pin = form[role];
    if (!pin || pin.length < 4 || !/^\d+$/.test(pin))
      return setMsgs((m) => ({
        ...m,
        [role]: { type: "err", text: "PIN must be 4+ digits" },
      }));
    setSaving(role);
    setMsgs((m) => ({ ...m, [role]: null }));
    try {
      await updatePin(role, pin, adminPin);
      setPins((p) => ({ ...p, [role]: pin }));
      setMsgs((m) => ({
        ...m,
        [role]: { type: "ok", text: "PIN updated successfully!" },
      }));
    } catch (e) {
      setMsgs((m) => ({ ...m, [role]: { type: "err", text: e.message } }));
    } finally {
      setSaving(null);
    }
  };

  const roles = [
    {
      id: "kitchen",
      label: "Kitchen PIN",
      icon: "#1565C0",
      desc: "Used by kitchen staff to access the Kitchen Dashboard",
    },
    {
      id: "service",
      label: "Service Staff PIN",
      icon: "#6B3FA0",
      desc: "Used by service staff to access the Service Dashboard",
    },
    {
      id: "display",
      label: "Display Board PIN",
      icon: "#1A8F6B",
      desc: "Used to unlock the Live Order Display Board (wall TV)",
    },
  ];

  return (
    <div style={{ maxWidth: 560 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 20,
        }}
      >
        <h3 style={{ fontSize: 22, fontWeight: 800, color: "#1A1209" }}>
          Staff PIN Management
        </h3>
      </div>

      {/* Admin PIN required notice */}
      <div
        style={{
          background: "#FFF3E0",
          border: "1.5px solid #FFCC80",
          borderRadius: 12,
          padding: "14px 18px",
          marginBottom: 24,
        }}
      >
        <p
          style={{
            fontSize: 13,
            color: "#E65100",
            fontWeight: 600,
            marginBottom: 10,
          }}
        >
          Your Admin PIN is required to change any staff PIN
        </p>
        <div>
          <label className="lbl">Your Admin PIN</label>
          <input
            className="input"
            type="password"
            placeholder="Enter Admin PIN (e.g. 9999)"
            value={adminPin}
            maxLength={8}
            onChange={(e) => setAdminPin(e.target.value.replace(/\D/g, ""))}
            style={{
              maxWidth: 280,
              textAlign: "center",
              letterSpacing: 8,
              fontSize: 18,
            }}
          />
        </div>
      </div>

      {loading ? (
        <div style={{ padding: "40px 0" }}>
          <div className="spinner" />
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {roles.map((role) => {
            const msg = msgs[role.id];
            return (
              <div
                key={role.id}
                className="card"
                style={{ padding: "20px 22px", border: `1.5px solid #F0E4D4` }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                    marginBottom: 14,
                  }}
                >
                  <div>
                    <p
                      style={{
                        fontSize: 15,
                        fontWeight: 700,
                        color: "#1A1209",
                        marginBottom: 3,
                      }}
                    >
                      {role.label}
                    </p>
                    <p style={{ fontSize: 12, color: "#A8876E" }}>
                      {role.desc}
                    </p>
                  </div>
                  <div
                    style={{
                      background: "#F5EDE4",
                      border: "1.5px solid #F0E4D4",
                      borderRadius: 9,
                      padding: "5px 14px",
                      textAlign: "center",
                      flexShrink: 0,
                    }}
                  >
                    <p
                      style={{
                        fontSize: 10,
                        color: "#A8876E",
                        marginBottom: 2,
                        textTransform: "uppercase",
                        letterSpacing: 0.5,
                      }}
                    >
                      Current
                    </p>
                    <p
                      style={{
                        fontSize: 18,
                        fontWeight: 800,
                        color: role.icon,
                        letterSpacing: 4,
                      }}
                    >
                      {pins[role.id] || "----"}
                    </p>
                  </div>
                </div>
                <div
                  style={{ display: "flex", gap: 10, alignItems: "flex-end" }}
                >
                  <div style={{ flex: 1 }}>
                    <label className="lbl">New PIN</label>
                    <input
                      className="input"
                      type="password"
                      placeholder="Enter new 4-8 digit PIN"
                      value={form[role.id]}
                      maxLength={8}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          [role.id]: e.target.value.replace(/\D/g, ""),
                        }))
                      }
                      onKeyDown={(e) =>
                        e.key === "Enter" && handleSave(role.id)
                      }
                      style={{
                        letterSpacing: 6,
                        textAlign: "center",
                        fontSize: 16,
                      }}
                    />
                  </div>
                  <button
                    onClick={() => handleSave(role.id)}
                    disabled={saving === role.id}
                    style={{
                      padding: "13px 20px",
                      borderRadius: 12,
                      border: "none",
                      background: role.icon,
                      color: "#fff",
                      fontSize: 14,
                      cursor: "pointer",
                      fontFamily: "'DM Sans',sans-serif",
                      fontWeight: 600,
                      flexShrink: 0,
                      opacity: saving === role.id ? 0.6 : 1,
                      transition: "all .2s",
                    }}
                  >
                    {saving === role.id ? "Saving..." : "Update PIN"}
                  </button>
                </div>
                {msg && (
                  <div
                    style={{
                      marginTop: 10,
                      padding: "8px 12px",
                      background: msg.type === "ok" ? "#E8F5EF" : "#FFEBEE",
                      border: `1px solid ${msg.type === "ok" ? "#A8DFC9" : "#FFCDD2"}`,
                      borderRadius: 8,
                    }}
                  >
                    <p
                      style={{
                        fontSize: 13,
                        color: msg.type === "ok" ? "#1A8F6B" : "#C62828",
                        fontWeight: 500,
                      }}
                    >
                      {msg.text}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div
        style={{
          marginTop: 24,
          padding: "14px 18px",
          background: "#F5EDE4",
          border: "1.5px solid #E8D5C0",
          borderRadius: 12,
        }}
      >
        <p
          style={{
            fontSize: 13,
            color: "#6B4F3A",
            fontWeight: 600,
            marginBottom: 4,
          }}
        >
          Admin PIN
        </p>
        <p style={{ fontSize: 12, color: "#A8876E" }}>
          Admin PIN is set in the backend{" "}
          <code
            style={{
              background: "#fff",
              padding: "1px 5px",
              borderRadius: 4,
              fontSize: 11,
            }}
          >
            .env
          </code>{" "}
          file as{" "}
          <code
            style={{
              background: "#fff",
              padding: "1px 5px",
              borderRadius: 4,
              fontSize: 11,
            }}
          >
            ADMIN_PIN
          </code>{" "}
          and cannot be changed from here for security.
        </p>
      </div>
    </div>
  );
}

/* ── ADMIN PANEL ──────────────────────────────────────────── */
function AdminPanel({ onLogout }) {
  const [tab, setTab] = useState("analytics");
  const [menu, setMenu] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modal, setModal] = useState(null);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formErr, setFormErr] = useState("");
  const [search, setSearch] = useState("");

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [m, o] = await Promise.all([getMenu(true), getAllOrders()]);
      setMenu(m);
      setOrders(o);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openAdd = () => {
    setForm(EMPTY_FORM);
    setFormErr("");
    setModal("add");
  };
  const openEdit = (item) => {
    setEditItem(item);
    setForm({
      category: item.category,
      name: item.name,
      price: String(item.price),
      description: item.description || "",
      img: item.img || "",
      available: !!item.available,
    });
    setFormErr("");
    setModal("edit");
  };
  const closeModal = () => {
    setModal(null);
    setEditItem(null);
  };

  const handleSave = async () => {
    if (!form.name.trim()) return setFormErr("Name is required");
    if (!form.price || isNaN(Number(form.price)) || Number(form.price) <= 0)
      return setFormErr("Valid price required");
    setSaving(true);
    setFormErr("");
    try {
      if (modal === "add") {
        const item = await addMenuItem({
          ...form,
          price: Number(form.price),
          available: form.available ? 1 : 0,
        });
        setMenu((m) => [...m, item]);
      } else {
        const item = await updateMenuItem(editItem.id, {
          ...form,
          price: Number(form.price),
          available: form.available ? 1 : 0,
        });
        setMenu((m) => m.map((i) => (i.id === item.id ? item : i)));
      }
      closeModal();
    } catch (e) {
      setFormErr(e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (id) => {
    try {
      const u = await toggleMenuItem(id);
      setMenu((m) => m.map((i) => (i.id === u.id ? u : i)));
    } catch (e) {
      alert(e.message);
    }
  };
  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete "${name}"?`)) return;
    try {
      await deleteMenuItem(id);
      setMenu((m) => m.filter((i) => i.id !== id));
    } catch (e) {
      alert(e.message);
    }
  };

  const sBdg = {
    "Order Received": "bg-orange",
    Preparing: "bg-blue",
    Ready: "bg-green",
    Collected: "bg-gray",
  };
  const filteredMenu = menu.filter(
    (i) =>
      i.name.toLowerCase().includes(search.toLowerCase()) ||
      i.category.toLowerCase().includes(search.toLowerCase()),
  );

  const tabs = [
    { id: "analytics", label: "Analytics" },
    { id: "tables", label: "Tables" },
    { id: "invoice", label: "Invoice" },
    { id: "menu", label: "Menu Management" },
    { id: "orders", label: "All Orders" },
    { id: "settings", label: "Settings" },
  ];

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#FFF8F0",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <style>{`
        .modal-bg{position:fixed;inset:0;background:rgba(26,18,9,.6);display:flex;align-items:center;justify-content:center;z-index:100;padding:16px;backdrop-filter:blur(4px);}
        .tog{position:relative;width:46px;height:26px;cursor:pointer;display:inline-block;}
        .tog input{opacity:0;width:0;height:0;}
        .tog-sl{position:absolute;inset:0;background:#E8D5C0;border-radius:26px;transition:.3s;}
        .tog-sl:before{content:"";position:absolute;width:20px;height:20px;left:3px;bottom:3px;background:#fff;border-radius:50%;transition:.3s;box-shadow:0 1px 4px rgba(0,0,0,.15);}
        input:checked + .tog-sl{background:#E8541A;}
        input:checked + .tog-sl:before{transform:translateX(20px);}
        tr:hover td{background:#FFFBF8;}
      `}</style>

      <div
        style={{
          height: 4,
          background: "linear-gradient(90deg,#E8541A,#FF8C42,#E8541A)",
        }}
      />

      {/* Header */}
      <div
        style={{
          background: "#fff",
          borderBottom: "1px solid #F0E4D4",
          boxShadow: "0 2px 12px rgba(100,60,20,.06)",
          padding: "15px 24px",
          position: "sticky",
          top: 0,
          zIndex: 20,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 16,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div
              style={{
                width: 44,
                height: 44,
                background: "linear-gradient(135deg,#E8541A,#FF6B35)",
                borderRadius: 12,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path
                  d="M3 10.5L12 3l9 7.5V21a1 1 0 01-1 1H4a1 1 0 01-1-1V10.5z"
                  fill="rgba(255,255,255,.25)"
                  stroke="#fff"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
                <rect
                  x="9"
                  y="12"
                  width="6"
                  height="10"
                  rx=".5"
                  fill="rgba(255,255,255,.4)"
                  stroke="#fff"
                  strokeWidth="1.2"
                />
                <rect
                  x="5"
                  y="8"
                  width="3"
                  height="3"
                  rx=".5"
                  fill="rgba(255,255,255,.5)"
                />
                <rect
                  x="16"
                  y="8"
                  width="3"
                  height="3"
                  rx=".5"
                  fill="rgba(255,255,255,.5)"
                />
              </svg>
            </div>
            <div>
              <p
                style={{
                  fontSize: 11,
                  color: "#E8541A",
                  textTransform: "uppercase",
                  letterSpacing: 3,
                  fontWeight: 600,
                }}
              >
                Admin Panel
              </p>
              <h2 style={{ fontSize: 22, fontWeight: 800, color: "#1A1209" }}>
                The Grand Thanjavur
              </h2>
            </div>
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            {tab === "menu" && (
              <button
                className="btn-primary"
                style={{ padding: "9px 18px", fontSize: 14 }}
                onClick={openAdd}
              >
                + Add Item
              </button>
            )}
            <button
              onClick={loadAll}
              style={{
                background: "#FFF0E8",
                border: "1.5px solid #FFCBA8",
                borderRadius: 9,
                color: "#E8541A",
                fontSize: 13,
                padding: "8px 14px",
                cursor: "pointer",
                fontFamily: "'DM Sans',sans-serif",
                fontWeight: 600,
              }}
            >
              Refresh
            </button>
            <button
              onClick={onLogout}
              className="btn-danger"
              style={{ padding: "9px 16px", fontSize: 13 }}
            >
              Logout
            </button>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, overflowX: "auto" }}>
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              style={{
                padding: "8px 18px",
                borderRadius: 22,
                border: "1.5px solid",
                fontSize: 13,
                fontFamily: "'DM Sans',sans-serif",
                cursor: "pointer",
                transition: "all .2s",
                borderColor: tab === t.id ? "#E8541A" : "#E8D5C0",
                background: tab === t.id ? "#FFF0E8" : "#fff",
                color: tab === t.id ? "#E8541A" : "#6B4F3A",
                fontWeight: tab === t.id ? 700 : 500,
                whiteSpace: "nowrap",
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflowY: "auto", padding: 24 }}>
        {loading ? (
          <Spinner text="Loading..." />
        ) : error ? (
          <ErrMsg msg={error} onRetry={loadAll} />
        ) : (
          <>
            {tab === "analytics" && <AnalyticsTab orders={orders} />}
            {tab === "tables" && <TablesTab onRefreshOrders={loadAll} />}
            {tab === "invoice" && <InvoiceTab orders={orders} />}
            {tab === "settings" && <SettingsTab />}

            {tab === "menu" && (
              <>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill,minmax(140px,1fr))",
                    gap: 12,
                    marginBottom: 20,
                  }}
                >
                  {[
                    {
                      l: "Total Items",
                      v: menu.length,
                      c: "#6B4F3A",
                      bg: "#FFF8F0",
                      border: "#F0E4D4",
                    },
                    {
                      l: "Available",
                      v: menu.filter((i) => i.available).length,
                      c: "#1A8F6B",
                      bg: "#E8F5EF",
                      border: "#A8DFC9",
                    },
                    {
                      l: "Unavailable",
                      v: menu.filter((i) => !i.available).length,
                      c: "#C62828",
                      bg: "#FFEBEE",
                      border: "#FFCDD2",
                    },
                  ].map(({ l, v, c, bg, border }) => (
                    <div
                      key={l}
                      style={{
                        background: bg,
                        border: `1.5px solid ${border}`,
                        borderRadius: 12,
                        padding: "14px 18px",
                        textAlign: "center",
                      }}
                    >
                      <p
                        style={{
                          fontSize: 30,
                          fontWeight: 800,
                          color: c,
                          lineHeight: 1,
                        }}
                      >
                        {v}
                      </p>
                      <p
                        style={{
                          fontSize: 13,
                          color: "#A8876E",
                          marginTop: 5,
                          fontWeight: 500,
                        }}
                      >
                        {l}
                      </p>
                    </div>
                  ))}
                </div>
                <div style={{ marginBottom: 16 }}>
                  <input
                    className="input"
                    placeholder="Search menu items..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    style={{ maxWidth: 340 }}
                  />
                </div>
                <div className="card" style={{ overflow: "hidden" }}>
                  <div style={{ overflowX: "auto" }}>
                    <table
                      style={{ width: "100%", borderCollapse: "collapse" }}
                    >
                      <thead>
                        <tr style={{ background: "#FFF8F0" }}>
                          {[
                            "Image",
                            "Name",
                            "Category",
                            "Price",
                            "Available",
                            "Actions",
                          ].map((h) => (
                            <th key={h} className="th">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {filteredMenu.map((item) => (
                          <tr
                            key={item.id}
                            style={{ opacity: item.available ? 1 : 0.55 }}
                          >
                            <td className="td">
                              <img
                                src={item.img}
                                alt={item.name}
                                style={{
                                  width: 52,
                                  height: 52,
                                  borderRadius: 10,
                                  objectFit: "cover",
                                  background: "#FBF3EB",
                                }}
                                onError={(e) =>
                                  (e.target.style.display = "none")
                                }
                              />
                            </td>
                            <td className="td">
                              <p
                                style={{
                                  fontWeight: 600,
                                  fontSize: 15,
                                  color: "#1A1209",
                                  marginBottom: 3,
                                }}
                              >
                                {item.name}
                              </p>
                              <p
                                style={{
                                  fontSize: 12,
                                  color: "#A8876E",
                                  maxWidth: 220,
                                }}
                              >
                                {item.description}
                              </p>
                            </td>
                            <td className="td">
                              <span className="bdg bg-saffron">
                                {item.category}
                              </span>
                            </td>
                            <td className="td">
                              <span
                                style={{
                                  color: "#E8541A",
                                  fontWeight: 800,
                                  fontSize: 17,
                                }}
                              >
                                &#8377;{item.price}
                              </span>
                            </td>
                            <td className="td">
                              <label className="tog">
                                <input
                                  type="checkbox"
                                  checked={!!item.available}
                                  onChange={() => handleToggle(item.id)}
                                />
                                <span className="tog-sl" />
                              </label>
                            </td>
                            <td className="td">
                              <div style={{ display: "flex", gap: 8 }}>
                                <button
                                  onClick={() => openEdit(item)}
                                  style={{
                                    padding: "6px 14px",
                                    borderRadius: 8,
                                    border: "1.5px solid #E8D5C0",
                                    background: "#fff",
                                    color: "#6B4F3A",
                                    fontSize: 13,
                                    cursor: "pointer",
                                    fontFamily: "'DM Sans',sans-serif",
                                    fontWeight: 500,
                                  }}
                                >
                                  Edit
                                </button>
                                <button
                                  onClick={() =>
                                    handleDelete(item.id, item.name)
                                  }
                                  style={{
                                    padding: "6px 14px",
                                    borderRadius: 8,
                                    border: "1.5px solid #FFCDD2",
                                    background: "#fff",
                                    color: "#C62828",
                                    fontSize: 13,
                                    cursor: "pointer",
                                    fontFamily: "'DM Sans',sans-serif",
                                    fontWeight: 500,
                                  }}
                                >
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}

            {tab === "orders" && (
              <>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill,minmax(130px,1fr))",
                    gap: 12,
                    marginBottom: 20,
                  }}
                >
                  {[
                    {
                      l: "Total",
                      v: orders.length,
                      c: "#6B4F3A",
                      bg: "#FFF8F0",
                      border: "#F0E4D4",
                    },
                    {
                      l: "Active",
                      v: orders.filter((o) => o.status !== "Collected").length,
                      c: "#E65100",
                      bg: "#FFF3E0",
                      border: "#FFCC80",
                    },
                    {
                      l: "Ready",
                      v: orders.filter((o) => o.status === "Ready").length,
                      c: "#1A8F6B",
                      bg: "#E8F5EF",
                      border: "#A8DFC9",
                    },
                    {
                      l: "Collected",
                      v: orders.filter((o) => o.status === "Collected").length,
                      c: "#A8876E",
                      bg: "#FFF8F0",
                      border: "#F0E4D4",
                    },
                  ].map(({ l, v, c, bg, border }) => (
                    <div
                      key={l}
                      style={{
                        background: bg,
                        border: `1.5px solid ${border}`,
                        borderRadius: 12,
                        padding: "14px",
                        textAlign: "center",
                      }}
                    >
                      <p
                        style={{
                          fontSize: 28,
                          fontWeight: 800,
                          color: c,
                          lineHeight: 1,
                        }}
                      >
                        {v}
                      </p>
                      <p
                        style={{
                          fontSize: 13,
                          color: "#A8876E",
                          marginTop: 4,
                          fontWeight: 500,
                        }}
                      >
                        {l}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="card" style={{ overflow: "hidden" }}>
                  <div style={{ overflowX: "auto" }}>
                    <table
                      style={{ width: "100%", borderCollapse: "collapse" }}
                    >
                      <thead>
                        <tr style={{ background: "#FFF8F0" }}>
                          {[
                            "Order ID",
                            "Guest",
                            "Type",
                            "Items",
                            "Total",
                            "Source",
                            "Status",
                            "Time",
                          ].map((h) => (
                            <th key={h} className="th">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {[...orders].reverse().map((order) => (
                          <tr key={order.id}>
                            <td className="td">
                              <p
                                style={{
                                  fontWeight: 800,
                                  color: "#E8541A",
                                  fontSize: 15,
                                  fontVariantNumeric: "tabular-nums",
                                }}
                              >
                                {order.id}
                              </p>
                            </td>
                            <td className="td">
                              <p
                                style={{
                                  fontWeight: 600,
                                  fontSize: 14,
                                  color: "#1A1209",
                                }}
                              >
                                {order.customer}
                              </p>
                              <p style={{ fontSize: 12, color: "#A8876E" }}>
                                {order.phone}
                              </p>
                            </td>
                            <td
                              className="td"
                              style={{ fontSize: 14, fontWeight: 500 }}
                            >
                              {order.mode === "dining"
                                ? `Table ${order.table_no}`
                                : "Parcel"}
                            </td>
                            <td
                              className="td"
                              style={{ fontSize: 14, fontWeight: 500 }}
                            >
                              {order.items?.reduce((s, i) => s + i.qty, 0)}
                            </td>
                            <td className="td">
                              <span
                                style={{
                                  color: "#E8541A",
                                  fontWeight: 800,
                                  fontSize: 15,
                                }}
                              >
                                &#8377;{order.total}
                              </span>
                            </td>
                            <td className="td">
                              <span
                                className={`bdg ${order.source === "staff" ? "bg-purple" : "bg-blue"}`}
                              >
                                {order.source}
                              </span>
                            </td>
                            <td className="td">
                              <span
                                className={`bdg ${sBdg[order.status] || "bg-saffron"}`}
                                style={{ fontSize: 11 }}
                              >
                                {order.status}
                              </span>
                            </td>
                            <td
                              className="td"
                              style={{
                                fontSize: 12,
                                color: "#A8876E",
                                whiteSpace: "nowrap",
                                fontWeight: 500,
                              }}
                            >
                              {order.created_at
                                ? new Date(order.created_at).toLocaleTimeString(
                                    "en-IN",
                                    { hour: "2-digit", minute: "2-digit" },
                                  )
                                : ""}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </>
        )}
      </div>

      {/* Add/Edit Modal */}
      {modal && (
        <div
          className="modal-bg"
          onClick={(e) => e.target === e.currentTarget && closeModal()}
        >
          <div
            className="card"
            style={{
              width: "100%",
              maxWidth: 500,
              padding: 32,
              maxHeight: "90vh",
              overflowY: "auto",
              boxShadow: "0 20px 60px rgba(26,18,9,.2)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 24,
              }}
            >
              <h3 style={{ fontSize: 22, fontWeight: 800, color: "#1A1209" }}>
                {modal === "add" ? "Add New Item" : "Edit Item"}
              </h3>
              <button
                onClick={closeModal}
                style={{
                  background: "#FFF8F0",
                  border: "1px solid #F0E4D4",
                  borderRadius: 8,
                  color: "#A8876E",
                  fontSize: 18,
                  cursor: "pointer",
                  width: 36,
                  height: 36,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                &#10005;
              </button>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 16,
              }}
            >
              <div style={{ gridColumn: "1/-1" }}>
                <label className="lbl">Item Name *</label>
                <input
                  className="input"
                  placeholder="e.g. Chicken Biryani"
                  value={form.name}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, name: e.target.value }))
                  }
                />
              </div>
              <div>
                <label className="lbl">Category *</label>
                <select
                  className="select"
                  value={form.category}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, category: e.target.value }))
                  }
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="lbl">Price (&#8377;) *</label>
                <input
                  className="input"
                  type="number"
                  placeholder="e.g. 250"
                  value={form.price}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, price: e.target.value }))
                  }
                />
              </div>
              <div style={{ gridColumn: "1/-1" }}>
                <label className="lbl">Description</label>
                <input
                  className="input"
                  placeholder="Short description..."
                  value={form.description}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, description: e.target.value }))
                  }
                />
              </div>
              <div style={{ gridColumn: "1/-1" }}>
                <label className="lbl">Image URL</label>
                <input
                  className="input"
                  placeholder="https://images.unsplash.com/..."
                  value={form.img}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, img: e.target.value }))
                  }
                />
                {form.img && (
                  <img
                    src={form.img}
                    alt="preview"
                    style={{
                      marginTop: 10,
                      width: "100%",
                      height: 140,
                      objectFit: "cover",
                      borderRadius: 12,
                      background: "#FBF3EB",
                    }}
                    onError={(e) => (e.target.style.display = "none")}
                  />
                )}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <label className="lbl" style={{ marginBottom: 0 }}>
                  Available
                </label>
                <label className="tog">
                  <input
                    type="checkbox"
                    checked={form.available}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, available: e.target.checked }))
                    }
                  />
                  <span className="tog-sl" />
                </label>
              </div>
            </div>
            {formErr && (
              <div
                style={{
                  background: "#FFEBEE",
                  border: "1px solid #FFCDD2",
                  borderRadius: 9,
                  padding: "10px 14px",
                  marginTop: 14,
                }}
              >
                <p style={{ color: "#C62828", fontSize: 13, fontWeight: 500 }}>
                  {formErr}
                </p>
              </div>
            )}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 12,
                marginTop: 22,
              }}
            >
              <button
                className="btn-ghost"
                style={{ padding: 14 }}
                onClick={closeModal}
              >
                Cancel
              </button>
              <button
                className="btn-primary"
                style={{ padding: 14 }}
                disabled={saving}
                onClick={handleSave}
              >
                {saving
                  ? "Saving..."
                  : modal === "add"
                    ? "Add Item"
                    : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
