"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import {
  applyTheme,
  getThemeChoice,
  getThemeChoiceServer,
  setThemeChoice,
  subscribeThemeChoice,
  type ThemeChoice,
} from "@/lib/theme";

const OPTIONS: ThemeChoice[] = ["system", "light", "dark"];

export function ThemeMenu() {
  const t = useTranslations("theme");
  const choice = useSyncExternalStore(subscribeThemeChoice, getThemeChoice, getThemeChoiceServer);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    applyTheme(getThemeChoice());
    const media = window.matchMedia("(prefers-color-scheme: light)");
    const onMediaChange = () => {
      if (getThemeChoice() === "system") applyTheme("system");
    };
    media.addEventListener("change", onMediaChange);
    return () => media.removeEventListener("change", onMediaChange);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const selected = menuRef.current?.querySelector<HTMLElement>('[aria-checked="true"]');
    (selected ?? menuRef.current?.querySelector<HTMLElement>("button"))?.focus();
  }, [open]);

  const choose = (next: ThemeChoice) => {
    setThemeChoice(next);
    applyTheme(next);
    setOpen(false);
    buttonRef.current?.focus();
  };

  const onMenuKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const items = [...(menuRef.current?.querySelectorAll<HTMLElement>("button") ?? [])];
    const index = items.indexOf(document.activeElement as HTMLElement);
    const next =
      event.key === "ArrowDown"
        ? (index + 1) % items.length
        : (index - 1 + items.length) % items.length;
    items[next]?.focus();
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${t("label")}: ${t(choice)}`}
        onClick={() => setOpen((value) => !value)}
        className="flex items-center gap-1.5 text-[13px] text-muted transition-colors hover:text-fg"
      >
        <span className="lowercase">{t(choice)}</span>
        <svg width="9" height="9" viewBox="0 0 10 10" fill="none" aria-hidden="true" className="opacity-60">
          <path d="M2 3.5 5 6.5 8 3.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open ? (
        <div
          ref={menuRef}
          role="menu"
          aria-label={t("label")}
          onKeyDown={onMenuKeyDown}
          className="absolute right-0 top-full z-50 mt-2 w-36 rounded-lg border border-line bg-bg p-1 shadow-[0_12px_32px_rgb(0_0_0/0.35)]"
        >
          {OPTIONS.map((option) => (
            <button
              key={option}
              type="button"
              role="menuitemradio"
              aria-checked={choice === option}
              onClick={() => choose(option)}
              className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-[13px] text-muted transition-colors hover:bg-surface hover:text-fg"
            >
              {t(option)}
              {choice === option ? (
                <svg width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden="true" className="text-lilac">
                  <path d="M2 6.5 4.8 9 10 3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ) : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
