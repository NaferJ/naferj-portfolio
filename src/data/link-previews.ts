import enMessages from "../../messages/en.json" with { type: "json" };
import esMessages from "../../messages/es.json" with { type: "json" };
import { site } from "@/data/site";
import { getPosts } from "@/data/writing";
import { getProject } from "@/data/projects";

export type ProfilePlatform = "x" | "instagram" | "linkedin";

export type LinkPreview =
  | {
      kind: "site" | "page";
      title: string;
      domain: string;
      image?: string;
      href: string;
    }
  | {
      kind: "profile";
      platform: ProfilePlatform;
      title: string;
      domain: string;
      name: string;
      handle: string;
      avatar?: string;
      logo?: string;
      href: string;
    }
  | {
      kind: "mail";
      title: string;
      domain: string;
      address: string;
      hint: string;
      href: string;
    };

type Messages = typeof enMessages;

const messagesFor = (locale: string): Messages => (locale === "es" ? esMessages : enMessages);

const SITE_PREVIEWS: Record<string, { image: string; title: string; domain: string }> = {
  "github.com/naferj": {
    image: "/link-previews/github-naferj.webp",
    title: "NaferJ · GitHub",
    domain: "github.com",
  },
  "github.com/naferj/naferj-portfolio": {
    image: "/link-previews/github-portfolio.webp",
    title: "naferj-portfolio · GitHub",
    domain: "github.com/NaferJ",
  },
  "github.com/naferj/luisardito-frontend/pull/16": {
    image: "/link-previews/github-pr16.webp",
    title: "PR #16 · luisardito-frontend",
    domain: "github.com",
  },
  "ko-fi.com/naferj": {
    image: "/link-previews/kofi.webp",
    title: "NaferJ · Ko-fi",
    domain: "ko-fi.com",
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

const PROFILES: Record<string, Omit<Extract<LinkPreview, { kind: "profile" }>, "kind" | "href">> = {
  "x.com/naferj1": {
    platform: "x",
    title: "NaferJ · X",
    domain: "x.com",
    name: "NaferJ",
    handle: "@NaferJ1",
    avatar: "/profile/avatar.png",
  },
  "instagram.com/naferjml": {
    platform: "instagram",
    title: "NaferJ · Instagram",
    domain: "instagram.com",
    name: "NaferJ",
    handle: "@naferjml",
    avatar: "/profile/avatar.png",
  },
  "instagram.com/poxyram": {
    platform: "instagram",
    title: "Poxyram · Instagram",
    domain: "instagram.com",
    name: "Poxyram",
    handle: "@poxyram",
    logo: "/logos/poxyram.svg",
  },
  "linkedin.com/in/naferj": {
    platform: "linkedin",
    title: "NaferJ · LinkedIn",
    domain: "linkedin.com",
    name: "NaferJ",
    handle: "in/naferj",
    avatar: "/profile/avatar.png",
  },
};

function normalizePath(pathname: string): string {
  const trimmed = pathname.replace(/\/+$/, "").toLowerCase();
  return trimmed === "" ? "/" : trimmed;
}

function externalKey(url: URL): string {
  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  const path = normalizePath(url.pathname);
  return path === "/" ? host : `${host}${path}`;
}

function sitePreviewFor(key: string): { image: string; title: string; domain: string } | null {
  if (SITE_PREVIEWS[key]) return SITE_PREVIEWS[key];
  // Fall back to the longest registered prefix so deep links (e.g. a PR
  // other than #16) still resolve to the closest known preview.
  let candidate = key;
  while (candidate.includes("/")) {
    candidate = candidate.slice(0, candidate.lastIndexOf("/"));
    if (SITE_PREVIEWS[candidate]) return SITE_PREVIEWS[candidate];
  }
  return null;
}

function profileFor(key: string): (typeof PROFILES)[string] | null {
  return PROFILES[key] ?? null;
}

function stripLocale(pathname: string): string {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length > 0 && (segments[0] === "en" || segments[0] === "es")) {
    segments.shift();
  }
  return `/${segments.join("/")}`;
}

function pagePreview(path: string, hash: string, locale: string, messages: Messages): LinkPreview | null {
  const clean = stripLocale(path);
  const base = clean === "/" ? "" : clean.replace(/\/+$/, "");

  if (base === "" || base === "/") {
    return {
      kind: "page",
      title: site.name,
      domain: "naferj.com",
      image: "/link-previews/naferj.webp",
      href: path + hash,
    };
  }

  if (base === "/projects") {
    const slug = hash.replace(/^#/, "");
    if (slug) {
      const project = getProject(slug);
      if (project) {
        const copy = (messages.projectCopy as Record<string, { name?: string }>)[project.slug];
        return {
          kind: "page",
          title: copy?.name ?? project.slug,
          domain: `naferj.com/projects#${slug}`,
          image: project.preview?.image,
          href: path + hash,
        };
      }
    }
    return {
      kind: "page",
      title: messages.projects.title,
      domain: "naferj.com/projects",
      image: "/link-previews/page-projects.webp",
      href: path + hash,
    };
  }

  if (base === "/writing") {
    return {
      kind: "page",
      title: messages.writing.title,
      domain: "naferj.com/writing",
      image: "/link-previews/page-writing.webp",
      href: path + hash,
    };
  }

  if (base.startsWith("/writing/")) {
    const slug = base.slice("/writing/".length);
    const post = getPosts(locale).find((entry) => entry.slug === slug);
    if (post) {
      return {
        kind: "page",
        title: post.title,
        domain: `naferj.com/writing/${slug}`,
        image: `/link-previews/page-${slug}.webp`,
        href: path + hash,
      };
    }
  }

  return null;
}

export function getLinkPreview(href: string, locale = "en"): LinkPreview | null {
  if (!href) return null;

  if (href.startsWith("mailto:")) {
    const address = href.slice("mailto:".length).split("?")[0] ?? "";
    if (!address) return null;
    const messages = messagesFor(locale);
    return {
      kind: "mail",
      title: address,
      domain: address.split("@")[1] ?? "",
      address,
      hint: messages.linkPreview.mailHint,
      href,
    };
  }

  if (href.startsWith("/")) {
    const hashIndex = href.indexOf("#");
    const path = hashIndex === -1 ? href : href.slice(0, hashIndex);
    const hash = hashIndex === -1 ? "" : href.slice(hashIndex);
    const messages = messagesFor(locale);
    return pagePreview(path, hash, locale, messages);
  }

  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;

  const key = externalKey(url);
  const profile = profileFor(key);
  if (profile) {
    return { kind: "profile", ...profile, href };
  }

  const siteEntry = sitePreviewFor(key);
  if (siteEntry) {
    return { kind: "site", ...siteEntry, href };
  }

  return null;
}
