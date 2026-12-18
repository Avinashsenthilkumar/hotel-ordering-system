import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useParams,
} from "react-router-dom";
import { CSS } from "./styles";

import GuestRegister from "./pages/guest/GuestRegister";
import GuestMenu from "./pages/guest/GuestMenu";
import GuestTracker from "./pages/guest/GuestTracker";
import ParcelOrder from "./pages/guest/ParcelOrder";
import StaffLanding from "./pages/staff/StaffLanding";
import KitchenDashboard from "./pages/staff/KitchenDashboard";
import ServiceDashboard from "./pages/staff/ServiceDashboard";
import DisplayBoard from "./pages/staff/DisplayBoard";
import AdminDashboard from "./pages/admin/AdminDashboard";

export default function App() {
  return (
    <>
      <style>{CSS}</style>
      <BrowserRouter>
        <Routes>
          {/* Root → staff portal */}
          <Route path="/" element={<Navigate to="/staff" replace />} />

          {/* ── GUEST FLOW ── Single URL for all guests */}
          <Route path="/order" element={<GuestRegister />} />
          <Route path="/order/menu" element={<GuestMenu />} />
          <Route path="/order/track/:orderId" element={<GuestTracker />} />

          {/* ── PARCEL ONLY ── Dedicated counter URL for walk-in parcel orders */}
          <Route path="/parcel" element={<ParcelOrder />} />

          {/* ── STAFF PORTAL ── */}
          <Route path="/staff" element={<StaffLanding />} />
          <Route path="/staff/admin" element={<AdminDashboard />} />
          <Route path="/staff/kitchen" element={<KitchenDashboard />} />
          <Route path="/staff/service" element={<ServiceDashboard />} />
          <Route path="/staff/display" element={<DisplayBoard />} />

          {/* Legacy table URLs — redirect to /order with table param */}
          <Route path="/table/:tableId" element={<TableRedirect />} />

          {/* 404 fallback */}
          <Route path="*" element={<Navigate to="/staff" replace />} />
        </Routes>
      </BrowserRouter>
    </>
  );
}

function TableRedirect() {
  const { tableId } = useParams();
  return <Navigate to={`/order?table=${tableId}`} replace />;
}
