import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  getAllOrders,
  updateOrderStatus,
  getMenu,
  placeOrder,
} from "../../api";
import { PinAuth, Spinner } from "../../components/Shared";

const TABLES = Array.from(
  { length: 20 },
  (_, i) => `T${String(i + 1).padStart(2, "0")}`,
);

export default function ServiceDashboard() {
  const navigate = useNavigate();
  const [auth, setAuth] = useState(false);
  const [staffName, setStaffName] = useState("");
  const [nameInput, setNameInput] = useState("");
  const [nameErr, setNameErr] = useState("");

  if (!auth)
    return (
      <PinAuth
        role="service"
        accentColor="#6B3FA0"
        icon={
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
            <path
              d="M5 16c0-4 3.13-7 7-7s7 3 7 7"
              fill="#6B3FA0"
              fillOpacity=".15"
              stroke="#6B3FA0"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path
              d="M3 18h18"
              stroke="#6B3FA0"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path
              d="M10 20h4"
              stroke="#6B3FA0"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <circle
              cx="12"
              cy="7"
              r="2"
              fill="#6B3FA0"
              fillOpacity=".3"
              stroke="#6B3FA0"
              strokeWidth="1.5"
            />
          </svg>
        }
        title="Service"
        onSuccess={() => setAuth(true)}
        onBack={() => navigate("/staff")}
      />
    );

  if (!staffName)
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "#FFF8F0",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 24,
        }}
      >
        <div
          style={{
            height: 4,
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            background: "linear-gradient(90deg,#6B3FA0,#A855F7)",
          }}
        />
        <div
          className="fu"
          style={{ width: "100%", maxWidth: 400, textAlign: "center" }}
        >
          <div
            style={{
              width: 68,
              height: 68,
              background: "#F3E8FB",
              border: "2px solid #D4A8F0",
              borderRadius: 18,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto 20px",
            }}
          >
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
              <path
                d="M5 16c0-4 3.13-7 7-7s7 3 7 7"
                fill="#6B3FA0"
                fillOpacity=".15"
                stroke="#6B3FA0"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <path
                d="M3 18h18"
                stroke="#6B3FA0"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <path
                d="M10 20h4"
                stroke="#6B3FA0"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <circle
                cx="12"
                cy="7"
                r="2"
                fill="#6B3FA0"
                fillOpacity=".3"
                stroke="#6B3FA0"
                strokeWidth="1.5"
              />
            </svg>
          </div>
          <h2
            style={{
              fontSize: 30,
              fontWeight: 700,
              color: "#1A1209",
              marginBottom: 6,
            }}
          >
            Your Name
          </h2>
          <p style={{ color: "#A8876E", fontSize: 14, marginBottom: 26 }}>
            So we can tag orders you place for guests
          </p>
          <div className="card" style={{ padding: 26 }}>
            <input
              className="input"
              placeholder="e.g. Priya"
              value={nameInput}
              onChange={(e) => {
                setNameInput(e.target.value);
                setNameErr("");
              }}
              onKeyDown={(e) =>
                e.key === "Enter" &&
                (nameInput.trim()
                  ? setStaffName(nameInput.trim())
                  : setNameErr("Enter your name"))
              }
              style={{ marginBottom: 12 }}
            />
            {nameErr && (
              <div
                style={{
                  background: "#FFEBEE",
                  border: "1px solid #FFCDD2",
                  borderRadius: 9,
                  padding: "9px 13px",
                  marginBottom: 12,
                }}
              >
                <p style={{ color: "#C62828", fontSize: 13 }}>{nameErr}</p>
              </div>
            )}
            <button
              className="btn-purple"
              style={{ width: "100%", padding: 14 }}
              onClick={() =>
                nameInput.trim()
                  ? setStaffName(nameInput.trim())
                  : setNameErr("Enter your name")
              }
            >
              Continue →
            </button>
          </div>
        </div>
      </div>
    );

  return (
    <ServicePanel staffName={staffName} onLogout={() => navigate("/staff")} />
  );
}

