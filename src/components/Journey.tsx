import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { BrandIcon } from "@/components/BrandIcon";
import { getExperience } from "@/data/experience";
import { getProject, projects } from "@/data/projects";

export function Journey() {
  const t = useTranslations("projectCopy");
  const locale = useLocale();
  const entries = getExperience(locale);
  const projectBySlug = new Map(projects.map((project) => [project.slug, project]));

  return (
    <ol className="relative">
      <span
        aria-hidden="true"
        className="absolute bottom-3 left-[5px] top-3 border-l border-dashed border-line"
      />
      {entries.map((entry) => {
        const companyName = (
          <span className="inline-flex min-w-0 items-center gap-2 align-[-0.1em]">
            <Image
              src={entry.logo}
              alt=""
              width={18}
              height={18}
              className="inline-block size-[18px] shrink-0 rounded-[4px] object-contain"
            />
            <span className="min-w-0 truncate">{entry.company}</span>
            {entry.href ? (
              <BrandIcon name="arrowUpRight" className="inline-block size-3 shrink-0 text-faint transition-colors group-hover:text-fg" />
            ) : null}
          </span>
        );

        return (
          <li key={entry.company} className="relative pb-9 pl-7 last:pb-0">
            <span
              aria-hidden="true"
              className={
                entry.current
                  ? "absolute left-0 top-[7px] size-[11px] rounded-full bg-gold shadow-[0_0_10px_rgb(240_200_121/0.55)] ring-4 ring-bg"
                  : "absolute left-[2.5px] top-[8px] size-[6px] rounded-full border border-faint bg-bg"
              }
            />
            <p
              className={
                entry.current
                  ? "font-mono text-[11px] tracking-wide text-gold"
                  : "font-mono text-[11px] tracking-wide text-faint"
              }
            >
              {entry.period}
            </p>
            <h3 className="mt-1.5 text-[15px] font-semibold tracking-tight text-fg">
              {entry.href ? (
                <a
                  href={entry.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center gap-1.5 text-link"
                >
                  {companyName}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              ) : (
                companyName
              )}
            </h3>
            <ul className="mt-1.5 space-y-1">
              {entry.roles.map((role) => (
                <li key={`${role.role}-${role.period}`} className="text-[13.5px] leading-6 text-muted">
                  {role.role}
                  {entry.roles.length > 1 ? <span className="text-faint"> · {role.period}</span> : null}
                </li>
              ))}
            </ul>
            {entry.projects && entry.projects.length > 0 ? (
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {entry.projects.map((slug) => {
                  const project = projectBySlug.get(slug) ?? getProject(slug);
                  if (!project) return null;
                  const name = t.has(`${slug}.name`) ? t(`${slug}.name`) : project.slug;
                  const chip = (
                    <span className="chip">
                      {project.icon ? (
                        <Image src={project.icon} alt="" width={12} height={12} className="size-3 rounded-[2px] object-contain" />
                      ) : null}
                      {name}
                    </span>
                  );
                  return (
                    <li key={slug}>
                      {project.href ? (
                        <a
                          href={project.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="chip transition-colors hover:border-faint hover:text-fg"
                        >
                          {project.icon ? (
                            <Image src={project.icon} alt="" width={12} height={12} className="size-3 rounded-[2px] object-contain" />
                          ) : null}
                          {name}
                          <span className="sr-only"> (opens in a new tab)</span>
                        </a>
                      ) : (
                        chip
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
