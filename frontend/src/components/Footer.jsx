import { useTranslation } from "react-i18next";

export default function Footer() {
  const { t } = useTranslation();
  return (
    <footer className="bg-brand-navy py-6 text-center text-sm text-white/80">
      © {new Date().getFullYear()} {t("brand")}. {t("footer.rights")}
    </footer>
  );
}