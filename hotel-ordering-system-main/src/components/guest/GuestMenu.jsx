"use client";
import { useSettings } from "@/components/settings";
import { useState, useEffect, useCallback } from "react";
import { useLocation, useNavigate } from "@/lib/nav";
import { getMenu, placeOrder } from "@/lib/client";
import { Spinner, ErrMsg } from "@/components/ui";

export default function GuestMenu() {
  const settings = useSettings();
  const location = useLocation();
  const navigate = useNavigate();
  const guest = location.state;

  useEffect(() => {
    if (!guest?.name) navigate("/order", { replace: true });
  }, [guest, navigate]);

  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cat, setCat] = useState("All");
  const [cart, setCart] = useState([]);
  const [screen, setScreen] = useState("menu");
  const [placing, setPlacing] = useState(false);
  const [placeErr, setPlaceErr] = useState("");

  const loadMenu = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setMenuItems(await getMenu());
    } catch (e) {
      setError("Failed to load menu.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMenu();
  }, [loadMenu]);

  const cats = [
    "All",
    ...Array.from(new Set(menuItems.map((i) => i.category))),
  ];
  const filtered =
    cat === "All" ? menuItems : menuItems.filter((i) => i.category === cat);
  const qty = (id) => cart.find((i) => i.id === id)?.qty || 0;
  const add = (item) =>
    setCart((c) =>
      c.find((i) => i.id === item.id)
        ? c.map((i) => (i.id === item.id ? { ...i, qty: i.qty + 1 } : i))
        : [...c, { ...item, qty: 1 }],
    );
  const rem = (id) =>
    setCart((c) =>
      c
        .map((i) => (i.id === id ? { ...i, qty: i.qty - 1 } : i))
        .filter((i) => i.qty > 0),
    );
  const totalAmt = cart.reduce((s, i) => s + i.qty * i.price, 0);
  const count = cart.reduce((s, i) => s + i.qty, 0);
  const orderHistory = guest?.orderHistory || [];

  const handlePlaceOrder = async () => {
    setPlacing(true);
    setPlaceErr("");
    try {
      const sub = totalAmt,
        gst = Math.round((sub * settings.gst_percent) / 100),
        total = sub + gst;
      const order = await placeOrder({
        customer: guest.name,
        phone: guest.phone,
        mode: guest.orderType,
        table_no: guest.table || "",
        source: "guest",
        staff_name: "",
        sub,
        gst,
        total,
        items: cart.map((i) => ({
          id: i.id,
          name: i.name,
          price: i.price,
          qty: i.qty,
          img: i.img || "",
        })),
      });
      navigate(`/order/track/${order.id}`, {
        state: { ...guest, orderHistory: [...orderHistory, order.id] },
      });
    } catch (e) {
      setPlaceErr(e.message || "Failed to place order.");
    } finally {
      setPlacing(false);
    }
  };

  if (!guest?.name) return null;
  if (loading)
    return (
      <div style={{ minHeight: "100vh", background: "#FFF8F0" }}>
        <Spinner text="Loading menu..." />
      </div>
    );
  if (error)
    return (
      <div style={{ minHeight: "100vh", background: "#FFF8F0" }}>
        <ErrMsg msg={error} onRetry={loadMenu} />
      </div>
    );

  /* ── CONFIRM SCREEN ── */
  if (screen === "order") {
    const sub = totalAmt,
      gst = Math.round((sub * settings.gst_percent) / 100),
      total = sub + gst;
    return (
      <div style={{ minHeight: "100vh", background: "#FFF8F0" }}>
        <style>{`.confirm-wrap{max-width:620px;margin:0 auto;padding:24px 16px 80px}`}</style>
        <div
          style={{
            height: 4,
            background: "linear-gradient(90deg,#E8541A,#FF8C42,#E8541A)",
          }}
        />
        <div className="confirm-wrap">
          <button
            onClick={() => setScreen("menu")}
            style={{
              background: "none",
              border: "none",
              color: "#A8876E",
              cursor: "pointer",
              fontSize: 14,
              marginBottom: 20,
              fontFamily: "var(--font)",
              fontWeight: 500,
            }}
          >
            &larr; Back to Menu
          </button>
          <h2
            style={{
              fontSize: "clamp(22px,5vw,30px)",
              fontWeight: 800,
              color: "#1A1209",
              marginBottom: 8,
            }}
          >
            Review Order
          </h2>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: 8,
              marginBottom: 22,
            }}
          >
            {guest.orderType === "dining" ? (
              <span className="bdg bg-saffron">
                Dine In &middot; Table {guest.table}
              </span>
            ) : (
              <span className="bdg bg-gold">Parcel &middot; Pickup</span>
            )}
            <span style={{ color: "#A8876E", fontSize: 13 }}>
              &middot; {guest.name}
            </span>
            {orderHistory.length > 0 && (
              <span className="bdg bg-blue">
                Order #{orderHistory.length + 1}
              </span>
            )}
          </div>

          <div
            className="card"
            style={{ marginBottom: 18, overflow: "hidden" }}
          >
            {cart.map((item, idx) => (
              <div
                key={item.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "13px 16px",
                  borderBottom:
                    idx < cart.length - 1 ? "1px solid #FBF3EB" : "none",
                }}
              >
                <img
                  src={item.img}
                  alt={item.name}
                  style={{
                    width: 46,
                    height: 46,
                    borderRadius: 9,
                    objectFit: "cover",
                    flexShrink: 0,
                    background: "#FBF3EB",
                  }}
                  onError={(e) => (e.target.style.display = "none")}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p
                    style={{
                      fontWeight: 600,
                      fontSize: 14,
                      color: "#1A1209",
                      marginBottom: 2,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {item.name}
                  </p>
                  <p style={{ fontSize: 12, color: "#A8876E" }}>
                    &#8377;{item.price} each
                  </p>
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    background: "#FFF8F0",
                    borderRadius: 9,
                    border: "1.5px solid #E8D5C0",
                    overflow: "hidden",
                    flexShrink: 0,
                  }}
                >
                  <button
                    onClick={() => rem(item.id)}
                    style={{
                      width: 34,
                      height: 34,
                      border: "none",
                      background: "transparent",
                      color: "#E8541A",
                      fontSize: 18,
                      cursor: "pointer",
                      fontWeight: 700,
                    }}
                  >
                    -
                  </button>
                  <span
                    style={{
                      width: 28,
                      textAlign: "center",
                      fontWeight: 700,
                      color: "#1A1209",
                      fontSize: 14,
                    }}
                  >
                    {item.qty}
                  </span>
                  <button
                    onClick={() => add(item)}
                    style={{
                      width: 34,
                      height: 34,
                      border: "none",
                      background: "#E8541A",
                      color: "#fff",
                      fontSize: 18,
                      cursor: "pointer",
                      fontWeight: 700,
                    }}
                  >
                    +
                  </button>
                </div>
                <span
                  style={{
                    fontSize: 14,
                    fontWeight: 700,
                    color: "#E8541A",
                    minWidth: 48,
                    textAlign: "right",
                    flexShrink: 0,
                  }}
                >
                  &#8377;{item.price * item.qty}
                </span>
              </div>
            ))}
          </div>

          <div
            className="card"
            style={{ padding: "18px 16px", marginBottom: 22 }}
          >
            {[
              ["Subtotal", sub],
              [`GST (${settings.gst_percent}%)`, gst],
            ].map(([l, v]) => (
              <div
                key={l}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginBottom: 9,
                }}
              >
                <span style={{ color: "#A8876E", fontSize: 13 }}>{l}</span>
                <span style={{ fontSize: 13 }}>&#8377;{v}</span>
              </div>
            ))}
            <div
              style={{
                borderTop: "1.5px solid #F0E4D4",
                paddingTop: 13,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span style={{ fontSize: 16, fontWeight: 700, color: "#1A1209" }}>
                Total Payable
              </span>
              <span
                style={{
                  fontSize: "clamp(24px,5vw,30px)",
                  fontWeight: 800,
                  color: "#E8541A",
                  letterSpacing: "-0.5px",
                }}
              >
                &#8377;{total}
              </span>
            </div>
          </div>

          {placeErr && (
            <div
              style={{
                background: "#FFEBEE",
                border: "1px solid #FFCDD2",
                borderRadius: 9,
                padding: "9px 13px",
                marginBottom: 14,
              }}
            >
              <p style={{ color: "#C62828", fontSize: 13 }}>{placeErr}</p>
            </div>
          )}
          <button
            className="btn-primary"
            style={{ width: "100%", padding: 15, fontSize: 15 }}
            disabled={placing}
            onClick={handlePlaceOrder}
          >
            {placing ? "Placing Order..." : "Confirm & Place Order"}
          </button>
        </div>
      </div>
    );
  }

  /* ── MENU SCREEN ── */
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        background: "#FFF8F0",
      }}
    >
      <style>{`
        .menu-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(260px,1fr)); gap:13px; }
        @media(max-width:560px){ .menu-grid { grid-template-columns:1fr 1fr; gap:10px; } }
        @media(max-width:360px){ .menu-grid { grid-template-columns:1fr; } }
        .menu-img { height:150px; }
        @media(max-width:560px){ .menu-img { height:110px; } }
      `}</style>

      {/* Sticky header */}
      <div
        style={{
          background: "#fff",
          borderBottom: "1px solid #F0E4D4",
          boxShadow: "0 2px 10px rgba(100,60,20,.06)",
          position: "sticky",
          top: 0,
          zIndex: 20,
        }}
      >
        <div
          style={{
            height: 4,
            background: "linear-gradient(90deg,#E8541A,#FF8C42,#E8541A)",
          }}
        />
        <div style={{ padding: "11px 14px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 10,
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
                Our Menu
              </h2>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {guest.orderType === "dining" ? (
                <span className="bdg bg-saffron" style={{ fontSize: 11 }}>
                  Table {guest.table}
                </span>
              ) : (
                <span className="bdg bg-gold" style={{ fontSize: 11 }}>
                  Parcel
                </span>
              )}
              {orderHistory.length > 0 && (
                <span className="bdg bg-blue" style={{ fontSize: 11 }}>
                  {orderHistory.length} placed
                </span>
              )}
              <div
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: "50%",
                  background: "#FFF0E8",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 13,
                  fontWeight: 700,
                  color: "#E8541A",
                  border: "1.5px solid #FFCBA8",
                  flexShrink: 0,
                }}
              >
                {guest.name.charAt(0).toUpperCase()}
              </div>
            </div>
          </div>
          <div
            style={{
              display: "flex",
              gap: 7,
              overflowX: "auto",
              paddingBottom: 2,
            }}
          >
            {cats.map((c) => (
              <button
                key={c}
                className={`chip ${cat === c ? "chip-active" : "chip-idle"}`}
                onClick={() => setCat(c)}
                style={{
                  fontSize: 12,
                  padding: "6px 13px",
                  whiteSpace: "nowrap",
                }}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Grid */}
      <div style={{ flex: 1, overflowY: "auto", padding: "13px 12px 110px" }}>
        <div className="menu-grid">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="card"
              style={{
                overflow: "hidden",
                transition: "box-shadow .2s",
                border:
                  qty(item.id) > 0
                    ? "1.5px solid #FFCBA8"
                    : "1px solid #F0E4D4",
                boxShadow:
                  qty(item.id) > 0
                    ? "0 3px 16px rgba(232,84,26,.1)"
                    : "0 1px 6px rgba(100,60,20,.05)",
              }}
            >
              <div
                className="menu-img"
                style={{
                  position: "relative",
                  overflow: "hidden",
                  background: "#FBF3EB",
                }}
              >
                <img
                  src={item.img}
                  alt={item.name}
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    display: "block",
                  }}
                  onError={(e) => (e.currentTarget.style.display = "none")}
                />
                <span
                  className="bdg bg-gold"
                  style={{
                    position: "absolute",
                    top: 8,
                    right: 8,
                    fontSize: 12,
                    fontWeight: 700,
                    padding: "3px 9px",
                  }}
                >
                  &#8377;{item.price}
                </span>
              </div>
              <div style={{ padding: "11px 12px 12px" }}>
                <p
                  style={{
                    fontWeight: 700,
                    fontSize: 14,
                    color: "#1A1209",
                    marginBottom: 3,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {item.name}
                </p>
                <p
                  style={{
                    fontSize: 11,
                    color: "#A8876E",
                    marginBottom: 11,
                    lineHeight: 1.45,
                    display: "-webkit-box",
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: "vertical",
                    overflow: "hidden",
                  }}
                >
                  {item.description}
                </p>
                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  {qty(item.id) > 0 ? (
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        background: "#FFF8F0",
                        borderRadius: 9,
                        border: "1.5px solid #E8D5C0",
                        overflow: "hidden",
                      }}
                    >
                      <button
                        onClick={() => rem(item.id)}
                        style={{
                          width: 34,
                          height: 34,
                          border: "none",
                          background: "transparent",
                          color: "#E8541A",
                          fontSize: 18,
                          cursor: "pointer",
                          fontWeight: 700,
                        }}
                      >
                        -
                      </button>
                      <span
                        style={{
                          width: 26,
                          textAlign: "center",
                          fontWeight: 700,
                          color: "#1A1209",
                          fontSize: 14,
                        }}
                      >
                        {qty(item.id)}
                      </span>
                      <button
                        onClick={() => add(item)}
                        style={{
                          width: 34,
                          height: 34,
                          border: "none",
                          background: "#E8541A",
                          color: "#fff",
                          fontSize: 18,
                          cursor: "pointer",
                          fontWeight: 700,
                        }}
                      >
                        +
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => add(item)}
                      style={{
                        padding: "7px 16px",
                        borderRadius: 9,
                        border: "1.5px solid #E8541A",
                        background: "transparent",
                        color: "#E8541A",
                        fontSize: 13,
                        cursor: "pointer",
                        fontFamily: "var(--font)",
                        fontWeight: 700,
                        transition: "all .18s",
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = "#E8541A";
                        e.currentTarget.style.color = "#fff";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = "transparent";
                        e.currentTarget.style.color = "#E8541A";
                      }}
                    >
                      + Add
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Cart bar */}
      {count > 0 && (
        <div
          className="fi"
          style={{
            position: "fixed",
            bottom: 0,
            left: 0,
            right: 0,
            padding: "10px 12px",
            background: "#fff",
            borderTop: "1px solid #F0E4D4",
            boxShadow: "0 -4px 16px rgba(100,60,20,.08)",
            animation: "slideUp .25s ease",
          }}
        >
          <button
            className="btn-primary"
            style={{
              width: "100%",
              padding: 14,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              fontSize: 14,
            }}
            onClick={() => setScreen("order")}
          >
            <span
              style={{
                background: "rgba(255,255,255,.25)",
                borderRadius: 7,
                padding: "2px 10px",
                fontSize: 13,
                fontWeight: 700,
              }}
            >
              {count} items
            </span>
            <span>Proceed to Order</span>
            <span style={{ fontWeight: 800 }}>&#8377;{totalAmt}</span>
          </button>
        </div>
      )}
    </div>
  );
}
