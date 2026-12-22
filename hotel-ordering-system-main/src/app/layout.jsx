import "@fontsource-variable/dm-sans";
import "./globals.css";
import { getSettings } from "@/lib/server";
import { SettingsProvider } from "@/components/settings";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  const s = await getSettings().catch(() => null);
  return { title: s?.hotel_name || "Hotel ordering" };
}
export const viewport = { width: "device-width", initialScale: 1, themeColor: "#C4420E" };

export default async function RootLayout({ children }) {
  const s = await getSettings().catch((e) => { console.error("Database not reachable:", e.message); return null; });
  // Only what customers may see goes to every page
  const pub = s
    ? { hotel_name: s.hotel_name, tagline: s.tagline, logo_url: s.logo_url, gst_percent: s.gst_percent }
    : { hotel_name: "Restaurant", tagline: "", logo_url: "", gst_percent: 5 };
  return (
    <html lang="en"><body>
      {s ? <SettingsProvider value={pub}>{children}</SettingsProvider> : (
        <div className="empty"><strong>Database is not connected</strong><p>Check the DB_ settings (.env file, or Environment on Render), then refresh.</p></div>
      )}
    </body></html>
  );
}
