import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { getAllOrders, updateOrderStatus } from "../../api";
import { PinAuth } from "../../components/Shared";

export default function KitchenDashboard() {
  const navigate = useNavigate();
  const [auth, setAuth] = useState(false);
  if (!auth)
    return (
      <PinAuth
        role="kitchen"
        accentColor="#1565C0"
        icon={
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
            <path
              d="M8 11V9a4 4 0 118 0v2"
              stroke="#1565C0"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <rect
              x="6"
              y="11"
              width="12"
              height="8"
              rx="1"
              fill="#1565C0"
              fillOpacity=".12"
              stroke="#1565C0"
              strokeWidth="1.5"
            />
            <path
              d="M9.5 15.5h5M9.5 18h3"
              stroke="#1565C0"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        }
        title="Kitchen"
        onSuccess={() => setAuth(true)}
        onBack={() => navigate("/staff")}
      />
    );
  return <KitchenKDS onLogout={() => navigate("/staff")} />;
}

const COLS = [
  {
    key: "Order Received",
    label: "New Orders",
    color: "#E65100",
    bg: "#FFF3E0",
    border: "#FFCC80",
    btnBg: "#E65100",
    btnLabel: "Start Preparing",
    next: "Preparing",
  },
  {
    key: "Preparing",
    label: "Preparing",
    color: "#1565C0",
    bg: "#E8F0FB",
    border: "#AABFE8",
    btnBg: "#1565C0",
    btnLabel: "Mark Ready",
    next: "Ready",
  },
  {
    key: "Ready",
    label: "Ready",
    color: "#1A8F6B",
    bg: "#E8F5EF",
    border: "#A8DFC9",
    btnBg: null,
    btnLabel: null,
    next: null,
  },
];

