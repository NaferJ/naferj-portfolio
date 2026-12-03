"use client";

import { useId, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { BrandIcon } from "@/components/BrandIcon";
import { Link } from "@/i18n/navigation";
import { getExperience, type Experience } from "@/data/experience";
import { getProject, projects } from "@/data/projects";

function domainOf(href: string): string {
  try {
    return new URL(href).hostname.replace(/^www\./, "");
  } catch {
    return href;
  }
}

function ProjectCard({ slug }: { slug: string }) {
  const t = useTranslations("projectCopy");
  const tExperience = useTranslations("experience");
  const tA11y = useTranslations("a11y");
  const project = getProject(slug) ?? projects.find((entry) => entry.slug === slug);
  if (!project) return null;
  const name = t.has(`${slug}.name`) ? t(`${slug}.name`) : project.slug;
  const description = t.has(`${slug}.description`) ? t(`${slug}.description`) : project.type;

  return (
    <li className="exp-project rounded-xl border border-line bg-surface p-3.5">
      <div className="flex items-center gap-2.5">
        {project.icon ? (
          <Image
            src={project.icon}
            alt=""
            width={20}
            height={20}
            className="size-5 shrink-0 rounded-[5px] object-contain"
          />
        ) : null}
        <span className="min-w-0 truncate text-[14px] font-medium text-fg">{name}</span>
      </div>
      <p className="mt-1.5 line-clamp-2 text-[13px] leading-5 text-muted">{description}</p>
      {project.stack.length > 0 ? (
        <ul className="mt-2.5 flex flex-wrap gap-1" aria-label="Stack">
          {project.stack.slice(0, 4).map((tech) => (
            <li key={tech} className="chip">
              {tech}
            </li>
          ))}
        </ul>
      ) : null}
      <div className="mt-3 flex items-center gap-4 text-[12.5px]">
        {project.href ? (
          <a
            href={project.href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-link inline-flex items-center gap-1 font-medium text-fg"
          >
            {tExperience("visit")}
            <BrandIcon name="arrowUpRight" className="size-3" />
            <span className="sr-only"> {tA11y("opensInNewTab")}</span>
          </a>
        ) : null}
        <Link href={`/projects#${slug}`} className="text-link text-muted">
          {tExperience("caseStudy")}
        </Link>
      </div>
    </li>
  );
}

function ExperienceEntry({ entry, defaultOpen }: { entry: Experience; defaultOpen: boolean }) {
  const t = useTranslations("experience");
  const tA11y = useTranslations("a11y");
  const baseId = useId();
  const buttonId = `${baseId}-button`;
  const panelId = `${baseId}-panel`;
  const [open, setOpen] = useState(defaultOpen);
  const projectSlugs = entry.projects ?? [];

  return (
    <li className="exp-item">
      <button
        type="button"
        id={buttonId}
        aria-expanded={open}
        aria-controls={panelId}
        data-sound="pop"
        onClick={() => setOpen((value) => !value)}
        className="exp-row group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left outline-none transition-colors hover:bg-surface focus-visible:bg-surface"
      >
        <Image
          src={entry.logo}
          alt=""
          width={28}
          height={28}
          className="size-7 shrink-0 rounded-lg object-contain ring-1 ring-line"
        />
        <span className="min-w-0 flex-1">
          <span className="flex min-w-0 items-center gap-2">
            <span className="min-w-0 truncate text-[15px] font-medium text-fg">{entry.company}</span>
            {entry.current ? (
              <span className="pill exp-now shrink-0">
                <span className="exp-now-dot" aria-hidden="true" />
                {t("now")}
              </span>
            ) : null}
          </span>
          <span className="mt-0.5 block truncate text-[13px] text-muted">{entry.roles[0]?.role}</span>
        </span>
        <span className="shrink-0 font-mono text-[12px] text-faint">{entry.period}</span>
        <BrandIcon
          name="chevronDown"
          className={`size-4 shrink-0 text-faint transition-transform duration-300 ${open ? "rotate-180" : ""}`}
        />
      </button>

      <div
        id={panelId}
        role="region"
        aria-labelledby={buttonId}
        className={`exp-panel ${open ? "is-open" : ""}`}
      >
        <div className="exp-panel-inner">
          <div className="px-3 pb-4 pt-1">
            {entry.summary ? <p className="mb-3 text-[13.5px] leading-6 text-muted">{entry.summary}</p> : null}

            {entry.roles.length > 1 ? (
              <ul className="mb-4 space-y-2">
                {entry.roles.map((role) => (
                  <li key={`${role.role}-${role.period}`} className="flex items-baseline gap-2.5 text-[13px]">
                    <span aria-hidden="true" className="mt-[6px] size-1.5 shrink-0 rounded-full bg-faint" />
                    <span className="min-w-0 flex-1 text-muted">{role.role}</span>
                    <span className="shrink-0 font-mono text-[11px] text-faint">{role.period}</span>
                  </li>
                ))}
              </ul>
            ) : null}

            {projectSlugs.length > 0 ? (
              <ul className="grid gap-2.5 sm:grid-cols-2">
                {projectSlugs.map((slug) => (
                  <ProjectCard key={slug} slug={slug} />
                ))}
              </ul>
            ) : null}

            {entry.href ? (
              <p className="mt-3">
                <a
                  href={entry.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-link inline-flex items-center gap-1.5 text-[13px] font-medium text-fg"
                >
                  <BrandIcon name="globe" className="size-3.5 text-faint" />
                  {t("website")}
                  <span className="font-mono text-[12px] font-normal text-muted">{domainOf(entry.href)}</span>
                  <BrandIcon name="arrowUpRight" className="size-3" />
                  <span className="sr-only"> {tA11y("opensInNewTab")}</span>
                </a>
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </li>
  );
}

export function Experience() {
  const locale = useLocale();
  const entries = getExperience(locale);
  const defaultOpenIndex = Math.max(
    0,
    entries.findIndex((entry) => entry.current),
  );

  return (
    <ol className="exp-list">
      {entries.map((entry, index) => (
        <ExperienceEntry key={entry.company} entry={entry} defaultOpen={index === defaultOpenIndex} />
      ))}
    </ol>
  );
}
