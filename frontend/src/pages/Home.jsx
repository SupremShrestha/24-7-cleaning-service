import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import ServicesSection from "../components/ServicesSection.jsx";
import ContactSection from "../components/ContactSection.jsx";
import usePageMeta from "../usePageMeta.js";
import { SITE, phoneDigits } from "../siteConfig.js";

const steps = [
  { n: 1, title: "how.step1Title", text: "how.step1Text" },
  { n: 2, title: "how.step2Title", text: "how.step2Text" },
  { n: 3, title: "how.step3Title", text: "how.step3Text" },
];

export default function Home() {
  const { t } = useTranslation();
  usePageMeta(t("meta.homeTitle"), t("meta.homeDescription"));

  return (
    <main>
      <section className="bg-brand-light">
        <div className="mx-auto max-w-6xl px-4 py-16 text-center sm:py-24">
          <h1 className="mx-auto max-w-3xl text-3xl font-bold leading-tight text-brand-navy sm:text-5xl">
            {t("hero.title")}
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-gray-600 sm:text-lg">
            {t("hero.subtitle")}
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              to="/book"
              className="rounded-md bg-brand-sky px-6 py-3 font-semibold text-white hover:bg-brand-navy"
            >
              {t("hero.cta")}
            </Link>
            {SITE.phone && (
              <a
                href={`tel:+${phoneDigits(SITE.phone)}`}
                className="rounded-md border border-brand-navy px-6 py-3 font-semibold text-brand-navy hover:bg-brand-navy hover:text-white"
              >
                {t("hero.call", { phone: SITE.phone })}
              </a>
            )}
          </div>
        </div>
      </section>

      <ServicesSection />

      <section id="how" className="scroll-mt-20 bg-brand-light">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="text-center text-2xl font-bold text-brand-navy sm:text-3xl">
            {t("how.title")}
          </h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {steps.map((s) => (
              <div key={s.n} className="rounded-xl border border-gray-200 bg-white p-6 text-center shadow-sm">
                <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-brand-teal font-bold text-white">
                  {s.n}
                </div>
                <h3 className="mt-4 text-lg font-semibold text-brand-navy">{t(s.title)}</h3>
                <p className="mt-2 text-gray-600">{t(s.text)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <ContactSection />
    </main>
  );
}