import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { SiteShell } from "@/components/SiteShell";

export default function NotFound() {
  const t = useTranslations("notFound");

  return (
    <SiteShell sky="sub">
      <div className="pt-10 sm:pt-12" data-reveal>
        <h1 className="text-[26px] font-semibold tracking-tight text-fg">{t("title")}</h1>
        <p className="mt-3 max-w-[46ch] text-[15px] leading-7 text-muted">{t("description")}</p>
        <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[14px]">
          <Link href="/" className="text-link font-medium text-fg">
            {t("backToOverview")}
          </Link>
          <Link href="/writing" className="text-link text-muted">
            {t("readWriting")}
          </Link>
        </div>
      </div>
    </SiteShell>
  );
}
