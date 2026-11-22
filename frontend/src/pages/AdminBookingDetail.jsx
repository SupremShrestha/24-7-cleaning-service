import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getJson, patchJson } from "../api.js";
import StatusBadge from "../components/StatusBadge.jsx";
import { STATUS_LABELS, SLOT_LABELS, formatNepalTime, inputClass } from "../adminShared.js";

const FIELD_LABELS = {
  scheduled_start: "Start",
  scheduled_end: "End",
  final_amount_npr: "Amount (NPR)",
};

const ERROR_MESSAGES = {
  invalid_choice: "Choose a valid option.",
  invalid_transition: "That status change isn't allowed from the current status.",
  invalid_datetime: "Enter a valid date and time.",
  end_before_start: "The end time must be after the start time.",
  schedule_required: "Set the start and end time first.",
  invalid_amount: "Enter a valid amount.",
  amount_required: "Enter the final amount before marking as completed.",
  too_long: "That is too long.",
  invalid_request: "Invalid request.",
  no_changes: "No changes to save.",
  not_found: "Booking not found.",
  unauthorized: "Your session has expired. Sign in again.",
  forbidden: "Not allowed from this address.",
  network: "Could not reach the server. Check your connection.",
  server: "Something went wrong on the server. Try again shortly.",
};

function message(code) {
  return ERROR_MESSAGES[code] || ERROR_MESSAGES.server;
}

function toForm(b) {
  return {
    status: b.status,
    scheduled_start: b.scheduled_start || "",
    scheduled_end: b.scheduled_end || "",
    final_amount_npr: b.final_amount_npr || "",
    admin_notes: b.admin_notes || "",
  };
}

function showValue(value) {
  if (value === null || value === undefined || value === "") return "—";
  return String(value).replace("T", " ");
}

function whatsappLink(b) {
  // WhatsApp only works for mobile numbers
  if (!/^9[678]\d{8}$/.test(b.customer_phone)) return null;

  let text = `Hello ${b.customer_name}, this is 24/7 All in One Cleaning Service about your booking ${b.reference} (${b.service_name}).`;
  if (b.status === "confirmed" && b.scheduled_start) {
    text = `Hello ${b.customer_name}, your booking ${b.reference} (${b.service_name}) is confirmed for ${showValue(b.scheduled_start)}.`;
    if (b.final_amount_npr) text += ` The price is NPR ${b.final_amount_npr}.`;
  }
  return `https://wa.me/977${b.customer_phone}?text=${encodeURIComponent(text)}`;
}

function describeEvent(event) {
  const parts = [];
  if (event.event_type === "status_changed") {
    parts.push(`Status: ${STATUS_LABELS[event.from_status]} → ${STATUS_LABELS[event.to_status]}`);
  }
  for (const [field, change] of Object.entries(event.changes || {})) {
    if (field === "status") continue;
    if (field === "admin_notes") {
      parts.push("Notes updated");
      continue;
    }
    parts.push(`${FIELD_LABELS[field] || field}: ${showValue(change.from)} → ${showValue(change.to)}`);
  }
  return parts;
}

function Row({ label, children }) {
  return (
    <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:gap-4">
      <dt className="w-36 shrink-0 text-sm text-gray-500">{label}</dt>
      <dd className="break-words text-sm text-gray-900">{children}</dd>
    </div>
  );
}

