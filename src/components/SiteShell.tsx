import type { ReactNode } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { AsciiSky } from "@/components/AsciiSky";
import { CommandPalette } from "@/components/CommandPalette";
import { LinkPreviewLayer } from "@/components/LinkPreviewLayer";
import { ScrollReveal } from "@/components/ScrollReveal";
import { SkyToggle } from "@/components/SkyToggle";
import { SocialIcon } from "@/components/SocialIcon";
import { SoundEffects } from "@/components/SoundEffects";
import { TopBar } from "@/components/TopBar";
import { site } from "@/data/site";

export async function SiteShell({ children, sky = "home" }: { readonly children: ReactNode; readonly sky?: "home" | "sub" }) {
  const tSky = await getTranslations("sky");
  const tFooter = await getTranslations("footer");
  const tA11y = await getTranslations("a11y");
  const locale = await getLocale();
  const year = new Date().getFullYear();
  const buildDate = new Intl.DateTimeFormat(locale === "es" ? "es-ES" : "en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date());
  const isHome = sky === "home";

  return (
    <div className={`relative flex min-h-dvh flex-col ${isHome ? "pt-[292px]" : "pt-[176px]"}`}>
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 ${isHome ? "sky-mask-home h-[690px]" : "sky-mask-sub h-[360px]"}`}
      >
        <div className="sky-placeholder absolute inset-0" />
        <AsciiSky imageSrc="/hero/sky.jpg" focusX={0.6} focusY={0.26} zoom={1.07} />
      </div>

      <TopBar />

      <main id="main-content" tabIndex={-1} className="relative z-10 mx-auto w-full max-w-[680px] flex-1 px-5 pb-16 outline-none sm:px-6">
        {children}
      </main>

      <footer className="relative z-10 mt-auto border-t border-line">
        <div aria-hidden="true" className="footer-sky relative h-[150px] overflow-hidden">
          <div className="footer-sky-band absolute inset-0">
            <AsciiSky imageSrc="/hero/sky.jpg" focusX={0.2} focusY={0.62} zoom={1} driftScale={0.4} />
          </div>
        </div>
        <div className="mx-auto flex max-w-[680px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-5 text-[13px] text-muted sm:px-6">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>© {year} {site.name}</span>
            <span aria-hidden="true">·</span>
            <a href={`mailto:${site.email}`} className="text-link inline-flex items-center gap-1.5">
              <SocialIcon name="mail" className="size-3.5" />
              {tFooter("email")}
            </a>
            <span aria-hidden="true">·</span>
            <a
              href={site.coffee}
              target="_blank"
              rel="noopener noreferrer"
              className="text-link inline-flex items-center gap-1.5"
            >
              <SocialIcon name="kofi" className="size-3.5" />
              {tFooter("kofi")}
              <span className="sr-only"> {tA11y("opensInNewTab")}</span>
            </a>
            <span aria-hidden="true">·</span>
            <a
              href={`${site.github}/naferj-portfolio`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-link inline-flex items-center gap-1.5"
            >
              <SocialIcon name="github" className="size-3.5" />
              {tFooter("source")}
              <span className="sr-only"> {tA11y("opensInNewTab")}</span>
            </a>
            <span aria-hidden="true">·</span>
            <span className="text-faint">{tFooter("lastUpdated", { date: buildDate })}</span>
          </p>
          <p className="flex items-center gap-2 text-faint">
            <span>{tSky("credit")}</span>
            <span aria-hidden="true">·</span>
            <SkyToggle />
          </p>
        </div>
      </footer>

      <SoundEffects />
      <ScrollReveal />
      <LinkPreviewLayer />
      <CommandPalette />
    </div>
  );
}
