import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Turnstile from "../components/Turnstile.jsx";
import usePageMeta from "../usePageMeta.js";
import { getJson, postJson } from "../api.js";

const TIME_SLOTS = ["morning", "afternoon", "evening"];

const REQUIRED_FIELDS = [
  "service_slug",
  "customer_name",
  "customer_phone",
  "municipality",
  "address_line",
  "requested_date",
  "requested_time_slot",
];

const EMPTY_FORM = {
  service_slug: "",
  customer_name: "",
  customer_phone: "",
  customer_email: "",
  municipality: "",
  address_line: "",
  landmark: "",
  requested_date: "",
  requested_time_slot: "",
  notes: "",
  website: "", // honeypot: must stay empty
};

const inputClass =
  "mt-1 w-full rounded-md border border-gray-300 px-3 py-2 focus:border-brand-sky focus:outline-none focus:ring-1 focus:ring-brand-sky";

function todayLocal() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function Field({ label, htmlFor, optional, error, children }) {
  const { t } = useTranslation();
  return (
    <div>
      <label htmlFor={htmlFor} className="block text-sm font-medium text-gray-800">
        {label}
        {optional && <span className="ml-1 font-normal text-gray-500">{t("book.optional")}</span>}
      </label>
      {children}
      {error && <p className="mt-1 text-sm text-red-600">{t(`errors.${error}`)}</p>}
    </div>
  );
}

