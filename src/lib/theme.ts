import { playSound } from "@/lib/sound";

export type ThemeChoice = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";

const THEME_KEY = "naferj-theme";
const THEME_COLORS: Record<ResolvedTheme, string> = {
  light: "#fdfcfb",
  dark: "#09080d",
};

let choice: ThemeChoice | null = null;
const listeners = new Set<() => void>();

function readChoice(): ThemeChoice {
  if (choice !== null) return choice;
  if (typeof window === "undefined") return "system";
  try {
    const value = window.localStorage.getItem(THEME_KEY);
    choice = value === "light" || value === "dark" || value === "system" ? value : "system";
  } catch {
    choice = "system";
  }
  return choice;
}

export function getThemeChoice(): ThemeChoice {
  return readChoice();
}

export function getThemeChoiceServer(): ThemeChoice {
  return "system";
}

export function subscribeThemeChoice(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setThemeChoice(next: ThemeChoice): void {
  choice = next;
  try {
    window.localStorage.setItem(THEME_KEY, next);
  } catch {
    // Storage can be unavailable (private mode); the choice still applies for this page view.
  }
  for (const listener of listeners) listener();
}

export function systemTheme(): ResolvedTheme {
  if (typeof window === "undefined") return "dark";
  return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

export function resolveTheme(value: ThemeChoice): ResolvedTheme {
  return value === "system" ? systemTheme() : value;
}

export function applyTheme(value: ThemeChoice): void {
  if (typeof document === "undefined") return;
  const resolved = resolveTheme(value);
  document.documentElement.dataset.theme = resolved;
  const meta = document.querySelector('meta[name="theme-color"]');
  meta?.setAttribute("content", THEME_COLORS[resolved]);
}

type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => unknown;
};

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function applyThemeAnimated(
  next: ThemeChoice,
  origin?: { x: number; y: number },
): void {
  const apply = () => {
    const before = document.documentElement.dataset.theme;
    setThemeChoice(next);
    applyTheme(next);
    const after = resolveTheme(next);
    if (after !== before) {
      playSound(after === "light" ? "switchOn" : "switchOff");
    }
  };

  const doc = document as ViewTransitionDocument;
  if (!origin || prefersReducedMotion() || typeof doc.startViewTransition !== "function") {
    apply();
    return;
  }

  const root = document.documentElement;
  root.style.setProperty("--vt-x", `${origin.x}px`);
  root.style.setProperty("--vt-y", `${origin.y}px`);
  doc.startViewTransition(apply);
}
