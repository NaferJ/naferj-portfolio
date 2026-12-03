import type { Metadata, Viewport } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { getDescription, getSiteUrl, site } from "@/data/site";
import { geist, geistMono } from "@/lib/fonts";
import { pageAlternates, twitterHandle } from "@/lib/seo";
import { routing } from "@/i18n/routing";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export const viewport: Viewport = {
  themeColor: "#09080d",
};

const THEME_SCRIPT = `(function(){try{var c=localStorage.getItem("naferj-theme");var t=c==="light"||c==="dark"?c:(window.matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");var d=document.documentElement;d.dataset.theme=t;d.classList.add("js");var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content",t==="light"?"#fdfcfb":"#09080d");}catch(e){document.documentElement.dataset.theme="dark";document.documentElement.classList.add("js");}})()`;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations("hero");
  const description = getDescription(locale);
  const siteUrl = getSiteUrl();
  const handle = twitterHandle();
  const title = `${site.name} · ${t("role")}`;
  return {
    metadataBase: siteUrl ?? new URL("http://localhost:3000"),
    title: { default: title, template: `%s · ${site.name}` },
    description,
    authors: [{ name: site.name }],
    robots: { index: site.indexable, follow: site.indexable },
    alternates: pageAlternates(locale, ""),
    openGraph: {
      type: "website",
      siteName: site.name,
      title,
      description,
      locale: locale === "es" ? "es_ES" : "en_US",
      url: siteUrl ? new URL(`/${locale}`, siteUrl).href : undefined,
    },
    twitter: {
      card: "summary_large_image",
      site: handle ? `@${handle}` : undefined,
      creator: handle ? `@${handle}` : undefined,
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: Readonly<{ children: React.ReactNode; params: Promise<{ locale: string }> }>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const messages = await getMessages();
  const siteUrl = getSiteUrl();
  const t = await getTranslations("hero");
  const tA11y = await getTranslations("a11y");
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: site.name,
    url: siteUrl ? siteUrl.href : undefined,
    image: siteUrl ? new URL(site.avatar, siteUrl).href : undefined,
    jobTitle: t("role"),
    description: getDescription(locale),
    sameAs: [site.github, site.linkedin, site.twitter, site.instagram, site.coffee].filter(Boolean),
  };

  return (
    <html lang={locale} className={`${geist.variable} ${geistMono.variable}`} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <NextIntlClientProvider messages={messages}>
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
          <a href="#main-content" className="skip-link">
            {tA11y("skipToContent")}
          </a>
          {children}
        </NextIntlClientProvider>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
