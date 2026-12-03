export type Project = {
  slug: string;
  type: string;
  year: string;
  stack: string[];
  sample?: boolean;
  href?: string;
  icon?: string;
  preview?: { image: string; width: number; height: number };
};

const projectList: Project[] = [
  { slug: "luisardito-shop", type: "web", year: "2025", stack: ["Next.js", "React", "TypeScript"], href: "https://luisardito.com/shop", icon: "/previews/luisardito.png", preview: { image: "/previews/luisardito.png", width: 640, height: 400 } },
  { slug: "ecobite", type: "API", year: "2026", stack: ["TypeScript", "Express", "Prisma", "PostgreSQL"], href: "https://ecobite-api-portal.vercel.app/", icon: "/logos/ecobite.png", preview: { image: "/screenshots/ecobite-portal.png", width: 1899, height: 1062 } },
  { slug: "poxyram", type: "API", year: "2025", stack: ["TypeScript", "Node.js", "PostgreSQL"], href: "https://api.poxyram.com", icon: "/logos/poxyram.svg", preview: { image: "/previews/poxyram-api.png", width: 640, height: 400 } },
  { slug: "personal-portfolio", type: "web", year: "2026", stack: ["Next.js", "React", "TypeScript", "Tailwind CSS"], href: "https://naferj.com", icon: "/icons/icon-192.png", preview: { image: "/previews/naferj.png", width: 640, height: 400 } },
  { slug: "redlink-agency", type: "web", year: "2025", stack: ["Next.js", "React", "TypeScript", "Tailwind CSS"], href: "https://redlinkagency.com", icon: "/logos/redlink.png", preview: { image: "/previews/redlink.png", width: 640, height: 400 } },
];

export const projects = projectList;

export function getProjects(): Project[] {
  return projectList;
}

export function getProject(slug: string): Project | undefined {
  return projectList.find((project) => project.slug === slug);
}
