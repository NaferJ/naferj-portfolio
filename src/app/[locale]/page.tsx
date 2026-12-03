import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Activity } from "@/components/Activity";
import { Collections } from "@/components/Collections";
import { Experience } from "@/components/Experience";
import { Hero } from "@/components/Hero";
import { HowIWork } from "@/components/HowIWork";
import { ProjectsSection } from "@/components/ProjectsSection";
import { Section } from "@/components/Section";
import { SiteShell } from "@/components/SiteShell";
import { WritingRows } from "@/components/WritingRows";
import { getDescription } from "@/data/site";
import { pageAlternates } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return {
    description: getDescription(locale),
    alternates: pageAlternates(locale, ""),
  };
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("sections");

  return (
    <SiteShell>
      <div className="pt-9 sm:pt-10">
        <Hero />
      </div>
      <Section label={t("collections")}>
        <Collections />
      </Section>
      <Section label={t("experience")}>
        <Experience />
      </Section>
      <ProjectsSection />
      <Section label={t("howIWork")}>
        <HowIWork />
      </Section>
      <Section label={t("activity")}>
        <Activity />
      </Section>
      <Section label={t("writing")}>
        <WritingRows limit={3} />
      </Section>
    </SiteShell>
  );
}
