"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { ThemeMenu } from "@/components/ThemeMenu";

export function TopBar() {
  const t = useTranslations("nav");
  const locale = useLocale();
  const pathname = usePathname();
  const otherLocale = locale === "en" ? "es" : "en";

  return (
    <header className="topbar relative z-10">
      <div className="mx-auto flex h-14 max-w-[680px] items-center justify-between px-5 sm:h-16 sm:px-6">
        <Link href="/" className="text-[15px] font-semibold tracking-tight text-fg">
          NaferJ
        </Link>
        <div className="flex items-center gap-5 sm:gap-6">
          <Link
            href={pathname}
            locale={otherLocale}
            hrefLang={otherLocale}
            className="text-link text-[13px] text-muted"
            aria-label={t("switchLanguage")}
          >
            {otherLocale}
          </Link>
          <ThemeMenu />
        </div>
      </div>
    </header>
  );
}
