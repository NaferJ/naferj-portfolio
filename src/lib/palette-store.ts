let open = false;
const listeners = new Set<() => void>();
let opener: HTMLElement | null = null;

export function getPaletteOpen(): boolean {
  return open;
}

export function getPaletteOpenServer(): boolean {
  return false;
}

export function subscribePalette(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setPaletteOpen(value: boolean): void {
  open = value;
  if (value && typeof document !== "undefined") {
    opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  }
  for (const listener of listeners) listener();
}

export function getPaletteOpener(): HTMLElement | null {
  return opener;
}
