export type ExperienceRole = {
  role: string;
  period: string;
};

export type Experience = {
  company: string;
  logo: string;
  period: string;
  roles: ExperienceRole[];
  href?: string;
  previewImage?: string;
  projects?: string[];
  current?: boolean;
  summary?: string;
};

type Localized<T> = { en: T; es: T };

type ExperienceSource = Omit<Experience, "period" | "roles" | "summary"> & {
  period: Localized<string>;
  roles: Localized<ExperienceRole>[];
  summary?: Localized<string>;
};

const monthOptions = { month: "short", year: "numeric", timeZone: "UTC" } as const;
const english = new Intl.DateTimeFormat("en", monthOptions);
const spanish = new Intl.DateTimeFormat("es", monthOptions);

function period(from: string, to: string): Localized<string> {
  const start = new Date(from + "-01T00:00:00Z");
  if (to === "Present") {
    return { en: `${english.format(start)} – Present`, es: `${spanish.format(start)} – actualidad` };
  }
  const end = new Date(to + "-01T00:00:00Z");
  return { en: english.formatRange(start, end), es: spanish.formatRange(start, end) };
}

const role = (en: string, es: string, from: string, to: string): Localized<ExperienceRole> => {
  const p = period(from, to);
  return {
    en: { role: en, period: p.en },
    es: { role: es, period: p.es },
  };
};

const experienceData: ExperienceSource[] = [
  {
    company: "Talently Lab",
    logo: "/logos/talently-lab.png",
    href: "https://talentlylab.com.ar/",
    previewImage: "/previews/talentlylab.png",
    projects: ["ecobite"],
    current: true,
    period: period("2026-10", "Present"),
    roles: [
      role(
        "Backend Developer (work simulation) · EcoBite",
        "Desarrollador backend (simulación laboral) · EcoBite",
        "2026-10",
        "Present",
      ),
    ],
  },
  {
    company: "Poxyram Studio",
    logo: "/logos/poxyram.svg",
    href: "https://www.instagram.com/poxyram/",
    projects: ["poxyram"],
    period: period("2026-06", "2026-08"),
    roles: [role("Backend Engineer · Contract", "Ingeniero de backend · Contrato", "2026-06", "2026-08")],
  },
  {
    company: "RedLink Agency",
    logo: "/logos/redlink.png",
    href: "https://www.redlinkagency.com/",
    projects: ["redlink-agency"],
    period: period("2026-04", "2026-06"),
    roles: [
      role(
        "Co-founder & Lead Developer",
        "Cofundador y desarrollador principal",
        "2026-04",
        "2026-06",
      ),
    ],
  },
  {
    company: "LM SOLUCIONES SAS",
    logo: "/logos/lm-soluciones.svg",
    href: "https://www.lmsoluciones.co/",
    previewImage: "/previews/lmsoluciones.png",
    period: period("2023-10", "2025-10"),
    roles: [
      role("Web Developer", "Desarrollador web", "2024-04", "2025-10"),
      role("Technical Support Apprentice", "Aprendiz de soporte técnico", "2023-10", "2024-03"),
    ],
  },
];

const localize = (locale: "en" | "es"): Experience[] =>
  experienceData.map(({ period: p, roles, summary, ...shared }) => ({
    ...shared,
    period: p[locale],
    roles: roles.map((r) => r[locale]),
    ...(summary ? { summary: summary[locale] } : {}),
  }));

export const experienceEn: Experience[] = localize("en");
export const experienceEs: Experience[] = localize("es");

export const experience = experienceEn;

export function getExperience(locale?: string): Experience[] {
  return locale === "es" ? experienceEs : experienceEn;
}
