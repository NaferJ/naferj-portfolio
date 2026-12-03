import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { BrandIcon } from "@/components/BrandIcon";
import { getExperience } from "@/data/experience";

export function Experience() {
  const entries = getExperience(useLocale());
  const t = useTranslations("sections");
  const tA11y = useTranslations("a11y");

  return (
    <section data-reveal aria-labelledby="experience" className="mt-16">
      <h2 id="experience" className="mb-1.5 flex min-h-7 items-center text-sm text-muted">
        {t("experience")}
      </h2>
      <ul className="dim-list">
        {entries.map(({ company, logo, roles, href }) => (
          <li key={company} className="experience-row group">
            <h3 className="experience-company">
              {href ? (
                <a data-preview href={href} target="_blank" rel="noopener noreferrer">
                  <Image src={logo} alt="" width={20} height={20} className="size-5 shrink-0 rounded object-contain" />
                  <span className="company-name">{company}</span>
                  <BrandIcon name="arrowUpRight" className="experience-arrow" />
                  <span className="sr-only"> {tA11y("opensInNewTab")}</span>
                </a>
              ) : (
                <>
                  <Image src={logo} alt="" width={20} height={20} className="size-5 shrink-0 rounded object-contain" />
                  <span className="company-name">{company}</span>
                </>
              )}
            </h3>
            <ul className="experience-roles">
              {roles.map(({ role, period }) => (
                <li key={period} className="experience-position">
                  <span>{role}</span>{" "}
                  <span className="experience-period">{period}</span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  );
}
