import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { getAllOrders } from "../../api";
import { PinAuth } from "../../components/Shared";

export default function DisplayBoard() {
  const navigate = useNavigate();
  const [auth, setAuth] = useState(false);
  if (!auth)
    return (
      <PinAuth
        role="display"
        accentColor="#1A8F6B"
        icon={
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
            <rect
              x="2"
              y="3"
              width="20"
              height="14"
              rx="2"
              fill="#1A8F6B"
              fillOpacity=".2"
              stroke="#1A8F6B"
              strokeWidth="1.5"
            />
            <path
              d="M6 8h12M6 11h8M6 14h5"
              stroke="#1A8F6B"
              strokeWidth="1.3"
              strokeLinecap="round"
            />
            <path
              d="M8 21h8M12 17v4"
              stroke="#1A8F6B"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <circle cx="17" cy="6" r="1.5" fill="#1A8F6B" />
          </svg>
        }
        title="Display Board"
        onSuccess={() => setAuth(true)}
        onBack={() => navigate("/staff")}
      />
    );
  return <LiveBoard onExit={() => navigate("/staff")} />;
}

const STATUS_CFG = {
  "Order Received": {
    label: "Waiting",
    bg: "#FFF3E0",
    border: "#FFCC80",
    text: "#E65100",
    dot: "#E65100",
    cardBg: "#FFFBF5",
  },
  Preparing: {
    label: "Preparing",
    bg: "#E8F0FB",
    border: "#AABFE8",
    text: "#1565C0",
    dot: "#1565C0",
    cardBg: "#F5F8FF",
  },
  Ready: {
    label: "READY",
    bg: "#E8F5EF",
    border: "#4CAF80",
    text: "#1A8F6B",
    dot: "#1A8F6B",
    cardBg: "#F0FDF8",
  },
  Collected: {
    label: "Done",
    bg: "#F5F0EB",
    border: "#E0C8B0",
    text: "#A8876E",
    dot: "#C4A882",
    cardBg: "#FFF8F0",
  },
};
const STEPS = ["Order Received", "Preparing", "Ready"];

function StatusPill({ status, large = false }) {
  const c = STATUS_CFG[status] || STATUS_CFG["Order Received"];
  const isReady = status === "Ready";
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: large ? 7 : 5,
        background: isReady ? "#1A8F6B" : c.bg,
        border: `2px solid ${isReady ? "#1A8F6B" : c.border}`,
        borderRadius: 30,
        padding: large ? "6px 16px" : "4px 12px",
        boxShadow: isReady ? "0 0 12px #1A8F6B55" : "none",
      }}
    >
      <div
        style={{
          width: large ? 9 : 7,
          height: large ? 9 : 7,
          borderRadius: "50%",
          background: isReady ? "#fff" : c.dot,
          animation: isReady ? "pulse 1s infinite" : "none",
        }}
      />
      <span
        style={{
          fontSize: large ? 14 : 11,
          fontWeight: 800,
          color: isReady ? "#fff" : c.text,
          letterSpacing: 0.5,
        }}
      >
        {c.label}
      </span>
    </div>
  );
}

