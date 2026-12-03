import Image from "next/image";
import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { SocialIcon, type SocialIconName } from "@/components/SocialIcon";
import { CopyEmailButton } from "@/components/CopyEmail";
import { site } from "@/data/site";

function ContactLink({
  href,
  icon,
  external,
  children,
}: {
  readonly href: string;
  readonly icon: SocialIconName;
  readonly external: boolean;
  readonly children: ReactNode;
}) {
  const t = useTranslations("a11y");
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className="group text-link inline-flex items-baseline gap-1 whitespace-nowrap"
    >
      <SocialIcon name={icon} className="size-[0.95em] self-center" />
      {children}
      {external ? <span className="sr-only"> {t("opensInNewTab")}</span> : null}
    </a>
  );
}

function renderGithubContact(chunks: ReactNode) {
  return <ContactLink href={site.github} icon="github" external>{chunks}</ContactLink>;
}

function renderXContact(chunks: ReactNode) {
  return <ContactLink href={site.twitter} icon="x" external>{chunks}</ContactLink>;
}

function renderInstagramContact(chunks: ReactNode) {
  return <ContactLink href={site.instagram} icon="instagram" external>{chunks}</ContactLink>;
}

function renderLinkedinContact(chunks: ReactNode) {
  return <ContactLink href={site.linkedin} icon="linkedin" external>{chunks}</ContactLink>;
}

function renderEmailContact(chunks: ReactNode) {
  return (
    <>
      <ContactLink href={`mailto:${site.email}`} icon="mail" external={false}>{chunks}</ContactLink>
      <CopyEmailButton />
    </>
  );
}

export function Hero() {
  const t = useTranslations("hero");
  const tA11y = useTranslations("a11y");

  return (
    <header>
      <div className="hero-in flex items-center gap-3.5">
        <Image
          src={site.avatar}
          alt=""
          width={44}
          height={44}
          priority
          className="size-11 rounded-full object-cover ring-1 ring-line"
        />
        <div className="min-w-0">
          <h1 className="text-[17px] font-semibold tracking-tight text-fg">{site.name}</h1>
          <p className="text-[13px] text-muted">{t("role")}</p>
        </div>
      </div>

      <p className="hero-in mt-6 text-[17px] leading-7 text-muted" style={{ animationDelay: "140ms" }}>
        {t("intro")}
      </p>

      <p className="hero-in mt-3 text-[17px] leading-7 text-muted" style={{ animationDelay: "240ms" }}>
        {t("currentWorkPrefix")}{" "}
        <a
          data-preview
          href={site.currentWork.href}
          target="_blank"
          rel="noopener noreferrer"
          className="text-link inline-flex items-baseline gap-1.5 font-medium text-fg"
        >
          <Image
            src={site.currentWork.image}
            alt=""
            width={16}
            height={16}
            className="inline-block size-4 shrink-0 rounded-[4px] object-contain"
          />
          {site.currentWork.name}
          <span className="sr-only"> {tA11y("opensInNewTab")}</span>
        </a>{" "}
        {t("currentWorkDescription")}
      </p>

      <p className="hero-in mt-3 text-[15px] leading-7 text-muted" style={{ animationDelay: "340ms" }}>
        {t.rich("contact", {
          github: renderGithubContact,
          x: renderXContact,
          instagram: renderInstagramContact,
          linkedin: renderLinkedinContact,
          email: renderEmailContact,
        })}
      </p>
    </header>
  );
}
