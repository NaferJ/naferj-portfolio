"use client";

import { useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { getSkyPaused, getSkyPausedServer, setSkyPaused, subscribeSkyPaused } from "@/lib/sky-store";

export function SkyToggle() {
  const t = useTranslations("sky");
  const paused = useSyncExternalStore(subscribeSkyPaused, getSkyPaused, getSkyPausedServer);

  return (
    <button
      type="button"
      aria-pressed={paused}
      onClick={() => setSkyPaused(!paused)}
      className="text-link text-faint hover:text-fg"
    >
      {paused ? t("play") : t("pause")}
    </button>
  );
}
