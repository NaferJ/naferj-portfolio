export type LinkPreview = { image: string; title: string; domain: string };

const SITE_PREVIEWS: Record<string, LinkPreview> = {
  "github.com/naferj/luisardito-frontend/pull/16": {
    image: "/link-previews/github-pr16.webp",
    title: "PR #16 · luisardito-frontend",
    domain: "github.com",
  },
  "instagram.com/poxyram": {
    image: "/link-previews/instagram-poxyram.webp",
    title: "Poxyram Studio · Instagram",
    domain: "instagram.com",
  },
  "talentlylab.com.ar": {
    image: "/link-previews/talentlylab.webp",
    title: "Talently Lab",
    domain: "talentlylab.com.ar",
  },
  "ecobite-api-portal.vercel.app": {
    image: "/link-previews/ecobite.webp",
    title: "EcoBite API Portal",
    domain: "ecobite-api-portal.vercel.app",
  },
  "luisardito.com/shop": {
    image: "/link-previews/luisardito-shop.webp",
    title: "Luisardito Shop",
    domain: "luisardito.com",
  },
  "api.poxyram.com": {
    image: "/link-previews/poxyram-api.webp",
    title: "Poxyram API",
    domain: "api.poxyram.com",
  },
  "redlinkagency.com": {
    image: "/link-previews/redlink.webp",
    title: "RedLink Agency",
    domain: "redlinkagency.com",
  },
  "lmsoluciones.co": {
    image: "/link-previews/lmsoluciones.webp",
    title: "LM Soluciones",
    domain: "lmsoluciones.co",
  },
  "devin.ai": {
    image: "/link-previews/devin.webp",
    title: "Devin",
    domain: "devin.ai",
  },
  "naferj.com": {
    image: "/link-previews/naferj.webp",
    title: "NaferJ · Portfolio",
    domain: "naferj.com",
  },
};

function trimTrailingSlashes(value: string): string {
  let end = value.length;
  while (end > 0 && value.codePointAt(end - 1) === 47) end--;
  return value.slice(0, end);
}

export function getLinkPreview(href: string): LinkPreview | null {
  const url = URL.parse(href);
  if (!url || !["https:", "http:"].includes(url.protocol)) return null;
  const host = url.hostname.replace(/^www\./, "");
  const path = trimTrailingSlashes(url.pathname).toLowerCase();
  return SITE_PREVIEWS[host + path] ?? null;
}
