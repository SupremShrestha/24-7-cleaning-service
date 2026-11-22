import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { getJson } from "../api.js";
import StatusBadge from "../components/StatusBadge.jsx";
import { STATUS_LABELS, SLOT_LABELS, formatNepalTime, inputClass } from "../adminShared.js";

const TABS = ["pending", "confirmed", "in_progress", "completed", "cancelled", "rejected", "all"];

function tabLabel(tab) {
  return tab === "all" ? "All" : STATUS_LABELS[tab];
}

export default function AdminBookings() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();

  const rawStatus = params.get("status");
  const status = TABS.includes(rawStatus) ? rawStatus : "pending";
  const q = params.get("q") || "";
  const page = Math.max(1, parseInt(params.get("page") || "1", 10) || 1);

  const [searchText, setSearchText] = useState(q);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    const query = new URLSearchParams({ status, page: String(page) });
    if (q) query.set("q", q);

    getJson(`/api/admin/bookings?${query}`)
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err.status === 401) navigate("/admin/login", { replace: true });
        else setError("Could not load bookings. Try again.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [status, q, page, navigate]);

  // Keeps tab, search and page in the URL so the back button restores them
  function updateParams(next) {
    const merged = { status, q, page, ...next };
    const out = {};
    if (merged.status !== "pending") out.status = merged.status;
    if (merged.q) out.q = merged.q;
    if (Number(merged.page) > 1) out.page = String(merged.page);
    setParams(out);
  }

  function handleSearch(e) {
    e.preventDefault();
    updateParams({ q: searchText.trim(), page: 1 });
  }

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.page_size)) : 1;

  return (
    <main className="mx-auto max-w-5xl px-4 py-6">
      <div className="-mx-4 overflow-x-auto px-4">
        <div className="flex gap-2 pb-2">
          {TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => updateParams({ status: tab, page: 1 })}
              className={`whitespace-nowrap rounded-full border px-3 py-1.5 text-sm font-medium ${
                tab === status
                  ? "border-brand-navy bg-brand-navy text-white"
                  : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
              }`}
            >
              {tabLabel(tab)}
              {data?.counts ? ` (${data.counts[tab]})` : ""}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleSearch} className="mt-3 flex gap-2">
        <input
          type="search"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          placeholder="Search reference, name or phone"
          className={`${inputClass} mt-0`}
        />
        <button type="submit" className="rounded-md bg-brand-sky px-4 py-2 text-sm font-semibold text-white hover:bg-brand-navy">
          Search
        </button>
      </form>

      {error && <p className="mt-6 text-center text-red-600">{error}</p>}

      {!error && loading && !data && <p className="mt-10 text-center text-gray-600">Loading…</p>}

      {data && (
        <>
          {data.items.length === 0 ? (
            <p className="mt-10 text-center text-gray-600">No bookings here.</p>
          ) : (
            <ul className={`mt-4 divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200 bg-white ${loading ? "opacity-60" : ""}`}>
              {data.items.map((b) => (
                <li key={b.id}>
                  <Link to={`/admin/bookings/${b.id}`} className="block px-4 py-3 hover:bg-gray-50">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-semibold text-brand-navy">{b.reference}</span>
                      <StatusBadge status={b.status} />
                    </div>
                    <div className="mt-1 text-sm text-gray-900">
                      {b.customer_name} · {b.customer_phone}
                    </div>
                    <div className="text-sm text-gray-600">
                      {b.service_name} · {b.municipality_name}
                    </div>
                    <div className="text-sm text-gray-600">
                      Requested: {b.requested_date} ({SLOT_LABELS[b.requested_time_slot]})
                    </div>
                    <div className="text-xs text-gray-400">Received {formatNepalTime(b.created_at)}</div>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between text-sm">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => updateParams({ page: page - 1 })}
                className="rounded-md border border-gray-300 bg-white px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-gray-600">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => updateParams({ page: page + 1 })}
                className="rounded-md border border-gray-300 bg-white px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </main>
  );
}