function ServicePanel({ staffName, onLogout }) {
  const [view, setView] = useState("dashboard");
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const pollRef = useRef(null);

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
    return () => clearInterval(pollRef.current);
  }, [fetchOrders]);

  const handleCollect = async (id) => {
    try {
      const u = await updateOrderStatus(id, "Collected");
      setOrders((o) => o.map((ord) => (ord.id === id ? u : ord)));
    } catch (e) {
      alert(e.message);
    }
  };

  if (view === "place-order")
    return (
      <StaffOrderFlow
        staffName={staffName}
        onDone={(order) => {
          setOrders((o) => [...o, order]);
          setView("dashboard");
        }}
        onBack={() => setView("dashboard")}
      />
    );

  const readyOrders = orders.filter((o) => o.status === "Ready");
  const active = orders.filter((o) => o.status !== "Collected").length;
  const served = orders.filter((o) => o.status === "Collected").length;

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
          background: "linear-gradient(90deg,#6B3FA0,#A855F7)",
        }}
      />
      <div
        style={{
          background: "#fff",
          borderBottom: "1px solid #F0E4D4",
          boxShadow: "0 2px 12px rgba(100,60,20,.06)",
          padding: "15px 22px",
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
            marginBottom: 14,
          }}
        >
          <div>
            <p
              style={{
                fontSize: 11,
                letterSpacing: 3,
                color: "#6B3FA0",
                textTransform: "uppercase",
                fontWeight: 600,
              }}
            >
              Service Station
            </p>
            <h2 style={{ fontSize: 24, fontWeight: 700, color: "#1A1209" }}>
              Service Dashboard
            </h2>
          </div>
          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <span style={{ fontSize: 14, color: "#A8876E", fontWeight: 500 }}>
              {staffName}
            </span>
            <button
              onClick={onLogout}
              className="btn-danger"
              style={{ padding: "8px 15px", fontSize: 13 }}
            >
              Logout
            </button>
          </div>
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill,minmax(140px,1fr))",
            gap: 10,
            marginBottom: 14,
          }}
        >
          {[
            {
              l: "Ready to Serve",
              v: readyOrders.length,
              c: "#E65100",
              bg: "#FFF3E0",
              border: "#FFCC80",
            },
            {
              l: "Active Orders",
              v: active,
              c: "#6B4F3A",
              bg: "#FFF8F0",
              border: "#F0E4D4",
            },
            {
              l: "Served Today",
              v: served,
              c: "#1A8F6B",
              bg: "#E8F5EF",
              border: "#A8DFC9",
            },
          ].map(({ l, v, c, bg, border }) => (
            <div
              key={l}
              style={{
                background: bg,
                border: `1.5px solid ${border}`,
                borderRadius: 12,
                padding: "12px 14px",
                textAlign: "center",
              }}
            >
              <p
                style={{
                  fontSize: 26,
                  fontWeight: 700,
                  color: c,
                  lineHeight: 1,
                }}
              >
                {v}
              </p>
              <p
                style={{
                  fontSize: 12,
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
        <button
          className="btn-purple"
          style={{ width: "100%", padding: 12, fontSize: 14 }}
          onClick={() => setView("place-order")}
        >
          + Place Order for Guest
        </button>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: "18px 18px" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 16,
          }}
        >
          <h3 style={{ fontSize: 20, fontWeight: 600, color: "#1A1209" }}>
            Ready to Collect
          </h3>
          <span className="bdg bg-orange">{readyOrders.length} awaiting</span>
        </div>

        {loading ? (
          <Spinner />
        ) : readyOrders.length === 0 ? (
          <div style={{ textAlign: "center", paddingTop: 60 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                marginBottom: 14,
              }}
            >
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none">
                <path
                  d="M5 16c0-4 3.13-7 7-7s7 3 7 7"
                  fill="#C4A882"
                  fillOpacity=".2"
                  stroke="#C4A882"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
                <path
                  d="M3 18h18"
                  stroke="#C4A882"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
                <path
                  d="M10 20h4"
                  stroke="#C4A882"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
                <circle
                  cx="12"
                  cy="7"
                  r="2"
                  fill="#C4A882"
                  fillOpacity=".3"
                  stroke="#C4A882"
                  strokeWidth="1.5"
                />
              </svg>
            </div>
            <p style={{ fontSize: 20, color: "#C4A882" }}>No ready orders</p>
            <p style={{ color: "#C4A882", fontSize: 14, marginTop: 5 }}>
              Kitchen-ready orders appear here
            </p>
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill,minmax(280px,1fr))",
              gap: 14,
              marginBottom: 28,
            }}
          >
            {readyOrders.map((order, idx) => (
              <div
                key={order.id}
                style={{
                  background: "#fff",
                  border: "1.5px solid #FFCC80",
                  borderRadius: 16,
                  overflow: "hidden",
                  boxShadow: "0 3px 14px rgba(230,81,0,.08)",
                  animation: "fu .3s ease both",
                  animationDelay: `${idx * 0.04}s`,
                }}
              >
                <div
                  style={{
                    height: 3.5,
                    background: "linear-gradient(90deg,#E65100,#FF8F00)",
                  }}
                />
                <div
                  style={{
                    padding: "14px 16px",
                    borderBottom: "1px solid #FBF3EB",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        marginBottom: 3,
                      }}
                    >
                      <p
                        style={{
                          fontSize: 20,
                          fontWeight: 700,
                          color: "#E8541A",
                        }}
                      >
                        {order.id}
                      </p>
                      {order.source === "staff" && (
                        <span
                          className="bdg bg-purple"
                          style={{ fontSize: 11 }}
                        >
                          Staff
                        </span>
                      )}
                    </div>
                    <p
                      style={{
                        fontSize: 13,
                        color: "#A8876E",
                        fontWeight: 500,
                      }}
                    >
                      {order.customer}
                    </p>
                  </div>
                  <span className="bdg bg-orange">Ready</span>
                </div>
                <div
                  style={{
                    padding: "9px 16px",
                    borderBottom: "1px solid #FBF3EB",
                    display: "flex",
                    gap: 14,
                  }}
                >
                  <div>
                    <p
                      style={{
                        fontSize: 11,
                        color: "#A8876E",
                        marginBottom: 3,
                        fontWeight: 500,
                        textTransform: "uppercase",
                        letterSpacing: 0.4,
                      }}
                    >
                      TYPE
                    </p>
                    <p
                      style={{
                        fontSize: 14,
                        fontWeight: 600,
                        color: "#1A1209",
                      }}
                    >
                      {order.mode === "dining"
                        ? `Table ${order.table_no}`
                        : "Parcel"}
                    </p>
                  </div>
                  <div style={{ width: 1, background: "#F0E4D4" }} />
                  <div>
                    <p
                      style={{
                        fontSize: 11,
                        color: "#A8876E",
                        marginBottom: 3,
                        fontWeight: 500,
                        textTransform: "uppercase",
                        letterSpacing: 0.4,
                      }}
                    >
                      GUEST
                    </p>
                    <p
                      style={{
                        fontSize: 14,
                        fontWeight: 600,
                        color: "#1A1209",
                      }}
                    >
                      {order.customer}
                    </p>
                  </div>
                  <div style={{ width: 1, background: "#F0E4D4" }} />
                  <div>
                    <p
                      style={{
                        fontSize: 11,
                        color: "#A8876E",
                        marginBottom: 3,
                        fontWeight: 500,
                        textTransform: "uppercase",
                        letterSpacing: 0.4,
                      }}
                    >
                      TOTAL
                    </p>
                    <p
                      style={{
                        fontSize: 14,
                        fontWeight: 700,
                        color: "#E8541A",
                      }}
                    >
                      ₹{order.total}
                    </p>
                  </div>
                </div>
                <div style={{ padding: "10px 16px 12px" }}>
                  {order.items?.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 10,
                        marginBottom: 8,
                      }}
                    >
                      <img
                        src={item.img}
                        alt={item.name}
                        style={{
                          width: 34,
                          height: 34,
                          borderRadius: 8,
                          objectFit: "cover",
                          background: "#FBF3EB",
                        }}
                        onError={(e) => (e.target.style.display = "none")}
                      />
                      <span
                        style={{
                          flex: 1,
                          fontSize: 14,
                          color: "#1A1209",
                          fontWeight: 500,
                        }}
                      >
                        {item.name}
                      </span>
                      <span
                        style={{
                          fontSize: 13,
                          color: "#A8876E",
                          background: "#FFF3E0",
                          border: "1px solid #FFCC80",
                          borderRadius: 7,
                          padding: "2px 9px",
                          fontWeight: 600,
                        }}
                      >
                        ×{item.qty}
                      </span>
                    </div>
                  ))}
                </div>
                <div style={{ padding: "0 14px 14px" }}>
                  <button
                    className="btn-green"
                    style={{ width: "100%", padding: "10px", fontSize: 14 }}
                    onClick={() => handleCollect(order.id)}
                  >
                    ✓ Mark as Collected / Served
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {orders.filter((o) => !["Ready", "Collected"].includes(o.status))
          .length > 0 && (
          <div>
            <h3
              style={{
                fontSize: 18,
                fontWeight: 600,
                marginBottom: 12,
                color: "#A8876E",
              }}
            >
              In Progress
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {orders
                .filter((o) => !["Ready", "Collected"].includes(o.status))
                .map((order) => (
                  <div
                    key={order.id}
                    className="card"
                    style={{
                      padding: "12px 16px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <div
                      style={{ display: "flex", alignItems: "center", gap: 12 }}
                    >
                      <p
                        style={{
                          fontSize: 17,
                          fontWeight: 700,
                          color: "#E8541A",
                        }}
                      >
                        {order.id}
                      </p>
                      <p
                        style={{
                          fontSize: 14,
                          color: "#A8876E",
                          fontWeight: 500,
                        }}
                      >
                        {order.customer} ·{" "}
                        {order.mode === "dining" ? order.table_no : "Parcel"}
                      </p>
                    </div>
                    <span
                      className={`bdg ${order.status === "Preparing" ? "bg-blue" : "bg-orange"}`}
                    >
                      {order.status}
                    </span>
                  </div>
                ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function StaffOrderFlow({ staffName, onDone, onBack }) {
  const [menu, setMenu] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cat, setCat] = useState("All");
  const [cart, setCart] = useState([]);
  const [screen, setScreen] = useState("menu");
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [table, setTable] = useState("");
  const [orderMode, setOrderMode] = useState("dining");
  const [err, setErr] = useState("");
  const [placing, setPlacing] = useState(false);

  useEffect(() => {
    getMenu()
      .then(setMenu)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const cats = ["All", ...Array.from(new Set(menu.map((i) => i.category)))];
  const filtered =
    cat === "All" ? menu : menu.filter((i) => i.category === cat);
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

  const handlePlace = async () => {
    if (!guestName.trim()) return setErr("Enter guest name");
    if (!/^\d{10}$/.test(guestPhone))
      return setErr("Enter valid 10-digit phone");
    if (orderMode === "dining" && !table) return setErr("Select a table");
    setPlacing(true);
    setErr("");
    try {
      const sub = totalAmt,
        gst = Math.round(sub * 0.05),
        total = sub + gst;
      const order = await placeOrder({
        customer: guestName.trim(),
        phone: guestPhone,
        mode: orderMode,
        table_no: table,
        source: "staff",
        staff_name: staffName,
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
      onDone(order);
    } catch (e) {
      setErr(e.message);
    } finally {
      setPlacing(false);
    }
  };

  if (screen === "order")
    return (
      <div style={{ minHeight: "100vh", background: "#FFF8F0" }}>
        <div
          style={{
            height: 4,
            background: "linear-gradient(90deg,#6B3FA0,#A855F7)",
          }}
        />
        <div
          style={{ maxWidth: 620, margin: "0 auto", padding: "24px 20px 80px" }}
        >
          <button
            onClick={() => setScreen("menu")}
            style={{
              background: "none",
              border: "none",
              color: "#A8876E",
              cursor: "pointer",
              fontSize: 14,
              marginBottom: 24,
              fontFamily: "'DM Sans',sans-serif",
              fontWeight: 500,
            }}
          >
            ← Back to Menu
          </button>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              marginBottom: 22,
            }}
          >
            <h2 style={{ fontSize: 28, fontWeight: 700, color: "#1A1209" }}>
              Place Order
            </h2>
            <span className="bdg bg-purple">Staff: {staffName}</span>
          </div>

          <div
            className="card"
            style={{
              padding: 20,
              marginBottom: 20,
              border: "1.5px solid #D4A8F0",
            }}
          >
            <label className="lbl" style={{ marginBottom: 12 }}>
              Guest Details
            </label>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 14,
              }}
            >
              <div>
                <label className="lbl">Guest Name</label>
                <input
                  className="input"
                  placeholder="Guest name"
                  value={guestName}
                  onChange={(e) => {
                    setGuestName(e.target.value);
                    setErr("");
                  }}
                />
              </div>
              <div>
                <label className="lbl">Phone</label>
                <input
                  className="input"
                  placeholder="10-digit"
                  value={guestPhone}
                  maxLength={10}
                  onChange={(e) => {
                    setGuestPhone(e.target.value.replace(/\D/g, ""));
                    setErr("");
                  }}
                />
              </div>
            </div>
          </div>

          <label className="lbl">Items</label>
          <div
            className="card"
            style={{ marginBottom: 20, overflow: "hidden" }}
          >
            {cart.map((item, idx) => (
              <div
                key={item.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "12px 16px",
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
                    borderRadius: 8,
                    objectFit: "cover",
                  }}
                  onError={(e) => (e.target.style.display = "none")}
                />
                <div style={{ flex: 1 }}>
                  <p style={{ fontWeight: 600, fontSize: 15 }}>{item.name}</p>
                  <p style={{ fontSize: 12, color: "#A8876E" }}>
                    ₹{item.price}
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
                  }}
                >
                  <button
                    onClick={() => rem(item.id)}
                    style={{
                      width: 32,
                      height: 32,
                      border: "none",
                      background: "transparent",
                      color: "#E8541A",
                      fontSize: 16,
                      cursor: "pointer",
                      fontWeight: 700,
                    }}
                  >
                    −
                  </button>
                  <span
                    style={{
                      width: 28,
                      textAlign: "center",
                      fontWeight: 700,
                      color: "#1A1209",
                      fontSize: 15,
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
                      background: "#E8541A",
                      color: "#fff",
                      fontSize: 16,
                      cursor: "pointer",
                    }}
                  >
                    +
                  </button>
                </div>
                <span
                  style={{
                    fontSize: 15,
                    fontWeight: 700,
                    color: "#E8541A",
                    minWidth: 52,
                    textAlign: "right",
                  }}
                >
                  ₹{item.price * item.qty}
                </span>
              </div>
            ))}
          </div>

          <label className="lbl">Order Type</label>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 12,
              marginBottom: 18,
            }}
          >
            {[
              { id: "dining", icon: null, label: "Dine In" },
              { id: "parcel", icon: null, label: "Parcel" },
            ].map((o) => (
              <button
                key={o.id}
                onClick={() => setOrderMode(o.id)}
                style={{
                  padding: "16px",
                  borderRadius: 12,
                  border: `2px solid ${orderMode === o.id ? "#E8541A" : "#F0E4D4"}`,
                  background: orderMode === o.id ? "#FFF0E8" : "#fff",
                  cursor: "pointer",
                  textAlign: "center",
                  transition: "all .2s",
                }}
              >
                <div style={{ fontSize: 24, marginBottom: 6 }}>{o.icon}</div>
                <p
                  style={{
                    fontWeight: 700,
                    fontSize: 14,
                    color: orderMode === o.id ? "#E8541A" : "#1A1209",
                  }}
                >
                  {o.label}
                </p>
              </button>
            ))}
          </div>

          {orderMode === "dining" && (
            <>
              <label className="lbl">Select Table</label>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(5,1fr)",
                  gap: 7,
                  marginBottom: 18,
                }}
              >
                {TABLES.map((t) => (
                  <button
                    key={t}
                    onClick={() => setTable(t)}
                    style={{
                      padding: "9px 4px",
                      borderRadius: 8,
                      border: `1.5px solid ${table === t ? "#E8541A" : "#E8D5C0"}`,
                      background: table === t ? "#FFF0E8" : "#fff",
                      cursor: "pointer",
                      fontSize: 13,
                      color: table === t ? "#E8541A" : "#6B4F3A",
                      fontFamily: "'DM Sans',sans-serif",
                      fontWeight: table === t ? 700 : 500,
                    }}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </>
          )}

          <div className="card" style={{ padding: 16, marginBottom: 20 }}>
            {[
              ["Subtotal", `₹${totalAmt}`],
              ["GST (5%)", `₹${Math.round(totalAmt * 0.05)}`],
            ].map(([l, v]) => (
              <div
                key={l}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginBottom: 8,
                }}
              >
                <span style={{ color: "#A8876E", fontSize: 14 }}>{l}</span>
                <span style={{ fontSize: 14 }}>{v}</span>
              </div>
            ))}
            <hr className="hr" />
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ fontSize: 20, fontWeight: 600 }}>Total</span>
              <span style={{ fontSize: 22, fontWeight: 700, color: "#E8541A" }}>
                ₹{totalAmt + Math.round(totalAmt * 0.05)}
              </span>
            </div>
          </div>

          {err && (
            <div
              style={{
                background: "#FFEBEE",
                border: "1px solid #FFCDD2",
                borderRadius: 10,
                padding: "10px 14px",
                marginBottom: 14,
              }}
            >
              <p style={{ color: "#C62828", fontSize: 13 }}>{err}</p>
            </div>
          )}
          <button
            className="btn-purple"
            style={{ width: "100%", padding: 15 }}
            disabled={placing}
            onClick={handlePlace}
          >
            {placing ? "Placing..." : "Place Order for Guest →"}
          </button>
        </div>
      </div>
    );

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        background: "#FFF8F0",
      }}
    >
      <div
        style={{
          height: 4,
          background: "linear-gradient(90deg,#6B3FA0,#A855F7)",
        }}
      />
      <div
        style={{
          background: "#fff",
          borderBottom: "1px solid #F0E4D4",
          boxShadow: "0 2px 8px rgba(100,60,20,.05)",
          padding: "13px 17px",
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
            marginBottom: 10,
          }}
        >
          <div>
            <span
              className="bdg bg-purple"
              style={{ marginBottom: 5, display: "inline-flex" }}
            >
              Staff: {staffName}
            </span>
            <h2
              style={{
                fontSize: 22,
                fontWeight: 700,
                color: "#1A1209",
                marginTop: 4,
              }}
            >
              Select Items
            </h2>
          </div>
          <button
            onClick={onBack}
            style={{
              background: "#FFEBEE",
              border: "1.5px solid #FFCDD2",
              borderRadius: 9,
              color: "#C62828",
              fontSize: 13,
              padding: "7px 14px",
              cursor: "pointer",
              fontFamily: "'DM Sans',sans-serif",
              fontWeight: 500,
            }}
          >
            Cancel
          </button>
        </div>
        <div
          style={{
            display: "flex",
            gap: 8,
            overflowX: "auto",
            paddingBottom: 2,
          }}
        >
          {cats.map((c) => (
            <button
              key={c}
              className={`chip ${cat === c ? "chip-active" : "chip-idle"}`}
              onClick={() => setCat(c)}
            >
              {c}
            </button>
          ))}
        </div>
      </div>
      {loading ? (
        <Spinner />
      ) : (
        <div style={{ flex: 1, overflowY: "auto", padding: "14px 14px 110px" }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))",
              gap: 12,
            }}
          >
            {filtered.map((item) => (
              <div
                key={item.id}
                className="card"
                style={{
                  overflow: "hidden",
                  border:
                    qty(item.id) > 0
                      ? "1.5px solid #FFCBA8"
                      : "1px solid #F0E4D4",
                }}
              >
                <div
                  style={{
                    position: "relative",
                    height: 140,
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
                    }}
                    onError={(e) => (e.currentTarget.style.display = "none")}
                  />

                  <span
                    className="bdg bg-gold"
                    style={{
                      position: "absolute",
                      top: 9,
                      right: 9,
                      fontSize: 13,
                    }}
                  >
                    ₹{item.price}
                  </span>
                </div>
                <div style={{ padding: "12px 13px 13px" }}>
                  <p
                    style={{
                      fontWeight: 700,
                      fontSize: 15,
                      color: "#1A1209",
                      marginBottom: 11,
                    }}
                  >
                    {item.name}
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
                            fontSize: 17,
                            cursor: "pointer",
                            fontWeight: 700,
                          }}
                        >
                          −
                        </button>
                        <span
                          style={{
                            width: 30,
                            textAlign: "center",
                            fontWeight: 700,
                            color: "#1A1209",
                            fontSize: 15,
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
                          padding: "7px 18px",
                          borderRadius: 9,
                          border: "1.5px solid #E8541A",
                          background: "transparent",
                          color: "#E8541A",
                          fontSize: 14,
                          cursor: "pointer",
                          fontFamily: "'DM Sans',sans-serif",
                          fontWeight: 700,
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
      )}
      {count > 0 && (
        <div
          className="fi"
          style={{
            position: "fixed",
            bottom: 0,
            left: 0,
            right: 0,
            padding: "11px 13px",
            background: "#fff",
            borderTop: "1px solid #F0E4D4",
            boxShadow: "0 -4px 16px rgba(100,60,20,.07)",
          }}
        >
          <button
            className="btn-purple"
            style={{
              width: "100%",
              padding: 13,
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
              }}
            >
              {count} items
            </span>
            <span>Review & Confirm</span>
            <span style={{ fontWeight: 700 }}>₹{totalAmt} →</span>
          </button>
        </div>
      )}
    </div>
  );
}
