import { Outlet, Route, Routes } from "react-router-dom";
import Header from "./components/Header.jsx";
import Footer from "./components/Footer.jsx";
import WhatsAppButton from "./components/WhatsAppButton.jsx";
import AdminLayout from "./components/AdminLayout.jsx";
import Home from "./pages/Home.jsx";
import Book from "./pages/Book.jsx";
import AdminLogin from "./pages/AdminLogin.jsx";
import AdminBookings from "./pages/AdminBookings.jsx";
import AdminBookingDetail from "./pages/AdminBookingDetail.jsx";

function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <div className="flex-1">
        <Outlet />
      </div>
      <Footer />
      <WhatsAppButton />
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/book" element={<Book />} />
      </Route>

      <Route path="/admin/login" element={<AdminLogin />} />
      <Route element={<AdminLayout />}>
        <Route path="/admin" element={<AdminBookings />} />
        <Route path="/admin/bookings/:id" element={<AdminBookingDetail />} />
      </Route>
    </Routes>
  );
}