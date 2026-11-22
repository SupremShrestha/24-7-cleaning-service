import { useTranslation } from "react-i18next";
import { SITE, phoneDigits } from "../siteConfig.js";

const SOCIAL_LABELS = {
  facebook: "Facebook",
  instagram: "Instagram",
  tiktok: "TikTok",
};

function Item({ label, children }) {
  return (
    <div>
      <dt className="text-sm font-medium text-gray-500">{label}</dt>
      <dd className="mt-0.5 text-gray-900">{children}</dd>
    </div>
  );
}

export default function ContactSection() {
  const { t, i18n } = useTranslation();
  const isNepali = i18n.language === "ne";

  const address = isNepali ? SITE.addressNe || SITE.addressEn : SITE.addressEn || SITE.addressNe;
  const hours = isNepali ? SITE.hoursNe || SITE.hoursEn : SITE.hoursEn || SITE.hoursNe;
  const social = Object.entries(SITE.social).filter(([, url]) => url);
  const showMap = SITE.mapEmbedUrl.startsWith("https://www.google.com/maps/");

  const hasDetails =
    SITE.phone || SITE.whatsapp || SITE.email || address || hours || social.length > 0;

  return (
    <section id="contact" className="scroll-mt-20 bg-brand-light">
      <div className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-center text-2xl font-bold text-brand-navy sm:text-3xl">{t("contact.title")}</h2>

        {!hasDetails && !showMap && (
          <p className="mt-3 text-center text-gray-600">{t("contact.placeholder")}</p>
        )}

        {(hasDetails || showMap) && (
          <div className={`mt-10 grid gap-8 ${showMap ? "md:grid-cols-2" : "mx-auto max-w-xl"}`}>
            {hasDetails && (
              <dl className="space-y-4">
                {SITE.phone && (
                  <Item label={t("contact.phone")}>
                    <a href={`tel:+${phoneDigits(SITE.phone)}`} className="text-brand-sky underline">
                      {SITE.phone}
                    </a>
                  </Item>
                )}
                {SITE.whatsapp && (
                  <Item label={t("contact.whatsapp")}>
                    <a
                      href={`https://wa.me/${phoneDigits(SITE.whatsapp)}`}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="text-brand-sky underline"
                    >
                      {SITE.whatsapp}
                    </a>
                  </Item>
                )}
                {SITE.email && (
                  <Item label={t("contact.email")}>
                    <a href={`mailto:${SITE.email}`} className="text-brand-sky underline">
                      {SITE.email}
                    </a>
                  </Item>
                )}
                {address && <Item label={t("contact.address")}>{address}</Item>}
                {hours && <Item label={t("contact.hours")}>{hours}</Item>}
                {social.length > 0 && (
                  <Item label={t("contact.social")}>
                    <span className="flex flex-wrap gap-4">
                      {social.map(([name, url]) => (
                        <a
                          key={name}
                          href={url}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="text-brand-sky underline"
                        >
                          {SOCIAL_LABELS[name] || name}
                        </a>
                      ))}
                    </span>
                  </Item>
                )}
              </dl>
            )}

            {showMap && (
              <iframe
                src={SITE.mapEmbedUrl}
                title={t("contact.mapTitle")}
                className="h-72 w-full rounded-xl border border-gray-200"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            )}
          </div>
        )}
      </div>
    </section>
  );
}