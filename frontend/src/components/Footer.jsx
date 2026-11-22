import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { SITE, phoneDigits } from "../siteConfig.js";

const SOCIAL_LABELS = {
  facebook: "Facebook",
  instagram: "Instagram",
  tiktok: "TikTok",
};

export default function Footer() {
  const { t } = useTranslation();
  const social = Object.entries(SITE.social).filter(([, url]) => url);

  return (
    <footer className="bg-brand-navy text-white/80">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-3">
        <div>
          <p className="font-bold text-white">{t("brand")}</p>
          <p className="mt-2 text-sm">{t("footer.tagline")}</p>
        </div>

        <div>
          <p className="font-semibold text-white">{t("footer.links")}</p>
          <ul className="mt-2 space-y-1 text-sm">
            <li><a href="/#services" className="hover:text-white">{t("nav.services")}</a></li>
            <li><a href="/#how" className="hover:text-white">{t("nav.how")}</a></li>
            <li><a href="/#contact" className="hover:text-white">{t("nav.contact")}</a></li>
            <li><Link to="/book" className="hover:text-white">{t("nav.book")}</Link></li>
          </ul>
        </div>

        <div>
          <p className="font-semibold text-white">{t("footer.contactUs")}</p>
          <ul className="mt-2 space-y-1 text-sm">
            {SITE.phone && (
              <li>
                <a href={`tel:+${phoneDigits(SITE.phone)}`} className="hover:text-white">{SITE.phone}</a>
              </li>
            )}
            {SITE.email && (
              <li>
                <a href={`mailto:${SITE.email}`} className="hover:text-white">{SITE.email}</a>
              </li>
            )}
            {social.map(([name, url]) => (
              <li key={name}>
                <a href={url} target="_blank" rel="noreferrer noopener" className="hover:text-white">
                  {SOCIAL_LABELS[name] || name}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 py-4 text-center text-sm">
        © {new Date().getFullYear()} {t("brand")}. {t("footer.rights")}
      </div>
    </footer>
  );
}