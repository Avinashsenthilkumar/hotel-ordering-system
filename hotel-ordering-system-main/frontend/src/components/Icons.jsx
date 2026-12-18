// ── SHARED SVG ICON LIBRARY ─────────────────────────────────────────────────
// All icons are inline SVG, no emojis, consistent 20x20 viewbox

export function IconDineIn({ size = 18, color = "currentColor" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 11l1-7h16l1 7" />
      <path d="M3 11h18v2a4 4 0 01-4 4H7a4 4 0 01-4-4v-2z" />
      <path d="M9 19v2M15 19v2" />
      <path d="M7 19h10" />
    </svg>
  );
}

export function IconParcel({ size = 18, color = "currentColor" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21 8l-9-5-9 5v8l9 5 9-5V8z" />
      <path d="M12 3v18M3 8l9 5 9-5" />
    </svg>
  );
}

export function IconClock({ size = 16, color = "currentColor" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 3" />
    </svg>
  );
}

export function IconCheck({ size = 16, color = "currentColor" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20 6L9 17l-5-5" />
    </svg>
  );
}

export function IconChef({ size = 40, color = "#1565C0" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path
        d="M12 2a4 4 0 00-4 4 3 3 0 00-3 3 3 3 0 003 3h8a3 3 0 003-3 3 3 0 00-3-3 4 4 0 00-4-4z"
        fill={color}
        fillOpacity=".15"
        stroke={color}
        strokeWidth="1.5"
      />
      <rect
        x="7"
        y="12"
        width="10"
        height="8"
        rx="1"
        fill={color}
        fillOpacity=".1"
        stroke={color}
        strokeWidth="1.5"
      />
      <path
        d="M9.5 15.5h5M9.5 18h3"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function IconKitchenEmpty({ size = 52 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="9" stroke="#E8D5C0" strokeWidth="1.5" />
      <path
        d="M8 12h8M12 8v8"
        stroke="#E8D5C0"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function IconReceipt({ size = 16, color = "currentColor" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 4h16v14l-2-1-2 1-2-1-2 1-2-1-2 1-2-1V4z" />
      <path d="M8 9h8M8 12h5" />
    </svg>
  );
}

export function IconCooking({ size = 40, color = "#E65100" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {/* Pan */}
      <ellipse
        cx="13"
        cy="16"
        rx="7"
        ry="4"
        fill={color}
        fillOpacity=".12"
        stroke={color}
        strokeWidth="1.5"
      />
      <path
        d="M6 16H3"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {/* Steam lines */}
      <path
        d="M9 11c0-1 1-1.5 1-2.5S9 7 9 6"
        stroke={color}
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity=".6"
      />
      <path
        d="M13 10c0-1 1-1.5 1-2.5S13 6 13 5"
        stroke={color}
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity=".6"
      />
      <path
        d="M17 11c0-1 1-1.5 1-2.5S17 7 17 6"
        stroke={color}
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity=".6"
      />
    </svg>
  );
}

export function IconReady({ size = 40, color = "#1A8F6B" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <circle
        cx="12"
        cy="12"
        r="9"
        fill={color}
        fillOpacity=".12"
        stroke={color}
        strokeWidth="1.5"
      />
      <path
        d="M7.5 12l3 3 6-6"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IconOrders({ size = 40, color = "#6B4F3A" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <rect
        x="4"
        y="3"
        width="16"
        height="18"
        rx="2"
        fill={color}
        fillOpacity=".1"
        stroke={color}
        strokeWidth="1.5"
      />
      <path
        d="M8 7h8M8 11h8M8 15h5"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function IconBell({ size = 16, color = "currentColor" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M18 8a6 6 0 00-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 01-3.46 0" />
    </svg>
  );
}

export function IconCelebrate({ size = 64, color = "#E8541A" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path
        d="M3 21l7-7"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M3 21l3-10 7 7-10 3z"
        fill={color}
        fillOpacity=".2"
        stroke={color}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M14 3l1 3-3 1 3-4z"
        fill="#FFD700"
        stroke="#FFD700"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <path
        d="M21 8l-2 2"
        stroke="#FF8C42"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M20 3l-1 3"
        stroke="#1A8F6B"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M17 6l3-1"
        stroke="#E8541A"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="19" cy="15" r="1.5" fill="#6B3FA0" />
      <circle cx="15" cy="5" r="1" fill="#E8541A" />
      <circle cx="7" cy="4" r="1.5" fill="#1A8F6B" />
    </svg>
  );
}

export function IconWaiting({ size = 40, color = "#A8876E" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <circle
        cx="12"
        cy="12"
        r="9"
        fill={color}
        fillOpacity=".1"
        stroke={color}
        strokeWidth="1.5"
      />
      <path
        d="M12 7v5l3.5 3.5"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IconPreparing({ size = 40, color = "#1565C0" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <circle
        cx="12"
        cy="12"
        r="9"
        fill={color}
        fillOpacity=".1"
        stroke={color}
        strokeWidth="1.5"
        strokeDasharray="4 2"
      />
      <path
        d="M8 12h4l2-4"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IconSearch({ size = 44, color = "#C4A882" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <circle cx="10" cy="10" r="7" stroke={color} strokeWidth="1.5" />
      <path
        d="M15.5 15.5L20 20"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function IconServiceBell({ size = 40, color = "#6B3FA0" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path
        d="M5 16c0-4 3.13-7 7-7s7 3 7 7"
        fill={color}
        fillOpacity=".12"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M3 18h18"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M10 20h4"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle
        cx="12"
        cy="7"
        r="2"
        fill={color}
        fillOpacity=".3"
        stroke={color}
        strokeWidth="1.5"
      />
    </svg>
  );
}

export function IconUser({ size = 16, color = "currentColor" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

export function IconAnalytics({ size = 16, color = "currentColor" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M18 20V10M12 20V4M6 20v-6" />
    </svg>
  );
}

export function IconMenu({ size = 16, color = "currentColor" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="3" />
      <path d="M12 5v2M12 17v2M5 12h2M17 12h2M7.05 7.05l1.41 1.41M15.54 15.54l1.41 1.41M7.05 16.95l1.41-1.41M15.54 8.46l1.41-1.41" />
    </svg>
  );
}

export function IconHotel({ size = 42 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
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
  );
}

export function IconLocation({ size = 14, color = "currentColor" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

export function IconLock({ size = 14, color = "currentColor" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="5" y="11" width="14" height="11" rx="2" />
      <path d="M7 11V7a5 5 0 0110 0v4" />
    </svg>
  );
}
