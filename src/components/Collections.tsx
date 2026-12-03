import { useTranslations } from "next-intl";
import { LeaderRow } from "@/components/LeaderRow";
import { site } from "@/data/site";

export function Collections() {
  const t = useTranslations("collections");

  return (
    <ul className="dim-list">
      <LeaderRow to="/projects" label={t("projects")} right={<span>{t("projectsDescription")}</span>} />
      <LeaderRow to="/writing" label={t("writing")} right={<span>{t("writingDescription")}</span>} />
      <LeaderRow
        href={site.github}
        label={t("github")}
        right={<span>{t("githubDescription")}</span>}
      />
    </ul>
  );
}
