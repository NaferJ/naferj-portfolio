import Image from "next/image";
import { useTranslations } from "next-intl";
import { BrandIcon } from "@/components/BrandIcon";
import type { Project } from "@/data/projects";

export function ProjectArticle({ project }: { project: Project }) {
  const t = useTranslations("projects");
  const tCopy = useTranslations("projectCopy");
  const tA11y = useTranslations("a11y");
  const name = tCopy.has(`${project.slug}.name`) ? tCopy(`${project.slug}.name`) : project.slug;
  const description = tCopy.has(`${project.slug}.description`) ? tCopy(`${project.slug}.description`) : "";
  const sections = tCopy.has(`${project.slug}.sections`)
    ? (tCopy.raw(`${project.slug}.sections`) as { title: string; text: string }[])
    : [];

  return (
    <article id={project.slug} className="scroll-mt-24">
      {project.sample ? (
        <p className="mb-5 rounded-lg border border-gold/30 bg-gold/10 px-3.5 py-2.5 text-[13px] leading-6 text-muted">
          {t("sampleNotice")}
        </p>
      ) : null}

      <div className="flex items-center gap-4">
        {project.icon ? (
          <Image
            src={project.icon}
            alt=""
            width={44}
            height={44}
            className="size-11 shrink-0 rounded-xl object-contain ring-1 ring-line"
          />
        ) : null}
        <div className="min-w-0">
          <h2 className="text-[19px] font-semibold tracking-tight text-fg">{name}</h2>
          <p className="mt-0.5 font-mono text-[11px] tracking-wide text-faint">
            {project.type} · {project.year}
          </p>
        </div>
      </div>

      {description ? <p className="mt-3 text-[14.5px] leading-7 text-muted">{description}</p> : null}

      {project.stack.length > 0 ? (
        <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Stack">
          {project.stack.map((tech) => (
            <li key={tech} className="chip">
              {tech}
            </li>
          ))}
        </ul>
      ) : null}

      {project.href ? (
        <p className="mt-4">
          <a
            href={project.href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-link inline-flex items-center gap-1.5 text-[13.5px] font-medium text-fg"
          >
            {t("visitProject")}
            <BrandIcon name="arrowUpRight" className="size-3" />
            <span className="sr-only"> {tA11y("opensInNewTab")}</span>
          </a>
        </p>
      ) : null}

      {project.preview ? (
        <div className="relative mt-6 overflow-hidden rounded-xl border border-line">
          <Image
            src={project.preview.image}
            alt={name}
            width={project.preview.width}
            height={project.preview.height}
            className="h-auto w-full object-cover"
          />
        </div>
      ) : null}

      {sections.length > 0 ? (
        <div className="mt-8 space-y-7">
          {sections.map((section: { title: string; text: string }) => (
            <section key={section.title}>
              <h3 className="text-[15px] font-semibold tracking-tight text-fg">{section.title}</h3>
              <p className="mt-2 text-[14.5px] leading-7 text-muted">{section.text}</p>
            </section>
          ))}
        </div>
      ) : null}
    </article>
  );
}
