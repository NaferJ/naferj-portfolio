import type { Metadata } from "next";
import { getSiteUrl, site } from "@/data/site";
import { routing } from "@/i18n/routing";

// Builds canonical + en/es language alternates for a locale-relative path
// such as "/projects" or "/writing/some-post". Returns undefined without a
// production URL so local metadata stays relative.
export function pageAlternates(locale: string, path: string): Metadata["alternates"] {
  const siteUrl = getSiteUrl();
  if (!siteUrl) return undefined;
  const languages: Record<string, string> = {};
  for (const lang of routing.locales) {
    languages[lang] = new URL(`/${lang}${path}`, siteUrl).href;
  }
  return {
    canonical: new URL(`/${locale}${path}`, siteUrl).href,
    languages,
  };
}

export function twitterHandle(): string | undefined {
  try {
    return site.twitter ? new URL(site.twitter).pathname.replace(/\//g, "") : undefined;
  } catch {
    return undefined;
  }
}
