import type { Viewport } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { headers } from "next/headers";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Link } from "@/i18n/navigation";
import { SiteShell } from "@/components/SiteShell";
import { routing } from "@/i18n/routing";
import { geist, geistMono } from "@/lib/fonts";

export const viewport: Viewport = {
  themeColor: "#09080d",
};

const THEME_SCRIPT = `(function(){try{var c=localStorage.getItem("naferj-theme");var t=c==="light"||c==="dark"?c:(window.matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");var d=document.documentElement;d.dataset.theme=t;d.classList.add("js");var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content",t==="light"?"#fdfcfb":"#09080d");}catch(e){document.documentElement.dataset.theme="dark";document.documentElement.classList.add("js");}})()`;

export default async function NotFound() {
  const headersList = await headers();
  const headerLocale = headersList.get("x-next-intl-locale");
  const isValidLocale = headerLocale !== null && routing.locales.includes(headerLocale as "en" | "es");
  const locale = isValidLocale ? headerLocale : routing.defaultLocale;
  setRequestLocale(locale);
  const messages = await getMessages();
  const t = await getTranslations("notFound");
  const tA11y = await getTranslations("a11y");

  return (
    <html lang={locale} className={`${geist.variable} ${geistMono.variable}`} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <NextIntlClientProvider locale={locale} messages={messages}>
          <a href="#main-content" className="skip-link">
            {tA11y("skipToContent")}
          </a>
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
        </NextIntlClientProvider>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
