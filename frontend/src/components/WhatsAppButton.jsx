import { useTranslation } from "react-i18next";
import { SITE, phoneDigits } from "../siteConfig.js";

export default function WhatsAppButton() {
  const { t } = useTranslation();
  if (!SITE.whatsapp) return null;

  return (
    <a
      href={`https://wa.me/${phoneDigits(SITE.whatsapp)}`}
      target="_blank"
      rel="noreferrer noopener"
      aria-label={t("contact.chatWhatsapp")}
      className="fixed bottom-4 right-4 z-20 flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-3 text-sm font-semibold text-white shadow-lg hover:brightness-95"
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
        <path d="M12 3C7.03 3 3 6.69 3 11.25c0 2.1.9 4 2.4 5.5L4.5 21l4.5-1.8c.9.3 1.9.45 3 .45 4.97 0 9-3.69 9-8.25S16.97 3 12 3z" />
      </svg>
      WhatsApp
    </a>
  );
}