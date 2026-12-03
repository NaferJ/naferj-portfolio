"use client";

import { useSyncExternalStore } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { BrandIcon } from "@/components/BrandIcon";
import { LeaderRow } from "@/components/LeaderRow";
import { Link } from "@/i18n/navigation";
import { getProjects } from "@/data/projects";
import {
  getProjectsView,
  getProjectsViewServer,
  setProjectsView,
  subscribeProjectsView,
  type ProjectsView,
} from "@/lib/projects-view";

const VIEWS: ProjectsView[] = ["list", "grid"];

function ProjectCard({ slug }: { slug: string }) {
  const t = useTranslations("projectCopy");
  const tA11y = useTranslations("a11y");
  const project = getProjects().find((entry) => entry.slug === slug);
  if (!project) return null;
  const name = t.has(`${slug}.name`) ? t(`${slug}.name`) : project.slug;
  const description = t.has(`${slug}.description`) ? t(`${slug}.description`) : project.type;
  const href = project.href ?? `/projects#${slug}`;
  const external = Boolean(project.href);

  return (
    <li>
      <a
        href={href}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        data-no-preview
        className="proj-card group block rounded-xl border border-line bg-surface transition-all duration-300 hover:-translate-y-0.5 hover:border-faint hover:shadow-[0_14px_36px_rgb(0_0_0/0.28)]"
      >
        <div className="relative aspect-[16/10] overflow-hidden rounded-t-[11px] bg-bg">
          {project.preview ? (
            <Image
              src={project.preview.image}
              alt=""
              fill
              sizes="(max-width: 480px) 100vw, 320px"
              className="object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            />
          ) : project.icon ? (
            <span className="flex h-full items-center justify-center">
              <Image src={project.icon} alt="" width={40} height={40} className="size-10 rounded-lg object-contain opacity-70" />
            </span>
          ) : null}
        </div>
        <div className="flex items-center gap-2.5 px-3.5 pb-3.5 pt-3">
          {project.icon ? (
            <Image
              src={project.icon}
              alt=""
              width={18}
              height={18}
              className="size-[18px] shrink-0 rounded-[4px] object-contain"
            />
          ) : null}
          <span className="min-w-0">
            <span className="block truncate text-[14px] font-medium text-fg">{name}</span>
            <span className="mt-0.5 block truncate text-[12.5px] text-muted">{description}</span>
          </span>
          {external ? <span className="sr-only"> {tA11y("opensInNewTab")}</span> : null}
        </div>
      </a>
    </li>
  );
}

export function ProjectsSection() {
  const tSections = useTranslations("sections");
  const tProjects = useTranslations("projects");
  const tCopy = useTranslations("projectCopy");
  const view = useSyncExternalStore(subscribeProjectsView, getProjectsView, getProjectsViewServer);
  const projects = getProjects();

  return (
    <section data-reveal className="mt-16">
      <div className="flex items-center justify-between gap-4">
        <h2 className="section-label">{tSections("projects")}</h2>
        <div
          role="radiogroup"
          aria-label={tProjects("viewLabel")}
          className="segmented flex items-center rounded-full border border-line bg-surface p-0.5"
        >
          {VIEWS.map((option) => (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={view === option}
              tabIndex={view === option ? 0 : -1}
              onClick={() => setProjectsView(option)}
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                view === option ? "bg-[color-mix(in_srgb,var(--fg)_10%,transparent)] text-fg" : "text-faint hover:text-muted"
              }`}
            >
              {option === "list" ? tProjects("viewList") : tProjects("viewGrid")}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4">
        {view === "list" ? (
          <ul className="dim-list">
            {projects.map((project) => {
              const name = tCopy.has(`${project.slug}.name`) ? tCopy(`${project.slug}.name`) : project.slug;
              const description = tCopy.has(`${project.slug}.description`) ? tCopy(`${project.slug}.description`) : project.type;
              return (
                <LeaderRow
                  key={project.slug}
                  href={project.href}
                  to={project.href ? undefined : `/projects#${project.slug}`}
                  label={
                    <span className="inline-flex min-w-0 items-center gap-2 align-[-0.1em]">
                      {project.icon ? (
                        <Image
                          src={project.icon}
                          alt=""
                          width={18}
                          height={18}
                          className="inline-block size-[18px] shrink-0 rounded-[4px] object-contain"
                        />
                      ) : null}
                      <span className="min-w-0 truncate">{name}</span>
                    </span>
                  }
                  right={
                    <>
                      <span className="min-w-0 truncate">{description}</span>
                      {project.href ? (
                        <BrandIcon name="arrowUpRight" className="size-3 shrink-0 text-faint transition-colors group-hover:text-fg" />
                      ) : null}
                    </>
                  }
                />
              );
            })}
          </ul>
        ) : (
          <ul className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2">
            {projects.map((project) => (
              <ProjectCard key={project.slug} slug={project.slug} />
            ))}
          </ul>
        )}
        <p className="mt-4">
          <Link href="/projects" className="text-link text-[13px] text-muted">
            {tProjects("allProjects")}
          </Link>
        </p>
      </div>
    </section>
  );
}
