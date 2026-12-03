"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { BrandIcon, type BrandIconName } from "@/components/BrandIcon";
import {
  applyTheme,
  applyThemeAnimated,
  getThemeChoice,
  getThemeChoiceServer,
  subscribeThemeChoice,
  type ThemeChoice,
} from "@/lib/theme";

const OPTIONS: { value: ThemeChoice; icon: BrandIconName }[] = [
  { value: "system", icon: "monitor" },
  { value: "light", icon: "sun" },
  { value: "dark", icon: "moon" },
];

export function ThemePill() {
  const t = useTranslations("theme");
  const choice = useSyncExternalStore(subscribeThemeChoice, getThemeChoice, getThemeChoiceServer);
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const activeIndex = Math.max(0, OPTIONS.findIndex((option) => option.value === choice));

  useEffect(() => {
    applyTheme(getThemeChoice());
    const media = window.matchMedia("(prefers-color-scheme: light)");
    const onMediaChange = () => {
      if (getThemeChoice() === "system") applyTheme("system");
    };
    media.addEventListener("change", onMediaChange);
    return () => media.removeEventListener("change", onMediaChange);
  }, []);

  const choose = (next: ThemeChoice, element: HTMLElement) => {
    if (next === getThemeChoice()) return;
    const rect = element.getBoundingClientRect();
    applyThemeAnimated(next, { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    const current = OPTIONS.findIndex((option) => option.value === choice);
    let next = -1;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      next = (current + 1) % OPTIONS.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      next = (current - 1 + OPTIONS.length) % OPTIONS.length;
    } else if (event.key === "Home") {
      next = 0;
    } else if (event.key === "End") {
      next = OPTIONS.length - 1;
    }
    if (next === -1) return;
    event.preventDefault();
    const option = OPTIONS[next];
    const element = buttonRefs.current[next];
    if (!option || !element) return;
    element.focus();
    choose(option.value, element);
  };

  return (
    <div
      role="radiogroup"
      aria-label={t("label")}
      className="theme-pill relative flex items-center rounded-full border border-line bg-surface p-0.5"
    >
      <span
        aria-hidden="true"
        className="theme-pill-thumb pointer-events-none absolute left-0.5 top-0.5 h-7 w-7 rounded-full bg-[color-mix(in_srgb,var(--fg)_10%,transparent)] transition-transform duration-300 ease-[cubic-bezier(.22,1,.36,1)]"
        style={{ transform: `translateX(${activeIndex * 100}%)` }}
      />
      {OPTIONS.map((option, index) => {
        const checked = choice === option.value;
        return (
          <button
            key={option.value}
            ref={(element) => {
              buttonRefs.current[index] = element;
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={t(option.value)}
            tabIndex={checked ? 0 : -1}
            data-sound="none"
            data-icon={option.icon}
            onKeyDown={onKeyDown}
            onClick={(event) => choose(option.value, event.currentTarget)}
            className={`theme-pill-option relative z-10 flex size-7 items-center justify-center rounded-full transition-colors duration-200 ${
              checked ? "text-fg" : "text-faint hover:text-muted"
            }`}
          >
            <BrandIcon name={option.icon} className="size-3.5" />
          </button>
        );
      })}
    </div>
  );
}
