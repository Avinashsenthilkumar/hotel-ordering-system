"use client";
import { useSettings } from "@/components/settings";
import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "@/lib/nav";
import { getTables } from "@/lib/client";

export default function GuestRegister() {
  const settings = useSettings();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preTable = searchParams.get("table") || "";
  const tableFromQR = preTable !== "";

  const [tables, setTables] = useState([]);
  useEffect(() => {
    getTables().then((r) => setTables(r.map((t) => t.table_no))).catch(() => {});
  }, []);

  const [step, setStep] = useState("details");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [err, setErr] = useState("");
  const [orderType, setOrderType] = useState(tableFromQR ? "dining" : null);
  const [table, setTable] = useState(preTable);

  const handleNext = () => {
    if (!name.trim()) return setErr("Please enter your name");
    if (!/^\d{10}$/.test(phone)) return setErr("Enter a valid 10-digit number");
    setErr("");
    if (tableFromQR) {
      navigate("/order/menu", {
        state: {
          name: name.trim(),
          phone,
          orderType: "dining",
          table: preTable,
        },
      });
    } else {
      setStep("type");
    }
  };

  const handleProceed = () => {
    if (!orderType) return setErr("Please choose an order type");
    if (orderType === "dining" && !table)
      return setErr("Please select your table");
    navigate("/order/menu", {
      state: {
        name: name.trim(),
        phone,
        orderType,
        table: orderType === "parcel" ? "" : table,
      },
    });
  };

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
        .reg-wrap { width:100%; max-width:460px; margin:0 auto; padding:24px 16px 40px; }
        .table-grid { display:grid; grid-template-columns:repeat(5,1fr); gap:7px; }
        @media(max-width:400px){ .table-grid { grid-template-columns:repeat(4,1fr); } }
        .type-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:18px; }
        .step-row { display:flex; align-items:center; justify-content:center; gap:8px; margin-bottom:20px; }
        .back-next { display:grid; grid-template-columns:1fr 2fr; gap:10px; }
      `}</style>
      <div
        style={{
          height: 4,
          background: "linear-gradient(90deg,#E8541A,#FF8C42,#E8541A)",
        }}
      />

      <div
        style={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div className="reg-wrap fu">
          {/* Header */}
          <div style={{ textAlign: "center", marginBottom: 24 }}>
            <div
              style={{
                width: 70,
                height: 70,
                background: "linear-gradient(135deg,#E8541A,#FF6B35)",
                borderRadius: 20,
                margin: "0 auto 18px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 8px 24px rgba(232,84,26,.22)",
              }}
            >
              <svg width="38" height="38" viewBox="0 0 24 24" fill="none">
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
              </svg>
            </div>
            <p
              style={{
                fontSize: 11,
                letterSpacing: 4,
                color: "#E8541A",
                textTransform: "uppercase",
                fontWeight: 600,
                marginBottom: 6,
              }}
            >
              {settings.hotel_name}
            </p>
            <h2
              style={{
                fontSize: "clamp(26px,6vw,36px)",
                fontWeight: 800,
                color: "#1A1209",
                marginBottom: 4,
              }}
            >
              Welcome
            </h2>
            {tableFromQR ? (
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  background: "#FFF0E8",
                  border: "1.5px solid #FFCBA8",
                  borderRadius: 20,
                  padding: "5px 14px",
                  marginTop: 6,
                }}
              >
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
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
                <span
                  style={{ fontSize: 13, color: "#E8541A", fontWeight: 700 }}
                >
                  Table {preTable}
                </span>
              </div>
            ) : (
              <p style={{ color: "#A8876E", fontSize: 13, marginTop: 4 }}>
                Order delicious food from your table
              </p>
            )}
          </div>

          {/* Step indicator (non-QR only) */}
          {!tableFromQR && (
            <div className="step-row">
              {["Your Details", "Order Type"].map((s, i) => {
                const active =
                  (i === 0 && step === "details") ||
                  (i === 1 && step === "type");
                const done = i === 0 && step === "type";
                return (
                  <div
                    key={s}
                    style={{ display: "flex", alignItems: "center", gap: 6 }}
                  >
                    <div
                      style={{ display: "flex", alignItems: "center", gap: 5 }}
                    >
                      <div
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: "50%",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: 11,
                          fontWeight: 700,
                          background: done
                            ? "#E8541A"
                            : active
                              ? "#FFF0E8"
                              : "#F5EDE4",
                          border: `2px solid ${active || done ? "#E8541A" : "#E8D5C0"}`,
                          color: done ? "#fff" : active ? "#E8541A" : "#C4A882",
                          transition: "all .3s",
                        }}
                      >
                        {done ? "✓" : i + 1}
                      </div>
                      <span
                        style={{
                          fontSize: 12,
                          color: active
                            ? "#E8541A"
                            : done
                              ? "#6B4F3A"
                              : "#C4A882",
                          fontWeight: active ? 600 : 500,
                        }}
                      >
                        {s}
                      </span>
                    </div>
                    {i === 0 && (
                      <div
                        style={{
                          width: 20,
                          height: 2,
                          background: step === "type" ? "#E8541A" : "#E8D5C0",
                          borderRadius: 2,
                          transition: "background .3s",
                        }}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <div className="card" style={{ padding: "24px 20px" }}>
            {/* STEP 1 */}
            {step === "details" && (
              <>
                <p
                  style={{
                    color: "#6B4F3A",
                    fontSize: 13,
                    marginBottom: 20,
                    textAlign: "center",
                  }}
                >
                  {tableFromQR
                    ? `Ordering for Table ${preTable}. Enter your details.`
                    : "Enter your details to begin ordering"}
                </p>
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
                    onKeyDown={(e) => e.key === "Enter" && handleNext()}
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
                    onKeyDown={(e) => e.key === "Enter" && handleNext()}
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
                      style={{
                        color: "#C62828",
                        fontSize: 13,
                        fontWeight: 500,
                      }}
                    >
                      {err}
                    </p>
                  </div>
                )}
                <button
                  className="btn-primary"
                  style={{ width: "100%", padding: 14 }}
                  onClick={handleNext}
                >
                  {tableFromQR ? "View Menu →" : "Continue →"}
                </button>
                {tableFromQR && (
                  <div
                    style={{
                      marginTop: 14,
                      padding: "10px 14px",
                      background: "#E8F5EF",
                      border: "1.5px solid #A8DFC9",
                      borderRadius: 10,
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                    }}
                  >
                    <svg
                      width="13"
                      height="13"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#1A8F6B"
                      strokeWidth="2"
                      strokeLinecap="round"
                    >
                      <rect x="5" y="11" width="14" height="11" rx="2" />
                      <path d="M7 11V7a5 5 0 0110 0v4" />
                    </svg>
                    <p
                      style={{
                        fontSize: 12,
                        color: "#1A8F6B",
                        fontWeight: 500,
                      }}
                    >
                      Dine In at <strong>Table {preTable}</strong> —
                      pre-selected from your QR code
                    </p>
                  </div>
                )}
              </>
            )}

            {/* STEP 2 */}
            {step === "type" && !tableFromQR && (
              <>
                <p
                  style={{
                    color: "#6B4F3A",
                    fontSize: 13,
                    marginBottom: 18,
                    textAlign: "center",
                  }}
                >
                  Hi <strong style={{ color: "#E8541A" }}>{name}</strong>! How
                  would you like your order?
                </p>
                <div className="type-grid">
                  {[
                    {
                      id: "dining",
                      label: "Dine In",
                      sub: "Served at your table",
                    },
                    {
                      id: "parcel",
                      label: "Parcel",
                      sub: "Packed to take away",
                    },
                  ].map((o) => (
                    <button
                      key={o.id}
                      onClick={() => {
                        setOrderType(o.id);
                        setErr("");
                      }}
                      style={{
                        padding: "18px 10px",
                        borderRadius: 13,
                        border: `2px solid ${orderType === o.id ? "#E8541A" : "#F0E4D4"}`,
                        background: orderType === o.id ? "#FFF0E8" : "#FAFAFA",
                        cursor: "pointer",
                        textAlign: "center",
                        transition: "all .2s",
                      }}
                    >
                      <div
                        style={{
                          width: 40,
                          height: 40,
                          borderRadius: 11,
                          background:
                            orderType === o.id ? "#FFD8C8" : "#F5EDE4",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          margin: "0 auto 10px",
                        }}
                      >
                        {o.id === "dining" ? (
                          <svg
                            width="20"
                            height="20"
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
                            width="20"
                            height="20"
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
                      </div>
                      <p
                        style={{
                          fontWeight: 700,
                          fontSize: 14,
                          color: orderType === o.id ? "#E8541A" : "#1A1209",
                          marginBottom: 3,
                        }}
                      >
                        {o.label}
                      </p>
                      <p style={{ fontSize: 11, color: "#A8876E" }}>{o.sub}</p>
                    </button>
                  ))}
                </div>

                {orderType === "dining" && (
                  <div style={{ marginBottom: 16, animation: "fu .3s ease" }}>
                    <label className="lbl">Select Your Table</label>
                    <div className="table-grid">
                      {tables.map((t) => (
                        <button
                          key={t}
                          onClick={() => {
                            setTable(t);
                            setErr("");
                          }}
                          style={{
                            padding: "9px 3px",
                            borderRadius: 8,
                            border: `1.5px solid ${table === t ? "#E8541A" : "#E8D5C0"}`,
                            background: table === t ? "#FFF0E8" : "#fff",
                            cursor: "pointer",
                            fontSize: 12,
                            color: table === t ? "#E8541A" : "#6B4F3A",
                            fontFamily: "var(--font)",
                            transition: "all .18s",
                            fontWeight: table === t ? 700 : 500,
                          }}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {orderType === "parcel" && (
                  <div
                    style={{
                      marginBottom: 16,
                      padding: "11px 14px",
                      background: "#FFF8E1",
                      border: "1.5px solid #FFE082",
                      borderRadius: 11,
                      animation: "fu .3s ease",
                    }}
                  >
                    <p
                      style={{
                        fontSize: 12,
                        color: "#8D6E00",
                        lineHeight: 1.6,
                        fontWeight: 500,
                      }}
                    >
                      Your order will be packed at the counter. Show your{" "}
                      <strong>Booking ID</strong> to collect.
                    </p>
                  </div>
                )}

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
                      style={{
                        color: "#C62828",
                        fontSize: 13,
                        fontWeight: 500,
                      }}
                    >
                      {err}
                    </p>
                  </div>
                )}

                <div className="back-next">
                  <button
                    className="btn-ghost"
                    style={{ padding: 13 }}
                    onClick={() => {
                      setStep("details");
                      setErr("");
                    }}
                  >
                    &larr; Back
                  </button>
                  <button
                    className="btn-primary"
                    style={{ padding: 14 }}
                    disabled={!orderType || (orderType === "dining" && !table)}
                    onClick={handleProceed}
                  >
                    View Menu &rarr;
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
