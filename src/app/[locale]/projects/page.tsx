import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ProjectArticle } from "@/components/ProjectArticle";
import { SiteShell } from "@/components/SiteShell";
import { getProjects } from "@/data/projects";
import { pageAlternates } from "@/lib/seo";

export async function generateMetadata({ params }: { readonly params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations("projects");
  return {
    title: t("title"),
    description: t("description"),
    alternates: pageAlternates(locale, "/projects"),
  };
}

export default async function ProjectsPage({ params }: { readonly params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("projects");
  const projects = getProjects();

  return (
    <SiteShell sky="sub">
      <div className="pt-9 sm:pt-10">
        <header data-reveal>
          <h1 className="text-[26px] font-semibold tracking-tight text-fg">{t("title")}</h1>
          <p className="mt-2.5 max-w-[52ch] text-[15px] leading-7 text-muted">{t("description")}</p>
        </header>
        <div className="mt-12 space-y-20" data-reveal>
          {projects.map((project) => (
            <ProjectArticle key={project.slug} project={project} />
          ))}
        </div>
        {projects.length === 0 ? <p className="mt-10 text-[14px] text-muted">{t("empty")}</p> : null}
      </div>
    </SiteShell>
  );
}
