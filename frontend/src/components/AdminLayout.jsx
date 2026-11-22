import { useEffect, useState } from "react";
import { Link, Outlet, useNavigate } from "react-router-dom";
import { getJson, postJson } from "../api.js";

export default function AdminLayout() {
  const navigate = useNavigate();
  const [admin, setAdmin] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getJson("/api/admin/me")
      .then((data) => {
        if (!cancelled) setAdmin(data.admin);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err.status === 401) navigate("/admin/login", { replace: true });
        else setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  async function logout() {
    try {
      await postJson("/api/admin/logout", {});
    } catch {
      // go to the login page either way
    }
    navigate("/admin/login", { replace: true });
  }

  if (failed) {
    return <p className="p-8 text-center text-red-600">Could not reach the server. Refresh the page to try again.</p>;
  }
  if (!admin) {
    return <p className="p-8 text-center text-gray-600">Loading…</p>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <Link to="/admin" className="font-bold text-brand-navy">
            Admin · Bookings
          </Link>
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden text-gray-600 sm:inline">{admin.name}</span>
            <button
              type="button"
              onClick={logout}
              className="rounded-md border border-gray-300 px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-50"
            >
              Log out
            </button>
          </div>
        </div>
      </header>
      <Outlet context={{ admin }} />
    </div>
  );
}