export function Spinner({ text = "Loading..." }) {
  return (
    <div style={{ textAlign: "center", padding: "60px 24px" }}>
      <div className="spinner" style={{ marginBottom: 16 }} />
      <p style={{ color: "#A8876E", fontSize: 14, fontWeight: 500 }}>{text}</p>
    </div>
  );
}

export function ErrMsg({ msg, onRetry }) {
  return (
    <div style={{ textAlign: "center", padding: "60px 24px" }}>
      <div
        style={{
          width: 52,
          height: 52,
          borderRadius: "50%",
          background: "#FFEBEE",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          margin: "0 auto 14px",
        }}
      >
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#C62828"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
          <line x1="12" y1="9" x2="12" y2="13" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
      </div>
      <p
        style={{
          color: "#C62828",
          fontSize: 14,
          fontWeight: 500,
          marginBottom: 16,
        }}
      >
        {msg}
      </p>
      {onRetry && (
        <button className="btn-ghost" onClick={onRetry}>
          Try Again
        </button>
      )}
    </div>
  );
}

export function BackBtn({ onClick, label = "← Back" }) {
  return (
    <button
      onClick={onClick}
      style={{
        background: "none",
        border: "none",
        color: "#A8876E",
        cursor: "pointer",
        fontSize: 14,
        marginBottom: 24,
        fontFamily: "'DM Sans',sans-serif",
        display: "flex",
        alignItems: "center",
        gap: 6,
        fontWeight: 500,
      }}
    >
      {label}
    </button>
  );
}

export function PinAuth({ role, accentColor, icon, title, onSuccess, onBack }) {
  const { useState } = require("react");
  const { verifyPin } = require("../api");
  const [pin, setPin] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const go = async () => {
    if (!pin) return setErr("Please enter your PIN");
    setLoading(true);
    try {
      await verifyPin(role, pin);
      onSuccess();
    } catch (e) {
      setErr(e.message || "Incorrect PIN");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px 16px",
        background: "#FFF8F0",
      }}
    >
      <div
        className="fu"
        style={{ width: "100%", maxWidth: 400, textAlign: "center" }}
      >
        <BackBtn onClick={onBack} />
        <div
          style={{
            width: 68,
            height: 68,
            background: `${accentColor}18`,
            border: `2px solid ${accentColor}30`,
            borderRadius: 18,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 18px",
          }}
        >
          {typeof icon === "string" ? (
            <span style={{ fontSize: 28 }}>{icon}</span>
          ) : (
            icon
          )}
        </div>
        <h2
          style={{
            fontSize: 28,
            fontWeight: 800,
            marginBottom: 6,
            color: "#1A1209",
          }}
        >
          {title} Access
        </h2>
        <p style={{ color: "#A8876E", fontSize: 14, marginBottom: 24 }}>
          Enter your staff PIN to continue
        </p>
        <div className="card" style={{ padding: "24px 20px" }}>
          <input
            className="input"
            type="password"
            placeholder="Enter PIN"
            value={pin}
            maxLength={8}
            onChange={(e) => {
              setPin(e.target.value.replace(/\D/g, ""));
              setErr("");
            }}
            onKeyDown={(e) => e.key === "Enter" && go()}
            style={{
              textAlign: "center",
              fontSize: 24,
              letterSpacing: 12,
              marginBottom: 10,
            }}
          />
          <p style={{ fontSize: 12, color: "#C4A882", marginBottom: 16 }}>
            {role === "admin" ? "Demo PIN: 9999" : "Demo PIN: 1234"}
          </p>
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
              <p style={{ color: "#C62828", fontSize: 13, fontWeight: 500 }}>
                {err}
              </p>
            </div>
          )}
          <button
            className="btn-primary"
            style={{
              width: "100%",
              background: accentColor,
              boxShadow: `0 4px 14px ${accentColor}33`,
            }}
            disabled={loading}
            onClick={go}
          >
            {loading ? "Verifying..." : `Enter ${title} →`}
          </button>
        </div>
      </div>
    </div>
  );
}