export default function AdminBookingDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [booking, setBooking] = useState(null);
  const [events, setEvents] = useState([]);
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loadError, setLoadError] = useState("");

  function applyPayload(payload) {
    setBooking(payload.booking);
    setEvents(payload.events);
    setForm(toForm(payload.booking));
  }

  useEffect(() => {
    let cancelled = false;
    getJson(`/api/admin/bookings/${id}`)
      .then((payload) => {
        if (!cancelled) applyPayload(payload);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err.status === 401) navigate("/admin/login", { replace: true });
        else if (err.status === 404) setLoadError("Booking not found.");
        else setLoadError("Could not load this booking. Try again.");
      });
    return () => {
      cancelled = true;
    };
  }, [id, navigate]);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setSaved(false);
    setErrors((prev) => {
      if (!prev[name]) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setErrors({});
    try {
      const payload = await patchJson(`/api/admin/bookings/${id}`, {
        status: form.status,
        scheduled_start: form.scheduled_start || null,
        scheduled_end: form.scheduled_end || null,
        final_amount_npr: form.final_amount_npr === "" ? null : form.final_amount_npr,
        admin_notes: form.admin_notes,
      });
      applyPayload(payload);
      setSaved(true);
    } catch (err) {
      if (err.status === 401) {
        navigate("/admin/login", { replace: true });
        return;
      }
      setErrors(err.errors || { _form: "server" });
    } finally {
      setSaving(false);
    }
  }

  if (loadError) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-10 text-center">
        <p className="text-red-600">{loadError}</p>
        <Link to="/admin" className="mt-4 inline-block text-brand-sky underline">
          Back to bookings
        </Link>
      </main>
    );
  }

  if (!booking || !form) {
    return <p className="p-8 text-center text-gray-600">Loading…</p>;
  }

  const statusOptions = [booking.status, ...booking.allowed_next];
  const whatsapp = whatsappLink(booking);

  return (
    <main className="mx-auto max-w-5xl px-4 py-6">
      <Link to="/admin" className="text-sm text-brand-sky underline">
        ← Back to bookings
      </Link>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold text-brand-navy">{booking.reference}</h1>
        <StatusBadge status={booking.status} />
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <section className="rounded-xl border border-gray-200 bg-white p-5">
          <h2 className="font-semibold text-gray-900">Request</h2>
          <dl className="mt-2 divide-y divide-gray-100">
            <Row label="Service">{booking.service_name}</Row>
            <Row label="Customer">{booking.customer_name}</Row>
            <Row label="Phone">
              <span>{booking.customer_phone}</span>
              <span className="ml-3 space-x-3">
                <a href={`tel:${booking.customer_phone}`} className="text-brand-sky underline">
                  Call
                </a>
                {whatsapp && (
                  <a href={whatsapp} target="_blank" rel="noreferrer" className="text-brand-sky underline">
                    WhatsApp
                  </a>
                )}
              </span>
            </Row>
            {booking.customer_email && <Row label="Email">{booking.customer_email}</Row>}
            <Row label="Area">{booking.municipality_name}</Row>
            <Row label="Address">{booking.address_line}</Row>
            {booking.landmark && <Row label="Landmark">{booking.landmark}</Row>}
            <Row label="Requested">
              {booking.requested_date} ({SLOT_LABELS[booking.requested_time_slot]})
            </Row>
            {booking.notes && <Row label="Customer notes">{booking.notes}</Row>}
            <Row label="Received">{formatNepalTime(booking.created_at)}</Row>
          </dl>
        </section>

        <form onSubmit={handleSave} className="rounded-xl border border-gray-200 bg-white p-5">
          <h2 className="font-semibold text-gray-900">Manage</h2>

          {errors._form && (
            <div role="alert" className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {message(errors._form)}
            </div>
          )}
          {saved && (
            <div role="status" className="mt-3 rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">
              Saved.
            </div>
          )}

          <label htmlFor="status" className="mt-4 block text-sm font-medium text-gray-800">
            Status
          </label>
          <select id="status" name="status" value={form.status} onChange={handleChange} className={inputClass}>
            {statusOptions.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
          {errors.status && <p className="mt-1 text-sm text-red-600">{message(errors.status)}</p>}

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="scheduled_start" className="block text-sm font-medium text-gray-800">
                Start (Nepal time)
              </label>
              <input
                id="scheduled_start"
                name="scheduled_start"
                type="datetime-local"
                value={form.scheduled_start}
                onChange={handleChange}
                className={inputClass}
              />
              {errors.scheduled_start && <p className="mt-1 text-sm text-red-600">{message(errors.scheduled_start)}</p>}
            </div>
            <div>
              <label htmlFor="scheduled_end" className="block text-sm font-medium text-gray-800">
                End (Nepal time)
              </label>
              <input
                id="scheduled_end"
                name="scheduled_end"
                type="datetime-local"
                value={form.scheduled_end}
                onChange={handleChange}
                className={inputClass}
              />
              {errors.scheduled_end && <p className="mt-1 text-sm text-red-600">{message(errors.scheduled_end)}</p>}
            </div>
          </div>

          <label htmlFor="final_amount_npr" className="mt-4 block text-sm font-medium text-gray-800">
            Final amount (NPR)
          </label>
          <input
            id="final_amount_npr"
            name="final_amount_npr"
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            value={form.final_amount_npr}
            onChange={handleChange}
            className={inputClass}
          />
          {errors.final_amount_npr && <p className="mt-1 text-sm text-red-600">{message(errors.final_amount_npr)}</p>}

          <label htmlFor="admin_notes" className="mt-4 block text-sm font-medium text-gray-800">
            Internal notes
          </label>
          <textarea
            id="admin_notes"
            name="admin_notes"
            rows={4}
            maxLength={1000}
            value={form.admin_notes}
            onChange={handleChange}
            className={inputClass}
          />
          {errors.admin_notes && <p className="mt-1 text-sm text-red-600">{message(errors.admin_notes)}</p>}

          <button
            type="submit"
            disabled={saving}
            className="mt-5 w-full rounded-md bg-brand-sky px-4 py-2.5 font-semibold text-white hover:bg-brand-navy disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? "Saving…" : "Save changes"}
          </button>
        </form>
      </div>

      <section className="mt-6 rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="font-semibold text-gray-900">History</h2>
        {events.length === 0 ? (
          <p className="mt-2 text-sm text-gray-500">No changes yet.</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {events.map((event) => (
              <li key={event.id} className="border-l-2 border-gray-200 pl-3">
                <div className="text-xs text-gray-500">
                  {formatNepalTime(event.created_at)} · {event.admin_name || "Unknown admin"}
                </div>
                {describeEvent(event).map((line) => (
                  <div key={line} className="text-sm text-gray-800">
                    {line}
                  </div>
                ))}
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}