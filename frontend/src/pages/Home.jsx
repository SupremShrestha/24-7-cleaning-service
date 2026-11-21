import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

const steps = [
  { n: 1, title: "how.step1Title", text: "how.step1Text" },
  { n: 2, title: "how.step2Title", text: "how.step2Text" },
  { n: 3, title: "how.step3Title", text: "how.step3Text" },
];

export default function Home() {
  const { t } = useTranslation();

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
          <Link
            to="/book"
            className="mt-8 inline-block rounded-md bg-brand-sky px-6 py-3 font-semibold text-white hover:bg-brand-navy"
          >
            {t("hero.cta")}
          </Link>
        </div>
      </section>

      <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16">
        <h2 className="text-center text-2xl font-bold text-brand-navy sm:text-3xl">
          {t("how.title")}
        </h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {steps.map((s) => (
            <div key={s.n} className="rounded-xl border border-gray-200 p-6 text-center shadow-sm">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-brand-teal font-bold text-white">
                {s.n}
              </div>
              <h3 className="mt-4 text-lg font-semibold text-brand-navy">{t(s.title)}</h3>
              <p className="mt-2 text-gray-600">{t(s.text)}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="contact" className="scroll-mt-20 bg-brand-light">
        <div className="mx-auto max-w-6xl px-4 py-16 text-center">
          <h2 className="text-2xl font-bold text-brand-navy sm:text-3xl">{t("contact.title")}</h2>
          <p className="mt-3 text-gray-600">{t("contact.placeholder")}</p>
        </div>
      </section>
    </main>
  );
}