export default function Book() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === "ne" ? "ne" : "en";
  const [searchParams] = useSearchParams();
  const wantedService = searchParams.get("service");

  usePageMeta(t("meta.bookTitle"), t("meta.bookDescription"));

  const [services, setServices] = useState([]);
  const [areas, setAreas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);

  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [token, setToken] = useState("");
  const [turnstileKey, setTurnstileKey] = useState(0);
  const [submitted, setSubmitted] = useState(null); // { reference, phone }

  useEffect(() => {
    let cancelled = false;
    Promise.all([getJson("/api/services"), getJson("/api/municipalities")])
      .then(([s, m]) => {
        if (cancelled) return;
        setServices(s);
        setAreas(m);
        // Preselect the service when arriving from a "Book this service" button
        if (wantedService && s.some((service) => service.slug === wantedService)) {
          setForm((f) => ({ ...f, service_slug: wantedService }));
        }
      })
      .catch(() => {
        if (!cancelled) setLoadFailed(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [wantedService]);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((prev) => {
      if (!prev[name]) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();

    const clientErrors = {};
    for (const field of REQUIRED_FIELDS) {
      if (!form[field].trim()) clientErrors[field] = "required";
    }
    if (!token) clientErrors._form = "captcha_required";
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      return;
    }

    setSubmitting(true);
    setErrors({});
    try {
      const result = await postJson("/api/bookings", { ...form, turnstile_token: token });
      setSubmitted({ reference: result.reference, phone: form.customer_phone.trim() });
    } catch (err) {
      setErrors(err.errors || { _form: "server" });
      // Turnstile tokens are single-use, so get a fresh one
      setToken("");
      setTurnstileKey((k) => k + 1);
    } finally {
      setSubmitting(false);
    }
  }

  function startAnother() {
    setForm(EMPTY_FORM);
    setErrors({});
    setToken("");
    setTurnstileKey((k) => k + 1);
    setSubmitted(null);
  }

  if (submitted) {
    return (
      <main className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-brand-navy sm:text-3xl">{t("book.successTitle")}</h1>
        <p className="mt-6 text-sm text-gray-600">{t("book.successRef")}</p>
        <p className="mt-1 text-3xl font-bold tracking-wider text-brand-teal">{submitted.reference}</p>
        <p className="mt-6 text-gray-700">{t("book.successText", { phone: submitted.phone })}</p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link to="/" className="rounded-md bg-brand-sky px-5 py-2.5 font-semibold text-white hover:bg-brand-navy">
            {t("book.backHome")}
          </Link>
          <button
            type="button"
            onClick={startAnother}
            className="rounded-md border border-gray-300 px-5 py-2.5 font-medium text-gray-700 hover:bg-gray-50"
          >
            {t("book.another")}
          </button>
        </div>
      </main>
    );
  }

  if (loading) {
    return <main className="mx-auto max-w-xl px-4 py-16 text-center text-gray-600">{t("book.loading")}</main>;
  }

  if (loadFailed) {
    return <main className="mx-auto max-w-xl px-4 py-16 text-center text-red-600">{t("book.loadError")}</main>;
  }

  const hasFieldErrors = Object.keys(errors).some((k) => k !== "_form");

  return (
    <main className="mx-auto max-w-2xl px-4 py-10 sm:py-14">
      <h1 className="text-2xl font-bold text-brand-navy sm:text-3xl">{t("book.title")}</h1>
      <p className="mt-2 text-gray-600">{t("book.intro")}</p>

      {(errors._form || hasFieldErrors) && (
        <div role="alert" className="mt-6 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errors._form ? t(`errors.${errors._form}`) : t("book.fixErrors")}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
        <Field label={t("book.service")} htmlFor="service_slug" error={errors.service_slug}>
          <select id="service_slug" name="service_slug" value={form.service_slug} onChange={handleChange} className={inputClass}>
            <option value="">{t("book.selectService")}</option>
            {services.map((s) => (
              <option key={s.slug} value={s.slug}>
                {s[`name_${lang}`]}
              </option>
            ))}
          </select>
        </Field>

        <Field label={t("book.name")} htmlFor="customer_name" error={errors.customer_name}>
          <input id="customer_name" name="customer_name" type="text" autoComplete="name" maxLength={100} value={form.customer_name} onChange={handleChange} className={inputClass} />
        </Field>

        <Field label={t("book.phone")} htmlFor="customer_phone" error={errors.customer_phone}>
          <input id="customer_phone" name="customer_phone" type="tel" autoComplete="tel" placeholder={t("book.phoneHelp")} maxLength={20} value={form.customer_phone} onChange={handleChange} className={inputClass} />
        </Field>

        <Field label={t("book.email")} htmlFor="customer_email" optional error={errors.customer_email}>
          <input id="customer_email" name="customer_email" type="email" autoComplete="email" maxLength={120} value={form.customer_email} onChange={handleChange} className={inputClass} />
        </Field>

        <Field label={t("book.municipality")} htmlFor="municipality" error={errors.municipality}>
          <select id="municipality" name="municipality" value={form.municipality} onChange={handleChange} className={inputClass}>
            <option value="">{t("book.selectMunicipality")}</option>
            {areas.map((a) => (
              <option key={a.slug} value={a.slug}>
                {a[`name_${lang}`]}
              </option>
            ))}
          </select>
        </Field>

        <Field label={t("book.address")} htmlFor="address_line" error={errors.address_line}>
          <input id="address_line" name="address_line" type="text" autoComplete="street-address" maxLength={200} value={form.address_line} onChange={handleChange} className={inputClass} />
        </Field>

        <Field label={t("book.landmark")} htmlFor="landmark" optional error={errors.landmark}>
          <input id="landmark" name="landmark" type="text" maxLength={120} value={form.landmark} onChange={handleChange} className={inputClass} />
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={t("book.date")} htmlFor="requested_date" error={errors.requested_date}>
            <input id="requested_date" name="requested_date" type="date" min={todayLocal()} value={form.requested_date} onChange={handleChange} className={inputClass} />
          </Field>

          <Field label={t("book.timeSlot")} htmlFor="requested_time_slot" error={errors.requested_time_slot}>
            <select id="requested_time_slot" name="requested_time_slot" value={form.requested_time_slot} onChange={handleChange} className={inputClass}>
              <option value="">{t("book.selectTime")}</option>
              {TIME_SLOTS.map((slot) => (
                <option key={slot} value={slot}>
                  {t(`timeSlots.${slot}`)}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Field label={t("book.notes")} htmlFor="notes" optional error={errors.notes}>
          <textarea id="notes" name="notes" rows={4} maxLength={500} value={form.notes} onChange={handleChange} className={inputClass} />
        </Field>

        {/* Honeypot: hidden from people, tempting to bots */}
        <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", height: 0, overflow: "hidden" }}>
          <label htmlFor="website">Website</label>
          <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" value={form.website} onChange={handleChange} />
        </div>

        <Turnstile key={turnstileKey} onToken={setToken} />

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-md bg-brand-sky px-6 py-3 font-semibold text-white hover:bg-brand-navy disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? t("book.submitting") : t("book.submit")}
        </button>
      </form>
    </main>
  );
}