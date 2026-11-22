import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

export default function Header() {
  const { t, i18n } = useTranslation();
  const isNepali = i18n.language === "ne";

  function toggleLanguage() {
    i18n.changeLanguage(isNepali ? "en" : "ne");
  }

  return (
    <header className="sticky top-0 z-10 border-b border-gray-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <Link to="/" className="max-w-[10rem] text-sm font-bold leading-tight text-brand-navy sm:max-w-xs sm:text-base">
          {t("brand")}
        </Link>

        <nav className="hidden items-center gap-6 text-sm font-medium text-gray-700 md:flex">
          <Link to="/" className="hover:text-brand-sky">{t("nav.home")}</Link>
          <a href="/#services" className="hover:text-brand-sky">{t("nav.services")}</a>
          <a href="/#how" className="hover:text-brand-sky">{t("nav.how")}</a>
          <a href="/#contact" className="hover:text-brand-sky">{t("nav.contact")}</a>
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleLanguage}
            className="rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
            aria-label="Switch language"
          >
            {isNepali ? "EN" : "नेपाली"}
          </button>
          <Link
            to="/book"
            className="rounded-md bg-brand-sky px-4 py-1.5 text-sm font-semibold text-white hover:bg-brand-navy"
          >
            {t("nav.book")}
          </Link>
        </div>
      </div>

      {/* Phone-sized navigation row */}
      <nav className="flex justify-center gap-5 border-t border-gray-100 py-2 text-sm font-medium text-gray-700 md:hidden">
        <a href="/#services" className="hover:text-brand-sky">{t("nav.services")}</a>
        <a href="/#how" className="hover:text-brand-sky">{t("nav.how")}</a>
        <a href="/#contact" className="hover:text-brand-sky">{t("nav.contact")}</a>
      </nav>
    </header>
  );
}