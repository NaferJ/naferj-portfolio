const STORAGE_KEY = "naferj-sky-paused";

let paused: boolean | null = null;
const listeners = new Set<() => void>();

function readPaused(): boolean {
  if (typeof window === "undefined") return false;
  if (paused === null) {
    try {
      paused = window.localStorage.getItem(STORAGE_KEY) === "1";
    } catch {
      paused = false;
    }
  }
  return paused;
}

export function getSkyPaused(): boolean {
  return readPaused();
}

export function getSkyPausedServer(): boolean {
  return false;
}

export function subscribeSkyPaused(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setSkyPaused(value: boolean): void {
  paused = value;
  try {
    window.localStorage.setItem(STORAGE_KEY, value ? "1" : "0");
  } catch {
    // Storage can be unavailable; the in-memory state still applies.
  }
  for (const listener of listeners) listener();
}
