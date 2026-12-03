"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import { useLocale, useTranslations } from "next-intl";
import { ProjectIcon } from "@/components/ProjectIcon";
import { BrandIcon, type BrandIconName } from "@/components/BrandIcon";
import { SocialIcon } from "@/components/SocialIcon";
import { usePathname, useRouter } from "@/i18n/navigation";
import { getPosts } from "@/data/writing";
import { getProjects } from "@/data/projects";
import { site } from "@/data/site";
import {
  getPaletteOpen,
  getPaletteOpenServer,
  getPaletteOpener,
  setPaletteOpen,
  subscribePalette,
} from "@/lib/palette-store";
import { applyThemeAnimated, type ThemeChoice } from "@/lib/theme";
import { isSoundMuted, playSound, setSoundMuted, subscribeSoundMuted } from "@/lib/sound";

type PaletteItem = {
  id: string;
  group: string;
  label: string;
  keywords?: string;
  icon?: ReactNode;
  run: () => void;
};

const GROUP_ORDER = ["pages", "projects", "writing", "links", "actions"] as const;

function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function CommandPalette() {
  const open = useSyncExternalStore(subscribePalette, getPaletteOpen, getPaletteOpenServer);
  const muted = useSyncExternalStore(subscribeSoundMuted, isSoundMuted, () => false);
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const t = useTranslations("palette");
  const tPages = useTranslations("palette.pages");
  const tGroups = useTranslations("palette.groups");
  const tActions = useTranslations("palette.actions");
  const tCopy = useTranslations("projectCopy");
  const tTheme = useTranslations("theme");
  const tNav = useTranslations("nav");

  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const otherLocale = locale === "en" ? "es" : "en";

  const items = useMemo<PaletteItem[]>(() => {
    const list: PaletteItem[] = [];

    const page = (id: string, label: string, href: string, keywords?: string) =>
      list.push({
        id,
        group: "pages",
        label,
        keywords,
        icon: <BrandIcon name="globe" className="size-3.5" />,
        run: () => router.push(href),
      });

    page("page-home", tPages("home"), "/", "inicio home principal");
    page("page-projects", tPages("projects"), "/projects", "proyectos projects trabajo work");
    page("page-writing", tPages("writing"), "/writing", "escritos writing blog notas notes");

    for (const project of getProjects()) {
      const name = tCopy.has(`${project.slug}.name`) ? tCopy(`${project.slug}.name`) : project.slug;
      list.push({
        id: `project-${project.slug}`,
        group: "projects",
        label: name,
        keywords: `${project.slug} ${project.stack.join(" ")}`,
        icon: project.icon ? <ProjectIcon project={project} size={16} /> : <BrandIcon name="globe" className="size-3.5" />,
        run: () => router.push(`/projects#${project.slug}`),
      });
    }

    for (const post of getPosts(locale)) {
      list.push({
        id: `post-${post.slug}`,
        group: "writing",
        label: post.title,
        keywords: post.slug,
        icon: <BrandIcon name="globe" className="size-3.5" />,
        run: () => router.push(`/writing/${post.slug}`),
      });
    }

    const links: { id: string; label: string; href: string; icon: ReactNode; keywords?: string }[] = [
      { id: "link-github", label: "GitHub", href: site.github, icon: <SocialIcon name="github" className="size-4" />, keywords: "github perfil profile repos" },
      { id: "link-linkedin", label: "LinkedIn", href: site.linkedin, icon: <SocialIcon name="linkedin" className="size-4" />, keywords: "linkedin perfil profile cv" },
      { id: "link-x", label: "X", href: site.twitter, icon: <SocialIcon name="x" className="size-4" />, keywords: "x twitter perfil profile" },
      { id: "link-instagram", label: "Instagram", href: site.instagram, icon: <SocialIcon name="instagram" className="size-4" />, keywords: "instagram perfil profile fotos" },
      { id: "link-kofi", label: "Ko-fi", href: site.coffee, icon: <SocialIcon name="kofi" className="size-4" />, keywords: "kofi coffee cafe invitar" },
      { id: "link-email", label: site.email, href: `mailto:${site.email}`, icon: <SocialIcon name="mail" className="size-4" />, keywords: "email correo mail contacto contact" },
    ];
    for (const link of links) {
      list.push({
        id: link.id,
        group: "links",
        label: link.label,
        keywords: link.keywords,
        icon: link.icon,
        run: () => {
          if (link.href.startsWith("mailto:")) {
            window.location.href = link.href;
          } else {
            window.open(link.href, "_blank", "noopener,noreferrer");
          }
        },
      });
    }

    const themeActions: { id: string; label: string; choice: ThemeChoice; icon: BrandIconName }[] = [
      { id: "action-theme-system", label: tActions("themeSystem"), choice: "system", icon: "monitor" },
      { id: "action-theme-light", label: tActions("themeLight"), choice: "light", icon: "sun" },
      { id: "action-theme-dark", label: tActions("themeDark"), choice: "dark", icon: "moon" },
    ];
    for (const action of themeActions) {
      list.push({
        id: action.id,
        group: "actions",
        label: action.label,
        keywords: `theme tema ${tTheme(action.choice)}`,
        icon: <BrandIcon name={action.icon} className="size-3.5" />,
        run: () => applyThemeAnimated(action.choice),
      });
    }

    list.push(
      {
        id: "action-sound",
        group: "actions",
        label: muted ? tActions("unmuteSounds") : tActions("muteSounds"),
        keywords: "sound sonido audio mute unmute silenciar",
        icon: <BrandIcon name={muted ? "volumeX" : "volume"} className="size-3.5" />,
        run: () => setSoundMuted(!isSoundMuted()),
      },
      {
        id: "action-language",
        group: "actions",
        label: `${tActions("switchLanguage")} (${otherLocale.toUpperCase()})`,
        keywords: "language idioma english espanol es en",
        icon: <BrandIcon name="globe" className="size-3.5" />,
        run: () => router.replace(pathname, { locale: otherLocale }),
      },
      {
        id: "action-copy-email",
        group: "actions",
        label: tActions("copyEmail"),
        keywords: "email correo mail copy copiar portapapeles clipboard",
        icon: <BrandIcon name="copy" className="size-3.5" />,
        run: () => {
          void navigator.clipboard.writeText(site.email).then(() => playSound("copy"));
        },
      },
    );

    return list;
  }, [locale, muted, otherLocale, pathname, router, tActions, tCopy, tPages, tTheme]);

  const filtered = useMemo(() => {
    const needle = normalize(query.trim());
    if (!needle) return items;
    return items.filter((item) =>
      normalize(`${item.label} ${item.keywords ?? ""} ${tGroups(item.group)}`).includes(needle),
    );
  }, [items, query, tGroups]);

  const close = useCallback(() => {
    setPaletteOpen(false);
  }, []);

  const runItem = useCallback(
    (item: PaletteItem | undefined) => {
      if (!item) return;
      close();
      item.run();
    },
    [close],
  );

  // Open/close the native dialog and focus management.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setQuery("");
      setActiveIndex(0);
      dialog.showModal();
      playSound("pop");
      window.setTimeout(() => inputRef.current?.focus(), 30);
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Return focus to the opener when the dialog closes.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onClose = () => {
      const opener = getPaletteOpener();
      if (opener && document.contains(opener)) opener.focus();
    };
    dialog.addEventListener("close", onClose);
    return () => dialog.removeEventListener("close", onClose);
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onClick = (event: MouseEvent) => {
      if (event.target === dialog) close();
    };
    dialog.addEventListener("click", onClick);
    return () => dialog.removeEventListener("click", onClick);
  }, [close]);

  // Keep the active option in range when the result list shrinks.
  const safeIndex = filtered.length === 0 ? 0 : Math.min(activeIndex, filtered.length - 1);

  useEffect(() => {
    const option = listRef.current?.querySelector<HTMLElement>(`[data-index="${safeIndex}"]`);
    option?.scrollIntoView({ block: "nearest" });
  }, [safeIndex]);

  const onInputKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => (filtered.length === 0 ? 0 : (index + 1) % filtered.length));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) =>
        filtered.length === 0 ? 0 : (index - 1 + filtered.length) % filtered.length,
      );
    } else if (event.key === "Enter") {
      event.preventDefault();
      runItem(filtered[safeIndex]);
    } else if (event.key === "Home") {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setActiveIndex(Math.max(0, filtered.length - 1));
    }
  };

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const optionIndex = (target: EventTarget | null): number | null => {
      if (!(target instanceof Element)) return null;
      const option = target.closest<HTMLElement>(".palette-option");
      const index = Number(option?.dataset.index);
      return Number.isInteger(index) ? index : null;
    };
    const onClick = (event: MouseEvent) => {
      const index = optionIndex(event.target);
      if (index !== null) runItem(filtered[index]);
    };
    const onMouseOver = (event: MouseEvent) => {
      const index = optionIndex(event.target);
      if (index !== null) setActiveIndex(index);
    };
    list.addEventListener("click", onClick);
    list.addEventListener("mouseover", onMouseOver);
    return () => {
      list.removeEventListener("click", onClick);
      list.removeEventListener("mouseover", onMouseOver);
    };
  }, [filtered, runItem]);

  // Global Ctrl/Cmd+K toggle.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen(!getPaletteOpen());
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  const grouped = useMemo(() => {
    const map = new Map<string, PaletteItem[]>();
    for (const item of filtered) {
      const list = map.get(item.group) ?? [];
      list.push(item);
      map.set(item.group, list);
    }
    return GROUP_ORDER.filter((group) => map.has(group)).map((group) => ({
      group,
      items: map.get(group) ?? [],
    }));
  }, [filtered]);

  let flatIndex = -1;

  return (
    <dialog
      ref={dialogRef}
      className="palette-dialog"
      aria-label={tNav("commandPalette")}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <div className="palette-panel">
        <div className="palette-input-row">
          <BrandIcon name="globe" className="size-4 shrink-0 text-faint" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-listbox"
            aria-activedescendant={filtered[safeIndex] ? `palette-option-${filtered[safeIndex].id}` : undefined}
            aria-autocomplete="list"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={onInputKeyDown}
            placeholder={t("placeholder")}
            className="palette-input"
          />
          <kbd className="palette-kbd">esc</kbd>
        </div>

        <ul ref={listRef} id="palette-listbox" role="listbox" className="palette-list">
          {filtered.length === 0 ? (
            <li className="palette-empty">{t("empty")}</li>
          ) : (
            grouped.map(({ group, items: groupItems }) => (
              <li key={group} className="palette-group">
                <div className="palette-group-label" aria-hidden="true">
                  {tGroups(group)}
                </div>
                <ul role="group" aria-label={tGroups(group)}>
                  {groupItems.map((item) => {
                    flatIndex += 1;
                    const index = flatIndex;
                    const active = index === safeIndex;
                    return (
                      <li
                        key={item.id}
                        id={`palette-option-${item.id}`}
                        role="option"
                        aria-selected={active}
                        data-index={index}
                        className={`palette-option ${active ? "is-active" : ""}`}
                      >
                        <span className="palette-option-icon">{item.icon}</span>
                        <span className="palette-option-label">{item.label}</span>
                        {active ? <BrandIcon name="arrowUpRight" className="size-3 text-faint" /> : null}
                      </li>
                    );
                  })}
                </ul>
              </li>
            ))
          )}
        </ul>

        <div className="palette-footer">
          <span>
            <kbd className="palette-kbd">↑↓</kbd> {t("hints.navigate")}
          </span>
          <span>
            <kbd className="palette-kbd">↵</kbd> {t("hints.select")}
          </span>
          <span>
            <kbd className="palette-kbd">esc</kbd> {t("hints.close")}
          </span>
        </div>
      </div>
    </dialog>
  );
}