function KitchenKDS({ onLogout }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("Order Received"); // mobile tab
  const [tick, setTick] = useState(0);
  const pollRef = useRef(null);
  const timerRef = useRef(null);

  const fetchOrders = useCallback(async () => {
    try {
      setOrders(await getAllOrders());
    } catch (e) {
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
    pollRef.current = setInterval(fetchOrders, 4000);
    timerRef.current = setInterval(() => setTick((t) => t + 1), 1000);
    return () => {
      clearInterval(pollRef.current);
      clearInterval(timerRef.current);
    };
  }, [fetchOrders]);

  const handleUpdate = async (id, status) => {
    try {
      const updated = await updateOrderStatus(id, status);
      setOrders((o) => o.map((ord) => (ord.id === id ? updated : ord)));
    } catch (e) {
      alert(e.message);
    }
  };

  const counts = {
    new: orders.filter((o) => o.status === "Order Received").length,
    cooking: orders.filter((o) => o.status === "Preparing").length,
    ready: orders.filter((o) => o.status === "Ready").length,
    total: orders.filter((o) => o.status !== "Collected").length,
  };

  const getElapsed = (created_at) => {
    if (!created_at) return "";
    const diff = Math.floor(
      (Date.now() - new Date(created_at).getTime()) / 1000,
    );
    return diff < 60 ? `${diff}s` : `${Math.floor(diff / 60)}m ${diff % 60}s`;
  };
  const getTimerColor = (created_at) => {
    if (!created_at) return "#A8876E";
    const mins = (Date.now() - new Date(created_at).getTime()) / 60000;
    if (mins > 15) return "#C62828";
    if (mins > 8) return "#E65100";
    return "#1A8F6B";
  };

  const now = new Date().toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  const OrderCard = ({ order, col }) => (
    <div
      style={{
        background: "#fff",
        border: `1px solid ${col.border}`,
        borderRadius: 13,
        marginBottom: 11,
        overflow: "hidden",
        boxShadow: "0 2px 8px rgba(100,60,20,.07)",
      }}
    >
      <div
        style={{
          height: 3,
          background: `linear-gradient(90deg,${col.color},${col.color}88)`,
        }}
      />
      <div
        style={{
          padding: "11px 13px 9px",
          borderBottom: "1px solid #FBF3EB",
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
        }}
      >
        <div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 7,
              marginBottom: 2,
            }}
          >
            <p
              style={{
                fontSize: 18,
                fontWeight: 800,
                color: "#E8541A",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {order.id}
            </p>
            {order.source === "staff" && (
              <span className="bdg bg-purple" style={{ fontSize: 10 }}>
                Staff
              </span>
            )}
          </div>
          <p style={{ fontSize: 12, color: "#A8876E", fontWeight: 500 }}>
            {order.customer}
            {order.staff_name ? ` · via ${order.staff_name}` : ""}
          </p>
        </div>
        <div
          style={{
            textAlign: "right",
            display: "flex",
            alignItems: "center",
            gap: 5,
          }}
        >
          <svg
            width="11"
            height="11"
            viewBox="0 0 24 24"
            fill="none"
            stroke={getTimerColor(order.created_at)}
            strokeWidth="2"
            strokeLinecap="round"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 3" />
          </svg>
          <div>
            <p
              style={{
                fontSize: 14,
                fontWeight: 700,
                color: getTimerColor(order.created_at),
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {getElapsed(order.created_at)}
            </p>
            <p style={{ fontSize: 9, color: "#A8876E" }}>elapsed</p>
          </div>
        </div>
      </div>
      <div
        style={{
          padding: "8px 13px",
          borderBottom: "1px solid #FBF3EB",
          display: "flex",
          gap: 12,
          alignItems: "center",
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
          {order.mode === "dining" ? (
            <svg
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#E8541A"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 11l1-7h16l1 7" />
              <path d="M3 11h18v2a4 4 0 01-4 4H7a4 4 0 01-4-4v-2z" />
            </svg>
          ) : (
            <svg
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#D4841A"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M21 8l-9-5-9 5v8l9 5 9-5V8z" />
              <path d="M12 3v18M3 8l9 5 9-5" />
            </svg>
          )}
          <span style={{ fontSize: 13, fontWeight: 600, color: "#1A1209" }}>
            {order.mode === "dining" ? `Table ${order.table_no}` : "Parcel"}
          </span>
        </div>
        <span style={{ fontSize: 12, color: "#A8876E" }}>
          {order.items?.reduce((s, i) => s + i.qty, 0)} items
        </span>
        <span style={{ fontSize: 13, color: "#E8541A", fontWeight: 700 }}>
          &#8377;{order.total}
        </span>
      </div>
      <div style={{ padding: "9px 13px 11px" }}>
        {order.items?.map((item, ii) => (
          <div
            key={item.id}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              paddingBottom: 8,
              marginBottom: 8,
              borderBottom:
                ii < order.items.length - 1 ? "1px solid #FBF3EB" : "none",
            }}
          >
            <img
              src={item.img}
              alt={item.name}
              style={{
                width: 32,
                height: 32,
                borderRadius: 7,
                objectFit: "cover",
                flexShrink: 0,
                background: "#FBF3EB",
              }}
              onError={(e) => (e.target.style.display = "none")}
            />
            <span
              style={{
                flex: 1,
                fontSize: 13,
                color: "#1A1209",
                fontWeight: 500,
              }}
            >
              {item.name}
            </span>
            <div
              style={{
                minWidth: 32,
                height: 24,
                borderRadius: 6,
                background: col.bg,
                border: `1.5px solid ${col.border}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <span style={{ fontSize: 12, fontWeight: 700, color: col.color }}>
                x{item.qty}
              </span>
            </div>
          </div>
        ))}
      </div>
      <div style={{ padding: "0 11px 11px" }}>
        {col.next ? (
          <button
            onClick={() => handleUpdate(order.id, col.next)}
            style={{
              width: "100%",
              padding: "10px",
              borderRadius: 9,
              border: "none",
              background: col.btnBg,
              color: "#fff",
              fontSize: 14,
              cursor: "pointer",
              fontFamily: "'DM Sans',sans-serif",
              fontWeight: 600,
              transition: "all .2s",
              boxShadow: `0 3px 10px ${col.color}33`,
            }}
          >
            {col.btnLabel} &rarr;
          </button>
        ) : (
          <div
            style={{
              textAlign: "center",
              padding: "9px",
              background: "#E8F5EF",
              border: "1.5px solid #A8DFC9",
              borderRadius: 9,
            }}
          >
            <p style={{ fontSize: 13, color: "#1A8F6B", fontWeight: 600 }}>
              {order.mode === "dining"
                ? "Waiter will serve at table"
                : "Ready for counter pickup"}
            </p>
          </div>
        )}
      </div>
    </div>
  );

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
        .kitchen-kanban { display:grid; grid-template-columns:1fr 1fr 1fr; flex:1; overflow:hidden; }
        .kitchen-col { display:flex; flex-direction:column; border-right:1px solid #F0E4D4; background:var(--col-bg); overflow:hidden; }
        .kitchen-col:last-child { border-right:none; }
        .kitchen-mobile-tabs { display:none; }
        @media(max-width:700px){
          .kitchen-kanban { display:none !important; }
          .kitchen-mobile-tabs { display:flex !important; }
          .kitchen-mobile-content { display:block !important; }
        }
        .kitchen-mobile-content { display:none; flex:1; overflow-y:auto; padding:13px 13px 24px; }
      `}</style>

      <div
        style={{
          height: 4,
          background: "linear-gradient(90deg,#1565C0,#42A5F5,#1565C0)",
        }}
      />

      {/* Header */}
      <div
        style={{
          background: "#fff",
          borderBottom: "1px solid #F0E4D4",
          boxShadow: "0 2px 10px rgba(100,60,20,.06)",
          padding: "12px 16px",
          flexShrink: 0,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 10,
          }}
        >
          <div>
            <p
              style={{
                fontSize: 10,
                letterSpacing: 3,
                color: "#1565C0",
                textTransform: "uppercase",
                fontWeight: 600,
              }}
            >
              Kitchen Station
            </p>
            <h2
              style={{
                fontSize: "clamp(18px,4vw,24px)",
                fontWeight: 800,
                color: "#1A1209",
              }}
            >
              Live Orders
            </h2>
          </div>
          <div className="r-hide" style={{ textAlign: "center" }}>
            <p
              style={{
                fontSize: "clamp(18px,3vw,28px)",
                fontWeight: 300,
                color: "#1A1209",
                letterSpacing: 2,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {now}
            </p>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              flexWrap: "wrap",
            }}
          >
            <div style={{ display: "flex", gap: 8 }}>
              {[
                { l: "New", v: counts.new, c: "#E65100", bg: "#FFF3E0" },
                { l: "Cook", v: counts.cooking, c: "#1565C0", bg: "#E8F0FB" },
                { l: "Ready", v: counts.ready, c: "#1A8F6B", bg: "#E8F5EF" },
                { l: "All", v: counts.total, c: "#6B4F3A", bg: "#FFF8F0" },
              ].map(({ l, v, c, bg }) => (
                <div
                  key={l}
                  style={{
                    textAlign: "center",
                    background: bg,
                    borderRadius: 9,
                    padding: "6px 11px",
                    minWidth: 46,
                  }}
                >
                  <p
                    style={{
                      fontSize: "clamp(18px,3vw,24px)",
                      fontWeight: 800,
                      color: c,
                      lineHeight: 1,
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {v}
                  </p>
                  <p
                    style={{
                      fontSize: 9,
                      color: "#A8876E",
                      marginTop: 2,
                      fontWeight: 600,
                      textTransform: "uppercase",
                      letterSpacing: 0.3,
                    }}
                  >
                    {l}
                  </p>
                </div>
              ))}
            </div>
            <button
              onClick={onLogout}
              className="btn-danger"
              style={{ padding: "8px 14px", fontSize: 12 }}
            >
              Logout
            </button>
          </div>
        </div>
      </div>

      {/* Mobile tab switcher */}
      <div
        className="kitchen-mobile-tabs"
        style={{
          background: "#fff",
          borderBottom: "1px solid #F0E4D4",
          padding: "0 12px",
          flexShrink: 0,
        }}
      >
        {COLS.map((col) => {
          const count = orders.filter((o) => o.status === col.key).length;
          return (
            <button
              key={col.key}
              onClick={() => setActiveTab(col.key)}
              style={{
                flex: 1,
                padding: "12px 8px",
                border: "none",
                background: "transparent",
                cursor: "pointer",
                fontFamily: "'DM Sans',sans-serif",
                fontSize: 13,
                fontWeight: activeTab === col.key ? 700 : 500,
                color: activeTab === col.key ? col.color : "#A8876E",
                borderBottom:
                  activeTab === col.key
                    ? `2.5px solid ${col.color}`
                    : "2.5px solid transparent",
                transition: "all .2s",
              }}
            >
              {col.label}{" "}
              {count > 0 && (
                <span
                  style={{
                    background: col.color,
                    color: "#fff",
                    borderRadius: 10,
                    padding: "1px 7px",
                    fontSize: 11,
                    marginLeft: 4,
                  }}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Mobile content */}
      <div
        className="kitchen-mobile-content"
        style={{ flex: 1, overflowY: "auto", padding: "13px 13px 24px" }}
      >
        {loading ? (
          <div style={{ textAlign: "center", padding: "40px 0" }}>
            <div className="spinner" style={{ margin: "0 auto 12px" }} />
            <p style={{ color: "#A8876E", fontSize: 13 }}>Loading...</p>
          </div>
        ) : (
          (() => {
            const col = COLS.find((c) => c.key === activeTab);
            const colOrders = orders.filter((o) => o.status === activeTab);
            return colOrders.length === 0 ? (
              <div
                style={{ textAlign: "center", padding: "40px 0", opacity: 0.5 }}
              >
                <p style={{ fontSize: 15, color: "#A8876E" }}>No orders</p>
              </div>
            ) : (
              colOrders.map((order) => (
                <OrderCard key={order.id} order={order} col={col} />
              ))
            );
          })()
        )}
      </div>

      {/* Desktop kanban */}
      {loading ? (
        <div
          style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div style={{ textAlign: "center" }}>
            <div className="spinner" style={{ marginBottom: 14 }} />
            <p style={{ color: "#A8876E", fontSize: 13 }}>Loading orders...</p>
          </div>
        </div>
      ) : (
        <div className="kitchen-kanban">
          {COLS.map((col) => {
            const colOrders = orders.filter((o) => o.status === col.key);
            return (
              <div
                key={col.key}
                className="kitchen-col"
                style={{ "--col-bg": col.bg }}
              >
                <div
                  style={{
                    padding: "13px 16px 11px",
                    borderBottom: `2.5px solid ${col.border}`,
                    background: "#fff",
                    position: "sticky",
                    top: 0,
                    zIndex: 5,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <div
                      style={{ display: "flex", alignItems: "center", gap: 8 }}
                    >
                      <div
                        style={{
                          width: 9,
                          height: 9,
                          borderRadius: "50%",
                          background: col.color,
                          animation:
                            colOrders.length > 0 && col.key === "Order Received"
                              ? "pulse 1.5s infinite"
                              : "none",
                        }}
                      />
                      <span
                        style={{
                          fontSize: 15,
                          fontWeight: 700,
                          color: "#1A1209",
                        }}
                      >
                        {col.label}
                      </span>
                    </div>
                    <div
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: "50%",
                        background:
                          colOrders.length > 0 ? col.color : "#F0E4D4",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 13,
                        fontWeight: 700,
                        color: colOrders.length > 0 ? "#fff" : "#A8876E",
                        transition: "all .3s",
                      }}
                    >
                      {colOrders.length}
                    </div>
                  </div>
                </div>
                <div
                  style={{
                    flex: 1,
                    overflowY: "auto",
                    padding: "12px 12px 22px",
                  }}
                >
                  {colOrders.length === 0 ? (
                    <div
                      style={{
                        textAlign: "center",
                        paddingTop: 44,
                        opacity: 0.45,
                      }}
                    >
                      <p
                        style={{
                          fontSize: 14,
                          color: "#A8876E",
                          fontWeight: 500,
                        }}
                      >
                        No orders
                      </p>
                    </div>
                  ) : (
                    colOrders.map((order) => (
                      <OrderCard key={order.id} order={order} col={col} />
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