function LiveBoard({ onExit }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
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
    pollRef.current = setInterval(fetchOrders, 5000);
    timerRef.current = setInterval(() => setTick((t) => t + 1), 1000);
    return () => {
      clearInterval(pollRef.current);
      clearInterval(timerRef.current);
    };
  }, [fetchOrders]);

  const active = orders.filter((o) => o.status !== "Collected");

  // Group by table (dining) or per-order (parcel — each parcel is its own card)
  const grouped = {};
  active.forEach((o) => {
    const key = o.mode === "dining" ? `T_${o.table_no}` : `P_${o.id}`;
    if (!grouped[key])
      grouped[key] = {
        key,
        isParcel: o.mode !== "dining",
        tableNo: o.mode === "dining" ? o.table_no : null,
        guest: o.customer,
        phone: o.phone,
        orders: [],
      };
    grouped[key].orders.push(o);
  });

  // Sort: ready first, then by table label
  const priority = { Ready: 0, Preparing: 1, "Order Received": 2 };
  const groups = Object.values(grouped).sort((a, b) => {
    const aWorst = a.orders.reduce(
      (w, o) => Math.min(w, priority[o.status] ?? 3),
      3,
    );
    const bWorst = b.orders.reduce(
      (w, o) => Math.min(w, priority[o.status] ?? 3),
      3,
    );
    if (aWorst !== bWorst) return aWorst - bWorst;
    if (!a.isParcel && b.isParcel) return -1;
    if (a.isParcel && !b.isParcel) return 1;
    return (a.tableNo || "").localeCompare(b.tableNo || "");
  });

  const readyCount = active.filter((o) => o.status === "Ready").length;
  const preparingCount = active.filter((o) => o.status === "Preparing").length;
  const receivedCount = active.filter(
    (o) => o.status === "Order Received",
  ).length;

  const now = new Date();
  const timeStr = now.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const dateStr = now.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#FFF8F0",
        display: "flex",
        flexDirection: "column",
        fontFamily: "'DM Sans',sans-serif",
      }}
    >
      {/* Top stripe */}
      <div
        style={{
          height: 5,
          background: "linear-gradient(90deg,#E8541A,#FF8C42,#1A8F6B,#1565C0)",
        }}
      />

      {/* Header */}
      <div
        style={{
          background: "#fff",
          borderBottom: "1.5px solid #F0E4D4",
          boxShadow: "0 3px 16px rgba(100,60,20,.08)",
          padding: "14px 28px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexShrink: 0,
        }}
      >
        {/* Brand */}
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div
            style={{
              width: 48,
              height: 48,
              background: "linear-gradient(135deg,#E8541A,#FF6B35)",
              borderRadius: 14,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 4px 14px rgba(232,84,26,.25)",
            }}
          >
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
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
                letterSpacing: 4,
                color: "#E8541A",
                textTransform: "uppercase",
                fontWeight: 600,
              }}
            >
              The Grand Thanjavur
            </p>
            <p
              style={{
                fontSize: 20,
                fontWeight: 800,
                color: "#1A1209",
                lineHeight: 1.1,
              }}
            >
              Live Order Display
            </p>
          </div>
        </div>

        {/* Counter pills */}
        <div style={{ display: "flex", gap: 12 }}>
          {[
            {
              l: "Waiting",
              v: receivedCount,
              c: "#E65100",
              bg: "#FFF3E0",
              border: "#FFCC80",
            },
            {
              l: "Preparing",
              v: preparingCount,
              c: "#1565C0",
              bg: "#E8F0FB",
              border: "#AABFE8",
            },
            {
              l: "Ready",
              v: readyCount,
              c: "#1A8F6B",
              bg: "#E8F5EF",
              border: "#A8DFC9",
              glow: readyCount > 0,
            },
            {
              l: "Total",
              v: active.length,
              c: "#6B4F3A",
              bg: "#FFF8F0",
              border: "#F0E4D4",
            },
          ].map(({ l, v, c, bg, border, glow }) => (
            <div
              key={l}
              style={{
                textAlign: "center",
                background: bg,
                border: `1.5px solid ${border}`,
                borderRadius: 14,
                padding: "10px 20px",
                minWidth: 80,
                boxShadow: glow ? `0 0 16px ${c}44` : "none",
                transition: "box-shadow .4s",
              }}
            >
              <p
                style={{
                  fontSize: 30,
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
                  fontSize: 11,
                  color: "#A8876E",
                  marginTop: 3,
                  fontWeight: 600,
                  textTransform: "uppercase",
                  letterSpacing: 0.4,
                }}
              >
                {l}
              </p>
            </div>
          ))}
        </div>

        {/* Clock + exit */}
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{ textAlign: "right" }}>
            <p
              style={{
                fontSize: 30,
                fontWeight: 200,
                color: "#1A1209",
                letterSpacing: 1,
                fontVariantNumeric: "tabular-nums",
                lineHeight: 1,
              }}
            >
              {timeStr}
            </p>
            <p style={{ fontSize: 12, color: "#A8876E", marginTop: 4 }}>
              {dateStr}
            </p>
          </div>
          <button
            onClick={onExit}
            style={{
              background: "#FFF0E8",
              border: "1.5px solid #FFCBA8",
              borderRadius: 10,
              color: "#E8541A",
              fontSize: 13,
              padding: "8px 16px",
              cursor: "pointer",
              fontFamily: "'DM Sans',sans-serif",
              fontWeight: 600,
            }}
          >
            Exit
          </button>
        </div>
      </div>

      {/* Ready ticker */}
      {readyCount > 0 && (
        <div
          style={{
            background: "#1A8F6B",
            padding: "10px 28px",
            display: "flex",
            alignItems: "center",
            gap: 12,
            flexShrink: 0,
            boxShadow: "0 2px 12px rgba(26,143,107,.3)",
          }}
        >
          <div
            style={{
              width: 10,
              height: 10,
              borderRadius: "50%",
              background: "#fff",
              animation: "pulse 1s infinite",
              flexShrink: 0,
            }}
          />
          <p
            style={{
              fontSize: 15,
              fontWeight: 800,
              color: "#fff",
              letterSpacing: 0.5,
            }}
          >
            READY TO SERVE &nbsp;&mdash;&nbsp;
            {active
              .filter((o) => o.status === "Ready")
              .map((o) =>
                o.mode === "dining"
                  ? `Table ${o.table_no} (${o.customer})`
                  : `Parcel (${o.customer})`,
              )
              .join("   ·   ")}
          </p>
        </div>
      )}

      {/* Board */}
      <div style={{ flex: 1, overflowY: "auto", padding: "20px 24px 28px" }}>
        {loading ? (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              height: "55vh",
            }}
          >
            <div style={{ textAlign: "center" }}>
              <div className="spinner" style={{ marginBottom: 16 }} />
              <p style={{ color: "#A8876E", fontSize: 14 }}>
                Loading orders...
              </p>
            </div>
          </div>
        ) : groups.length === 0 ? (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              height: "55vh",
              textAlign: "center",
            }}
          >
            <div>
              <svg
                width="64"
                height="64"
                viewBox="0 0 24 24"
                fill="none"
                style={{ margin: "0 auto 18px", opacity: 0.2 }}
              >
                <circle
                  cx="12"
                  cy="12"
                  r="9"
                  stroke="#A8876E"
                  strokeWidth="1.5"
                />
                <path
                  d="M8 12h8M12 8v8"
                  stroke="#A8876E"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
              <p style={{ fontSize: 22, fontWeight: 700, color: "#C4A882" }}>
                No active orders
              </p>
              <p style={{ fontSize: 15, color: "#D4B896", marginTop: 8 }}>
                Orders will appear here as they come in
              </p>
            </div>
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill,minmax(320px,1fr))",
              gap: 18,
            }}
          >
            {groups.map((group) => (
              <GroupCard key={group.key} group={group} />
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      <div
        style={{
          background: "#fff",
          borderTop: "1px solid #F0E4D4",
          padding: "9px 28px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <p style={{ fontSize: 13, color: "#C4A882", fontWeight: 500 }}>
          {groups.length} active table{groups.length !== 1 ? "s" : ""}{" "}
          &nbsp;&middot;&nbsp; {active.length} orders in progress
        </p>
        <p
          style={{
            fontSize: 12,
            color: "#D4B896",
            animation: "pulse 3s infinite",
          }}
        >
          Auto-refreshes every 5 seconds
        </p>
      </div>
    </div>
  );
}

function GroupCard({ group }) {
  const priority = { Ready: 0, Preparing: 1, "Order Received": 2 };
  const worstStatus = group.orders.reduce(
    (w, o) => ((priority[o.status] ?? 3) < (priority[w] ?? 3) ? o.status : w),
    "Order Received",
  );
  const cfg = STATUS_CFG[worstStatus];
  const isReady = worstStatus === "Ready";

  return (
    <div
      style={{
        background: "#fff",
        border: `2px solid ${isReady ? "#1A8F6B" : cfg.border}`,
        borderRadius: 18,
        overflow: "hidden",
        boxShadow: isReady
          ? "0 0 0 3px #1A8F6B22, 0 6px 24px rgba(26,143,107,.18)"
          : "0 3px 14px rgba(100,60,20,.07)",
        transition: "all .4s",
      }}
    >
      {/* Top accent bar */}
      <div
        style={{
          height: 5,
          background: isReady
            ? "#1A8F6B"
            : `linear-gradient(90deg,${cfg.dot},${cfg.dot}88)`,
        }}
      />

      {/* ── BIG TABLE NUMBER + CUSTOMER ── */}
      <div
        style={{
          background: isReady ? "#E8F5EF" : cfg.cardBg,
          padding: "16px 20px 14px",
          borderBottom: `1.5px solid ${cfg.border}55`,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        <div>
          {/* Table number — very large, TV-readable */}
          {!group.isParcel ? (
            <p
              style={{
                fontSize: 52,
                fontWeight: 900,
                color: isReady ? "#1A8F6B" : "#1A1209",
                lineHeight: 1,
                letterSpacing: -1,
                fontVariantNumeric: "tabular-nums",
                marginBottom: 4,
              }}
            >
              {group.tableNo}
            </p>
          ) : (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                marginBottom: 4,
              }}
            >
              <div
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 12,
                  background: "#FFF8E1",
                  border: "2px solid #FFE082",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <svg
                  width="22"
                  height="22"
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
              </div>
              <p
                style={{
                  fontSize: 28,
                  fontWeight: 800,
                  color: "#D4841A",
                  lineHeight: 1,
                }}
              >
                Parcel
              </p>
            </div>
          )}

          {/* Customer name — large and bold */}
          <p
            style={{
              fontSize: 22,
              fontWeight: 800,
              color: "#1A1209",
              lineHeight: 1.1,
              marginBottom: 2,
            }}
          >
            {group.guest}
          </p>
          {group.phone && (
            <p style={{ fontSize: 13, color: "#A8876E", fontWeight: 500 }}>
              {group.phone}
            </p>
          )}
        </div>

        {/* Status pill — large */}
        <div style={{ flexShrink: 0, textAlign: "center" }}>
          <StatusPill status={worstStatus} large />
          <p
            style={{
              fontSize: 11,
              color: "#A8876E",
              marginTop: 6,
              fontWeight: 500,
            }}
          >
            {group.orders.length} order{group.orders.length > 1 ? "s" : ""}
          </p>
        </div>
      </div>

      {/* Orders */}
      <div style={{ padding: "14px 18px 16px" }}>
        {group.orders.map((order, idx) => {
          const sc = STATUS_CFG[order.status] || STATUS_CFG["Order Received"];
          const stepIdx = STEPS.indexOf(order.status);
          return (
            <div
              key={order.id}
              style={{ marginBottom: idx < group.orders.length - 1 ? 16 : 0 }}
            >
              {group.orders.length > 1 && (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: 10,
                  }}
                >
                  <span
                    style={{
                      fontSize: 14,
                      fontWeight: 800,
                      color: "#E8541A",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {order.id}
                  </span>
                  <StatusPill status={order.status} />
                </div>
              )}

              {/* Progress steps */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 2,
                  marginBottom: 12,
                }}
              >
                {STEPS.map((s, i) => {
                  const done = i <= stepIdx;
                  const active = i === stepIdx;
                  const sc2 = STATUS_CFG[s];
                  return (
                    <div
                      key={s}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        flex: i < STEPS.length - 1 ? 1 : "none",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          gap: 4,
                        }}
                      >
                        <div
                          style={{
                            width: 28,
                            height: 28,
                            borderRadius: "50%",
                            background: done ? sc2.dot : "#F5EDE4",
                            border: `2.5px solid ${done ? sc2.dot : "#E8D5C0"}`,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            boxShadow: active
                              ? `0 0 0 5px ${sc2.dot}22`
                              : "none",
                            transition: "all .35s",
                          }}
                        >
                          {done && i < stepIdx ? (
                            <svg
                              width="13"
                              height="13"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="#fff"
                              strokeWidth="2.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <path d="M20 6L9 17l-5-5" />
                            </svg>
                          ) : done ? (
                            <div
                              style={{
                                width: 8,
                                height: 8,
                                borderRadius: "50%",
                                background: "#fff",
                              }}
                            />
                          ) : null}
                        </div>
                        <span
                          style={{
                            fontSize: 10,
                            color: done ? sc2.text : "#C4A882",
                            fontWeight: done ? 700 : 400,
                            whiteSpace: "nowrap",
                          }}
                        >
                          {sc2.label}
                        </span>
                      </div>
                      {i < STEPS.length - 1 && (
                        <div
                          style={{
                            flex: 1,
                            height: 3,
                            background: i < stepIdx ? sc2.dot : "#F0E4D4",
                            borderRadius: 3,
                            margin: "0 5px",
                            marginBottom: 18,
                            transition: "background .4s",
                          }}
                        />
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Items */}
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 6,
                  marginBottom: order.status === "Ready" ? 10 : 0,
                }}
              >
                {order.items?.map((item) => (
                  <span
                    key={item.id}
                    style={{
                      fontSize: 13,
                      background: "#FFF8F0",
                      border: "1px solid #F0E4D4",
                      borderRadius: 8,
                      padding: "4px 10px",
                      color: "#6B4F3A",
                      fontWeight: 600,
                    }}
                  >
                    {item.name} &times;{item.qty}
                  </span>
                ))}
              </div>

              {/* Ready banner */}
              {order.status === "Ready" && (
                <div
                  style={{
                    padding: "10px 14px",
                    background: "#E8F5EF",
                    border: "2px solid #1A8F6B",
                    borderRadius: 10,
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    boxShadow: "0 0 12px rgba(26,143,107,.15)",
                  }}
                >
                  <div
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: "50%",
                      background: "#1A8F6B",
                      animation: "pulse 1s infinite",
                      flexShrink: 0,
                    }}
                  />
                  <span
                    style={{
                      fontSize: 14,
                      color: "#1A8F6B",
                      fontWeight: 800,
                      letterSpacing: 0.3,
                    }}
                  >
                    {group.isParcel
                      ? "Ready for pickup at counter!"
                      : `Ready — serve at ${group.tableNo}!`}
                  </span>
                </div>
              )}

              {idx < group.orders.length - 1 && (
                <div
                  style={{
                    height: 1.5,
                    background: "#F0E4D4",
                    margin: "14px 0 0",
                  }}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Card footer */}
      <div
        style={{
          padding: "9px 18px",
          borderTop: `1.5px solid ${cfg.border}66`,
          background: isReady ? "#E8F5EF" : "#FAFAFA",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <span style={{ fontSize: 13, color: "#A8876E", fontWeight: 500 }}>
          {group.orders.reduce(
            (s, o) => s + (o.items?.reduce((ss, i) => ss + i.qty, 0) || 0),
            0,
          )}{" "}
          items total
        </span>
        <span
          style={{
            fontSize: 16,
            fontWeight: 800,
            color: isReady ? "#1A8F6B" : "#E8541A",
          }}
        >
          &#8377;{group.orders.reduce((s, o) => s + o.total, 0)}
        </span>
      </div>
    </div>
  );
}
