import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { getJson } from "../api.js";

export default function ServicesSection() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === "ne" ? "ne" : "en";

  const [services, setServices] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getJson("/api/services")
      .then((data) => {
        if (!cancelled) setServices(data);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section id="services" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16">
      <h2 className="text-center text-2xl font-bold text-brand-navy sm:text-3xl">{t("services.title")}</h2>
      <p className="mx-auto mt-3 max-w-2xl text-center text-gray-600">{t("services.subtitle")}</p>

      {failed && <p className="mt-10 text-center text-gray-600">{t("services.loadError")}</p>}
      {!failed && !services && <p className="mt-10 text-center text-gray-500">{t("book.loading")}</p>}

      {services && (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((s) => (
            <div key={s.slug} className="flex flex-col rounded-xl border border-gray-200 p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-brand-navy">{s[`name_${lang}`]}</h3>
              <p className="mt-2 flex-1 text-gray-600">{s[`description_${lang}`]}</p>
              {s.starting_price_npr != null && (
                <p className="mt-3 text-sm font-semibold text-brand-teal">
                  {t("services.from", { price: s.starting_price_npr.toLocaleString("en-IN") })}
                </p>
              )}
              <Link
                to={`/book?service=${encodeURIComponent(s.slug)}`}
                className="mt-4 inline-block rounded-md border border-brand-sky px-4 py-2 text-center text-sm font-semibold text-brand-sky hover:bg-brand-sky hover:text-white"
              >
                {t("services.book")}
              </Link>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}