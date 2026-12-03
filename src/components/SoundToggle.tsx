"use client";

import { useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { isSoundMuted, isSoundMutedServer, setSoundMuted, subscribeSoundMuted } from "@/lib/sound";

export function SoundToggle() {
  const t = useTranslations("sound");
  const muted = useSyncExternalStore(subscribeSoundMuted, isSoundMuted, isSoundMutedServer);
  const on = !muted;

  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? t("mute") : t("unmute")}
      onClick={() => setSoundMuted(on)}
      className="sound-toggle relative flex size-7 items-center justify-center rounded-full text-faint transition-colors hover:text-fg"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-4"
      >
        <path d="M11 5 6.5 9H3v6h3.5L11 19V5z" fill="currentColor" stroke="none" />
        <path className="snd-wave" d="M15.5 8.8a4.4 4.4 0 0 1 0 6.4" />
        <path className="snd-wave" d="M18.4 6.2a8.6 8.6 0 0 1 0 11.6" />
        <path className="snd-mute" d="M22 9.2l-5.8 5.8M16.2 9.2l5.8 5.8" />
      </svg>
    </button>
  );
}
