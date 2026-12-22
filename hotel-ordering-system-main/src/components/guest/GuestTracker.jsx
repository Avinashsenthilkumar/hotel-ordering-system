"use client";
import { useSettings } from "@/components/settings";
import { useState, useEffect, useRef } from "react";
import { useParams, useLocation, useNavigate } from "@/lib/nav";
import { getOrder } from "@/lib/client";

const STEPS = ["Order Received", "Preparing", "Ready", "Collected"];
const STATUS_COLOR = {
  "Order Received": { bg: "#FFF3E0", border: "#FFCC80", text: "#E65100" },
  Preparing: { bg: "#E8F0FB", border: "#AABFE8", text: "#1565C0" },
  Ready: { bg: "#FFF8E1", border: "#FFE082", text: "#8D6E00" },
  Collected: { bg: "#E8F5EF", border: "#A8DFC9", text: "#1A8F6B" },
};

function OrderCard({ orderId, isLatest }) {
  const [order, setOrder] = useState(null);
  const pollRef = useRef(null);

  useEffect(() => {
    const fetch_ = async () => {
      try {
        setOrder(await getOrder(orderId));
      } catch (e) {}
    };
    fetch_();
    pollRef.current = setInterval(fetch_, 3000);
    return () => clearInterval(pollRef.current);
  }, [orderId]);

  if (!order)
    return (
      <div
        className="card"
        style={{
          padding: "14px 16px",
          marginBottom: 12,
          display: "flex",
          alignItems: "center",
          gap: 12,
        }}
      >
        <div
          className="spinner"
          style={{ width: 16, height: 16, flexShrink: 0 }}
        />
        <p style={{ color: "#A8876E", fontSize: 13 }}>Loading {orderId}...</p>
      </div>
    );

  if (order.status === "Cancelled")
    return (
      <div className="card" style={{ padding: "14px 16px", marginBottom: 12 }}>
        <p style={{ fontWeight: 700 }}>{order.id}</p>
        <p style={{ color: "#C62828", fontSize: 14 }}>This order was cancelled. Please ask our staff.</p>
      </div>
    );

  const stepIdx = STEPS.indexOf(order.status);
  const sc = STATUS_COLOR[order.status] || STATUS_COLOR["Order Received"];
  const isDone = order.status === "Collected";
  const isReady = order.status === "Ready";
  const totalQty = order.items?.reduce((s, i) => s + i.qty, 0) || 0;

  return (
    <div
      className="card"
      style={{
        marginBottom: 12,
        overflow: "hidden",
        border: isLatest ? "1.5px solid #FFCBA8" : "1px solid #F0E4D4",
        boxShadow: isLatest
          ? "0 3px 14px rgba(232,84,26,.1)"
          : "0 1px 6px rgba(100,60,20,.05)",
      }}
    >
      {isLatest && (
        <div
          style={{
            height: 3,
            background: "linear-gradient(90deg,#E8541A,#FF8C42)",
          }}
        />
      )}
      <div
        style={{
          padding: "12px 15px 10px",
          borderBottom: "1px solid #FBF3EB",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 8,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <p
            style={{
              fontSize: 16,
              fontWeight: 800,
              color: "#E8541A",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {order.id}
          </p>
          {isLatest && (
            <span className="bdg bg-saffron" style={{ fontSize: 10 }}>
              Latest
            </span>
          )}
        </div>
        <span
          className="bdg"
          style={{
            background: sc.bg,
            border: `1.5px solid ${sc.border}`,
            color: sc.text,
            fontSize: 11,
          }}
        >
          {order.status}
        </span>
      </div>

      {/* Mini progress */}
      <div
        style={{ padding: "11px 15px 9px", borderBottom: "1px solid #FBF3EB" }}
      >
        <div style={{ display: "flex", alignItems: "center" }}>
          {STEPS.map((s, i) => {
            const done = i <= stepIdx,
              active = i === stepIdx;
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
                    gap: 3,
                  }}
                >
                  <div
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: "50%",
                      background: done ? "#E8541A" : "#F5EDE4",
                      border: `2px solid ${done ? "#E8541A" : "#E8D5C0"}`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      boxShadow: active
                        ? "0 0 0 3px rgba(232,84,26,.12)"
                        : "none",
                      transition: "all .35s",
                    }}
                  >
                    {done && i < stepIdx ? (
                      <svg
                        width="10"
                        height="10"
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
                          width: 6,
                          height: 6,
                          borderRadius: "50%",
                          background: "#fff",
                        }}
                      />
                    ) : null}
                  </div>
                  <span
                    style={{
                      fontSize: 8,
                      color: done ? "#E8541A" : "#C4A882",
                      fontWeight: done ? 600 : 400,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {s.split(" ")[0]}
                  </span>
                </div>
                {i < STEPS.length - 1 && (
                  <div
                    style={{
                      flex: 1,
                      height: 2,
                      background: i < stepIdx ? "#E8541A" : "#F0E4D4",
                      borderRadius: 2,
                      margin: "0 3px",
                      marginBottom: 14,
                      transition: "background .4s",
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Items + status */}
      <div style={{ padding: "10px 15px 12px" }}>
        <div
          style={{ display: "flex", flexWrap: "wrap", gap: 5, marginBottom: 9 }}
        >
          {order.items?.map((item) => (
            <span
              key={item.id}
              style={{
                fontSize: 11,
                background: "#FFF8F0",
                border: "1px solid #F0E4D4",
                borderRadius: 6,
                padding: "2px 8px",
                color: "#6B4F3A",
                fontWeight: 500,
              }}
            >
              {item.name} x{item.qty}
            </span>
          ))}
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            flexWrap: "wrap",
          }}
        >
          <div
            style={{
              padding: "8px 12px",
              background: sc.bg,
              border: `1px solid ${sc.border}`,
              borderRadius: 9,
              flex: 1,
            }}
          >
            <p style={{ fontSize: 12, color: sc.text, fontWeight: 600 }}>
              {isDone
                ? "Served / Collected"
                : isReady
                  ? order.mode === "dining"
                    ? "Ready! Waiter coming"
                    : "Collect at counter"
                  : order.status === "Preparing"
                    ? "Kitchen is preparing..."
                    : "Waiting for kitchen"}
            </p>
          </div>
          <div style={{ textAlign: "right", flexShrink: 0 }}>
            <p style={{ fontSize: 15, fontWeight: 800, color: "#E8541A" }}>
              &#8377;{order.total}
            </p>
            <p style={{ fontSize: 10, color: "#A8876E" }}>{totalQty} items</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function GuestTracker() {
  const settings = useSettings();
  const { orderId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const guest = location.state;

  const orderHistory = guest?.orderHistory || [orderId];
  const allOrderIds = [...new Set([...orderHistory, orderId])];
  const latestId = orderId;

  const isParcel = guest?.orderType === "parcel";
  const table = guest?.table || "";
  const exitUrl = isParcel
    ? "/parcel"
    : table
      ? `/order?table=${table}`
      : "/order";

  const handleOrderMore = () =>
    isParcel
      ? // Pass name, phone, orderHistory so parcel page skips the details form
        navigate("/parcel", {
          state: {
            name: guest?.name,
            phone: guest?.phone,
            orderHistory: allOrderIds,
            skipDetails: true,
          },
        })
      : navigate("/order/menu", {
          state: { ...guest, orderHistory: allOrderIds },
        });
  const handleExit = () => navigate(exitUrl);

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#FFF8F0",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <style>{`.tracker-content{max-width:560px;margin:0 auto;width:100%;padding:16px 14px 100px}`}</style>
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
          boxShadow: "0 2px 8px rgba(100,60,20,.05)",
          padding: "12px 16px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 8,
          }}
        >
          <div>
            <p
              style={{
                fontSize: 10,
                letterSpacing: 3,
                color: "#E8541A",
                textTransform: "uppercase",
                fontWeight: 600,
              }}
            >
              {settings.hotel_name}
            </p>
            <h2
              style={{
                fontSize: "clamp(17px,4vw,22px)",
                fontWeight: 800,
                color: "#1A1209",
              }}
            >
              Your Orders
            </h2>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 7,
              flexWrap: "wrap",
            }}
          >
            {isParcel ? (
              <span className="bdg bg-gold" style={{ fontSize: 11 }}>
                Parcel
              </span>
            ) : (
              <span className="bdg bg-saffron" style={{ fontSize: 11 }}>
                Table {table}
              </span>
            )}
            <span className="bdg bg-gray" style={{ fontSize: 11 }}>
              {guest?.name}
            </span>
            <span className="bdg bg-blue" style={{ fontSize: 11 }}>
              {allOrderIds.length} order{allOrderIds.length > 1 ? "s" : ""}
            </span>
          </div>
        </div>
      </div>

      <div style={{ flex: 1, overflowY: "auto" }}>
        <div className="tracker-content">
          {allOrderIds.length > 1 && (
            <div
              style={{
                background: "#FFF0E8",
                border: "1.5px solid #FFCBA8",
                borderRadius: 11,
                padding: "10px 14px",
                marginBottom: 14,
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#E8541A"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M12 8v4l3 3" />
              </svg>
              <p style={{ fontSize: 12, color: "#E8541A", fontWeight: 600 }}>
                Tracking {allOrderIds.length} orders this session
              </p>
            </div>
          )}

          {[...allOrderIds].reverse().map((id) => (
            <OrderCard key={id} orderId={id} isLatest={id === latestId} />
          ))}

          <p
            style={{
              fontSize: 11,
              color: "#C4A882",
              textAlign: "center",
              marginTop: 10,
              animation: "pulse 2s infinite",
            }}
          >
            Updates every 3 seconds
          </p>
        </div>
      </div>

      {/* Bottom bar */}
      <div
        style={{
          position: "fixed",
          bottom: 0,
          left: 0,
          right: 0,
          padding: "10px 12px",
          background: "#fff",
          borderTop: "1px solid #F0E4D4",
          boxShadow: "0 -4px 14px rgba(100,60,20,.07)",
        }}
      >
        <div
          style={{
            maxWidth: 560,
            margin: "0 auto",
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 10,
          }}
        >
          <button
            className="btn-ghost"
            style={{ padding: 13 }}
            onClick={handleOrderMore}
          >
            + Order More
          </button>
          <button
            className="btn-primary"
            style={{ padding: 13 }}
            onClick={handleExit}
          >
            Done / Exit
          </button>
        </div>
      </div>
    </div>
  );
}
