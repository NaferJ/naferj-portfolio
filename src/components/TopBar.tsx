"use client";

import { useSyncExternalStore } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { SocialIcon, type SocialIconName } from "@/components/SocialIcon";
import { SoundToggle } from "@/components/SoundToggle";
import { ThemePill } from "@/components/ThemePill";
import { setPaletteOpen } from "@/lib/palette-store";
import { site } from "@/data/site";

const SOCIALS: { name: SocialIconName; href: string; labelKey: "github" | "linkedin" | "x" | "instagram" }[] = [
  { name: "github", href: site.github, labelKey: "github" },
  { name: "linkedin", href: site.linkedin, labelKey: "linkedin" },
  { name: "x", href: site.twitter, labelKey: "x" },
  { name: "instagram", href: site.instagram, labelKey: "instagram" },
];

function isMacPlatform(): boolean {
  if (typeof navigator === "undefined") return false;
  return /mac|iphone|ipad/i.test(`${navigator.platform ?? ""} ${navigator.userAgent}`);
}

function subscribeNever(): () => void {
  return () => {};
}

export function TopBar() {
  const t = useTranslations("nav");
  const tSocial = useTranslations("social");
  const tA11y = useTranslations("a11y");
  const locale = useLocale();
  const pathname = usePathname();
  const otherLocale = locale === "en" ? "es" : "en";
  const isMac = useSyncExternalStore(subscribeNever, isMacPlatform, () => false);

  return (
    <header className="topbar relative z-10">
      <div className="mx-auto flex h-14 max-w-[680px] items-center justify-between px-5 sm:h-16 sm:px-6">
        <Link href="/" data-no-preview className="text-[15px] font-semibold tracking-tight text-fg">
          NaferJ
        </Link>
        <div className="flex items-center gap-1 sm:gap-1.5">
          <div className="mr-1 hidden items-center gap-0.5 sm:flex">
            {SOCIALS.map((social) => (
              <a
                key={social.name}
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${tSocial(social.labelKey)} ${tA11y("opensInNewTab")}`}
                className="social-hit group flex size-8 items-center justify-center rounded-full text-muted transition-colors hover:text-fg"
              >
                <SocialIcon name={social.name} label={tSocial(social.labelKey)} className="size-[18px]" />
              </a>
            ))}
          </div>
          <span aria-hidden="true" className="mx-1 hidden h-4 w-px bg-line sm:block" />
          <button
            type="button"
            data-sound="none"
            aria-label={t("commandPalette")}
            onClick={() => setPaletteOpen(true)}
            className="kbd-pill mr-1 hidden items-center gap-1 rounded-full border border-line bg-surface px-2.5 py-1 font-mono text-[11px] text-muted transition-colors hover:border-faint hover:text-fg sm:inline-flex"
          >
            {isMac ? "⌘K" : "Ctrl K"}
          </button>
          <Link
            href={pathname}
            locale={otherLocale}
            hrefLang={otherLocale}
            data-no-preview
            className="text-link mr-1 text-[13px] text-muted sm:mr-2"
            aria-label={t("switchLanguage")}
          >
            {otherLocale}
          </Link>
          <SoundToggle />
          <ThemePill />
        </div>
      </div>
    </header>
  );
}
