import { useNavigate } from "react-router-dom";

function AdminIcon() {
  return (
    <svg width="30" height="30" viewBox="0 0 24 24" fill="none">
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
  );
}
function KitchenIcon() {
  return (
    <svg width="30" height="30" viewBox="0 0 24 24" fill="none">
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
  );
}
function ServiceIcon() {
  return (
    <svg width="30" height="30" viewBox="0 0 24 24" fill="none">
      <path
        d="M5 16c0-4 3.13-7 7-7s7 3 7 7"
        fill="#6B3FA0"
        fillOpacity=".12"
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
  );
}
function DisplayIcon() {
  return (
    <svg width="30" height="30" viewBox="0 0 24 24" fill="none">
      <rect
        x="2"
        y="3"
        width="20"
        height="14"
        rx="2"
        fill="#1A8F6B"
        fillOpacity=".12"
        stroke="#1A8F6B"
        strokeWidth="1.5"
      />
      <path
        d="M6 8h12M6 11h8M6 14h5"
        stroke="#1A8F6B"
        strokeWidth="1.2"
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
  );
}

const roles = [
  {
    id: "admin",
    Icon: AdminIcon,
    title: "Admin",
    sub: "Manage menu, analytics, tables & invoices",
    col: "#E8541A",
    bg: "#FFF0E8",
    border: "#FFCBA8",
    path: "/staff/admin",
  },
  {
    id: "kitchen",
    Icon: KitchenIcon,
    title: "Kitchen",
    sub: "View & update live incoming orders",
    col: "#1565C0",
    bg: "#E8F0FB",
    border: "#AABFE8",
    path: "/staff/kitchen",
  },
  {
    id: "service",
    Icon: ServiceIcon,
    title: "Service Staff",
    sub: "Serve ready orders & assist guests",
    col: "#6B3FA0",
    bg: "#F3E8FB",
    border: "#D4A8F0",
    path: "/staff/service",
  },
  {
    id: "display",
    Icon: DisplayIcon,
    title: "Display Board",
    sub: "Wall TV showing all live orders by table",
    col: "#1A8F6B",
    bg: "#E8F5EF",
    border: "#A8DFC9",
    path: "/staff/display",
  },
];

export default function StaffLanding() {
  const navigate = useNavigate();
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#FFF8F0",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px 16px",
      }}
    >
      <style>{`
        .role-grid { display:grid; grid-template-columns:1fr 1fr; gap:14px; width:100%; max-width:560px; }
        @media(max-width:500px){ .role-grid { grid-template-columns:1fr; max-width:360px; } }
        .role-card:hover { transform:translateY(-4px) !important; }
      `}</style>

      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 4,
          background: "linear-gradient(90deg,#E8541A,#FF8C42,#E8541A)",
        }}
      />

      <div className="fu" style={{ textAlign: "center", marginBottom: 36 }}>
        <div
          style={{
            width: 76,
            height: 76,
            background: "linear-gradient(135deg,#E8541A,#FF6B35)",
            borderRadius: 22,
            margin: "0 auto 20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 8px 28px rgba(232,84,26,.22)",
          }}
        >
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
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
        <p
          style={{
            fontSize: 11,
            letterSpacing: 4,
            color: "#E8541A",
            textTransform: "uppercase",
            fontWeight: 600,
            marginBottom: 8,
          }}
        >
          The Grand Thanjavur
        </p>
        <h1
          style={{
            fontSize: "clamp(28px,5vw,42px)",
            fontWeight: 800,
            color: "#1A1209",
            marginBottom: 8,
            lineHeight: 1.1,
          }}
        >
          Staff Portal
        </h1>
        <p style={{ color: "#A8876E", fontSize: 15 }}>
          Select your role to get started
        </p>
      </div>

      <div className="role-grid fu" style={{ animationDelay: ".1s" }}>
        {roles.map(({ id, Icon, title, sub, col, bg, border, path }) => (
          <button
            key={id}
            onClick={() => navigate(path)}
            className="role-card"
            style={{
              background: "#fff",
              border: "1.5px solid #F0E4D4",
              borderRadius: 18,
              padding: "24px 16px 20px",
              cursor: "pointer",
              textAlign: "center",
              transition: "all .25s",
              fontFamily: "'DM Sans',sans-serif",
              boxShadow: "0 2px 12px rgba(100,60,20,.06)",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = border;
              e.currentTarget.style.background = bg;
              e.currentTarget.style.boxShadow = `0 8px 28px ${col}1a`;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = "#F0E4D4";
              e.currentTarget.style.background = "#fff";
              e.currentTarget.style.boxShadow =
                "0 2px 12px rgba(100,60,20,.06)";
              e.currentTarget.style.transform = "none";
            }}
          >
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: 15,
                background: bg,
                border: `1.5px solid ${border}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 13px",
              }}
            >
              <Icon />
            </div>
            <p
              style={{
                fontWeight: 700,
                fontSize: 15,
                color: "#1A1209",
                marginBottom: 5,
              }}
            >
              {title}
            </p>
            <p style={{ fontSize: 12, color: "#A8876E", lineHeight: 1.55 }}>
              {sub}
            </p>
          </button>
        ))}
      </div>

      <p style={{ marginTop: 36, fontSize: 13, color: "#C4A882" }}>
        &copy; {new Date().getFullYear()} The Grand Thanjavur
      </p>
    </div>
  );
}
