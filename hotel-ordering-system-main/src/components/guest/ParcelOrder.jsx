"use client";
import { useSettings } from "@/components/settings";
import { useState, useEffect, useCallback } from "react";
import { useNavigate, useLocation } from "@/lib/nav";
import { getMenu, placeOrder } from "@/lib/client";
import { Spinner, ErrMsg } from "@/components/ui";

export default function ParcelOrder() {
  const settings = useSettings();
  const navigate = useNavigate();
  const location = useLocation();
  const incoming = location.state; // set when coming from tracker "Order More"

  // If returning from tracker, skip details and go straight to menu
  const [step, setStep] = useState(incoming?.skipDetails ? "menu" : "details");
  const [name, setName] = useState(incoming?.name || "");
  const [phone, setPhone] = useState(incoming?.phone || "");
  const [err, setErr] = useState("");

  // Carry existing order history so tracker shows all orders
  const prevOrderHistory = incoming?.orderHistory || [];

  const [menuItems, setMenuItems] = useState([]);
  const [menuLoading, setMenuLoading] = useState(false);
  const [menuErr, setMenuErr] = useState("");
  const [cat, setCat] = useState("All");
  const [cart, setCart] = useState([]);
  const [placing, setPlacing] = useState(false);
  const [placeErr, setPlaceErr] = useState("");

  const loadMenu = useCallback(async () => {
    setMenuLoading(true);
    setMenuErr("");
    try {
      setMenuItems(await getMenu());
    } catch (e) {
      setMenuErr("Could not load menu.");
    } finally {
      setMenuLoading(false);
    }
  }, []);

  // Load menu immediately if skipping details
  useEffect(() => {
    if (incoming?.skipDetails) loadMenu();
  }, []);

  const handleDetailsNext = () => {
    if (!name.trim()) return setErr("Please enter your name");
    if (!/^\d{10}$/.test(phone)) return setErr("Enter a valid 10-digit number");
    setErr("");
    loadMenu();
    setStep("menu");
  };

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

  const handlePlaceOrder = async () => {
    setPlacing(true);
    setPlaceErr("");
    try {
      const sub = totalAmt,
        gst = Math.round((sub * settings.gst_percent) / 100),
        total = sub + gst;
      const order = await placeOrder({
        customer: name.trim(),
        phone,
        mode: "parcel",
        table_no: "",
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
      // Pass full order history (previous + new) so tracker shows everything
      navigate(`/order/track/${order.id}`, {
        state: {
          name: name.trim(),
          phone,
          orderType: "parcel",
          table: "",
          orderHistory: [...prevOrderHistory, order.id],
        },
      });
    } catch (e) {
      setPlaceErr(e.message || "Failed to place order.");
    } finally {
      setPlacing(false);
    }
  };

  const AMBER = "#D4841A";
  const AMBER_LIGHT = "#FFF8E1";
  const AMBER_BORDER = "#FFE082";

  /* ── DETAILS ── */
  if (step === "details")
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "#FFF8F0",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div
          style={{
            height: 4,
            background: `linear-gradient(90deg,${AMBER},#FFB74D,${AMBER})`,
          }}
        />
        <div
          style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "24px 16px 40px",
          }}
        >
          <div className="fu" style={{ width: "100%", maxWidth: 440 }}>
            <div style={{ textAlign: "center", marginBottom: 28 }}>
              <div
                style={{
                  width: 70,
                  height: 70,
                  background: `linear-gradient(135deg,${AMBER},#FFB74D)`,
                  borderRadius: 20,
                  margin: "0 auto 18px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: `0 8px 24px rgba(212,132,26,.25)`,
                }}
              >
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M21 8l-9-5-9 5v8l9 5 9-5V8z"
                    fill="rgba(255,255,255,.25)"
                    stroke="#fff"
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M12 3v18M3 8l9 5 9-5"
                    stroke="#fff"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
              <p
                style={{
                  fontSize: 11,
                  letterSpacing: 4,
                  color: AMBER,
                  textTransform: "uppercase",
                  fontWeight: 600,
                  marginBottom: 7,
                }}
              >
                {settings.hotel_name}
              </p>
              <h2
                style={{
                  fontSize: "clamp(26px,6vw,34px)",
                  fontWeight: 800,
                  color: "#1A1209",
                  marginBottom: 5,
                }}
              >
                Parcel Order
              </h2>
              <p style={{ color: "#A8876E", fontSize: 13 }}>
                Order now &amp; collect at the counter
              </p>
            </div>
            <div className="card" style={{ padding: "24px 20px" }}>
              <div
                style={{
                  background: AMBER_LIGHT,
                  border: `1.5px solid ${AMBER_BORDER}`,
                  borderRadius: 11,
                  padding: "10px 14px",
                  marginBottom: 20,
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 9,
                }}
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke={AMBER}
                  strokeWidth="2"
                  strokeLinecap="round"
                  style={{ flexShrink: 0, marginTop: 2 }}
                >
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 8v4l2 2" />
                </svg>
                <p
                  style={{
                    fontSize: 12,
                    color: "#8D6E00",
                    fontWeight: 500,
                    lineHeight: 1.5,
                  }}
                >
                  Order will be packed &amp; ready at the counter. Show your{" "}
                  <strong>Booking ID</strong> to collect.
                </p>
              </div>
              <div style={{ marginBottom: 16 }}>
                <label className="lbl">Your Name</label>
                <input
                  className="input"
                  placeholder="e.g. Arjun Sharma"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setErr("");
                  }}
                  onKeyDown={(e) => e.key === "Enter" && handleDetailsNext()}
                />
              </div>
              <div style={{ marginBottom: 20 }}>
                <label className="lbl">Phone Number</label>
                <input
                  className="input"
                  placeholder="10-digit mobile number"
                  value={phone}
                  maxLength={10}
                  onChange={(e) => {
                    setPhone(e.target.value.replace(/\D/g, ""));
                    setErr("");
                  }}
                  onKeyDown={(e) => e.key === "Enter" && handleDetailsNext()}
                />
              </div>
              {err && (
                <div
                  style={{
                    background: "#FFEBEE",
                    border: "1px solid #FFCDD2",
                    borderRadius: 9,
                    padding: "9px 13px",
                    marginBottom: 14,
                  }}
                >
                  <p
                    style={{ color: "#C62828", fontSize: 13, fontWeight: 500 }}
                  >
                    {err}
                  </p>
                </div>
              )}
              <button
                onClick={handleDetailsNext}
                style={{
                  width: "100%",
                  padding: 14,
                  background: `linear-gradient(135deg,${AMBER},#FFB74D)`,
                  border: "none",
                  borderRadius: 12,
                  color: "#fff",
                  fontSize: 15,
                  fontWeight: 700,
                  cursor: "pointer",
                  fontFamily: "var(--font)",
                }}
              >
                View Menu &rarr;
              </button>
            </div>
          </div>
        </div>
      </div>
    );

  /* ── CONFIRM ── */
  if (step === "confirm") {
    const sub = totalAmt,
      gst = Math.round((sub * settings.gst_percent) / 100),
      total = sub + gst;
    return (
      <div style={{ minHeight: "100vh", background: "#FFF8F0" }}>
        <div
          style={{
            height: 4,
            background: `linear-gradient(90deg,${AMBER},#FFB74D,${AMBER})`,
          }}
        />
        <div
          style={{ maxWidth: 620, margin: "0 auto", padding: "22px 16px 80px" }}
        >
          <button
            onClick={() => setStep("menu")}
            style={{
              background: "none",
              border: "none",
              color: "#A8876E",
              cursor: "pointer",
              fontSize: 13,
              marginBottom: 18,
              fontFamily: "var(--font)",
              fontWeight: 500,
            }}
          >
            &larr; Back to Menu
          </button>
          <h2
            style={{
              fontSize: "clamp(22px,5vw,28px)",
              fontWeight: 800,
              color: "#1A1209",
              marginBottom: 8,
            }}
          >
            Confirm Parcel Order
          </h2>

          {/* Show if this is an "order more" scenario */}
          {prevOrderHistory.length > 0 && (
            <div
              style={{
                background: "#E8F5EF",
                border: "1.5px solid #A8DFC9",
                borderRadius: 11,
                padding: "10px 14px",
                marginBottom: 16,
                display: "flex",
                alignItems: "center",
                gap: 9,
              }}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#1A8F6B"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M9 12l2 2 4-4" />
              </svg>
              <p style={{ fontSize: 12, color: "#1A8F6B", fontWeight: 600 }}>
                Adding order #{prevOrderHistory.length + 1} for{" "}
                <strong>{name}</strong> — will be tracked with your previous
                order{prevOrderHistory.length > 1 ? "s" : ""}
              </p>
            </div>
          )}

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: 8,
              marginBottom: 20,
            }}
          >
            <span
              style={{
                background: AMBER_LIGHT,
                border: `1.5px solid ${AMBER_BORDER}`,
                borderRadius: 20,
                padding: "4px 14px",
                fontSize: 12,
                fontWeight: 700,
                color: AMBER,
              }}
            >
              Parcel &middot; Pickup at counter
            </span>
            <span style={{ color: "#A8876E", fontSize: 13 }}>
              &middot; {name}
            </span>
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
                  padding: "12px 15px",
                  borderBottom:
                    idx < cart.length - 1 ? "1px solid #FBF3EB" : "none",
                }}
              >
                <img
                  src={item.img}
                  alt={item.name}
                  style={{
                    width: 44,
                    height: 44,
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
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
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
                    borderRadius: 8,
                    border: "1.5px solid #E8D5C0",
                    overflow: "hidden",
                    flexShrink: 0,
                  }}
                >
                  <button
                    onClick={() => rem(item.id)}
                    style={{
                      width: 32,
                      height: 32,
                      border: "none",
                      background: "transparent",
                      color: AMBER,
                      fontSize: 17,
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
                      fontSize: 13,
                    }}
                  >
                    {item.qty}
                  </span>
                  <button
                    onClick={() => add(item)}
                    style={{
                      width: 32,
                      height: 32,
                      border: "none",
                      background: AMBER,
                      color: "#fff",
                      fontSize: 17,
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
                    color: AMBER,
                    minWidth: 46,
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
            style={{ padding: "16px 15px", marginBottom: 22 }}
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
                  marginBottom: 8,
                }}
              >
                <span style={{ color: "#A8876E", fontSize: 13 }}>{l}</span>
                <span style={{ fontSize: 13 }}>&#8377;{v}</span>
              </div>
            ))}
            <div
              style={{
                borderTop: "1.5px solid #F0E4D4",
                paddingTop: 12,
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
                  color: AMBER,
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
            disabled={placing}
            onClick={handlePlaceOrder}
            style={{
              width: "100%",
              padding: 15,
              background: `linear-gradient(135deg,${AMBER},#FFB74D)`,
              border: "none",
              borderRadius: 12,
              color: "#fff",
              fontSize: 15,
              fontWeight: 700,
              cursor: placing ? "not-allowed" : "pointer",
              fontFamily: "var(--font)",
              opacity: placing ? 0.6 : 1,
            }}
          >
            {placing ? "Placing Order..." : "Place Parcel Order"}
          </button>
        </div>
      </div>
    );
  }

  /* ── MENU ── */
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
        .p-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:13px}
        @media(max-width:560px){.p-grid{grid-template-columns:1fr 1fr;gap:10px}}
        @media(max-width:360px){.p-grid{grid-template-columns:1fr}}
        .p-img{height:145px}
        @media(max-width:560px){.p-img{height:108px}}
      `}</style>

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
            background: `linear-gradient(90deg,${AMBER},#FFB74D,${AMBER})`,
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
                  color: AMBER,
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
                {prevOrderHistory.length > 0 ? "Add More Items" : "Parcel Menu"}
              </h2>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span
                style={{
                  background: AMBER_LIGHT,
                  border: `1.5px solid ${AMBER_BORDER}`,
                  borderRadius: 20,
                  padding: "3px 10px",
                  fontSize: 11,
                  fontWeight: 700,
                  color: AMBER,
                }}
              >
                {prevOrderHistory.length > 0
                  ? `Order #${prevOrderHistory.length + 1}`
                  : "Parcel"}
              </span>
              <div
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: "50%",
                  background: AMBER_LIGHT,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 13,
                  fontWeight: 700,
                  color: AMBER,
                  border: `1.5px solid ${AMBER_BORDER}`,
                  flexShrink: 0,
                }}
              >
                {name.charAt(0).toUpperCase()}
              </div>
            </div>
          </div>

          {/* "Order More" banner */}
          {prevOrderHistory.length > 0 && (
            <div
              style={{
                background: "#E8F5EF",
                border: "1px solid #A8DFC9",
                borderRadius: 9,
                padding: "7px 12px",
                marginBottom: 10,
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#1A8F6B"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M9 12l2 2 4-4" />
              </svg>
              <p style={{ fontSize: 11, color: "#1A8F6B", fontWeight: 600 }}>
                Adding to {name}'s existing session &mdash;{" "}
                {prevOrderHistory.length} previous order
                {prevOrderHistory.length > 1 ? "s" : ""}
              </p>
            </div>
          )}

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
                onClick={() => setCat(c)}
                style={{
                  whiteSpace: "nowrap",
                  padding: "6px 13px",
                  borderRadius: 20,
                  border: "1.5px solid",
                  fontSize: 12,
                  fontFamily: "var(--font)",
                  cursor: "pointer",
                  transition: "all .2s",
                  fontWeight: cat === c ? 600 : 500,
                  borderColor: cat === c ? AMBER : "#E8D5C0",
                  background: cat === c ? AMBER : "#fff",
                  color: cat === c ? "#fff" : "#6B4F3A",
                }}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: "13px 12px 110px" }}>
        {menuLoading ? (
          <Spinner />
        ) : menuErr ? (
          <ErrMsg msg={menuErr} onRetry={loadMenu} />
        ) : (
          <div className="p-grid">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="card"
                style={{
                  overflow: "hidden",
                  transition: "box-shadow .2s",
                  border:
                    qty(item.id) > 0
                      ? `1.5px solid ${AMBER_BORDER}`
                      : "1px solid #F0E4D4",
                }}
              >
                <div
                  className="p-img"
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
                    style={{
                      position: "absolute",
                      top: 8,
                      right: 8,
                      background: AMBER_LIGHT,
                      border: `1.5px solid ${AMBER_BORDER}`,
                      borderRadius: 20,
                      padding: "3px 9px",
                      fontSize: 12,
                      fontWeight: 700,
                      color: AMBER,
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
                      lineHeight: 1.4,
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
                            width: 33,
                            height: 33,
                            border: "none",
                            background: "transparent",
                            color: AMBER,
                            fontSize: 17,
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
                            width: 33,
                            height: 33,
                            border: "none",
                            background: AMBER,
                            color: "#fff",
                            fontSize: 17,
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
                          padding: "7px 15px",
                          borderRadius: 9,
                          border: `1.5px solid ${AMBER}`,
                          background: "transparent",
                          color: AMBER,
                          fontSize: 13,
                          cursor: "pointer",
                          fontFamily: "var(--font)",
                          fontWeight: 700,
                          transition: "all .18s",
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = AMBER;
                          e.currentTarget.style.color = "#fff";
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = "transparent";
                          e.currentTarget.style.color = AMBER;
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
        )}
      </div>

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
            onClick={() => setStep("confirm")}
            style={{
              width: "100%",
              padding: 14,
              background: `linear-gradient(135deg,${AMBER},#FFB74D)`,
              border: "none",
              borderRadius: 12,
              color: "#fff",
              fontSize: 14,
              fontWeight: 700,
              cursor: "pointer",
              fontFamily: "var(--font)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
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
            <span>Review Order</span>
            <span style={{ fontWeight: 800 }}>&#8377;{totalAmt}</span>
          </button>
        </div>
      )}
    </div>
  );
}
