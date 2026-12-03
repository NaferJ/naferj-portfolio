import Image from "next/image";
import { useTranslations } from "next-intl";
import { BrandIcon } from "@/components/BrandIcon";
import { LeaderRow } from "@/components/LeaderRow";
import { Link } from "@/i18n/navigation";
import { getProjects } from "@/data/projects";

export function ProjectRows() {
  const t = useTranslations("projectCopy");
  const tProjects = useTranslations("projects");
  const projects = getProjects();

  return (
    <>
      <ul>
        {projects.map((project) => {
          const name = t.has(`${project.slug}.name`) ? t(`${project.slug}.name`) : project.slug;
          const description = t.has(`${project.slug}.description`)
            ? t(`${project.slug}.description`)
            : project.type;
          return (
            <LeaderRow
              key={project.slug}
              href={project.href}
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
      <p className="mt-4">
        <Link href="/projects" className="text-link text-[13px] text-muted">
          {tProjects("allProjects")}
        </Link>
      </p>
    </>
  );
}
