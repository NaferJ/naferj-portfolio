export type ProjectsView = "list" | "grid";

const STORAGE_KEY = "naferj-projects-view";

let view: ProjectsView | null = null;
const listeners = new Set<() => void>();

function readView(): ProjectsView {
  if (view !== null) return view;
  if (typeof window === "undefined") return "list";
  try {
    view = window.localStorage.getItem(STORAGE_KEY) === "grid" ? "grid" : "list";
  } catch {
    view = "list";
  }
  return view;
}

export function getProjectsView(): ProjectsView {
  return readView();
}

export function getProjectsViewServer(): ProjectsView {
  return "list";
}

export function subscribeProjectsView(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setProjectsView(next: ProjectsView): void {
  view = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Storage can be unavailable; the in-memory state still applies.
  }
  for (const listener of listeners) listener();
}
