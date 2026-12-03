"use client";

import { useEffect } from "react";
import { playSound, type SoundName } from "@/lib/sound";

const SOUND_NAMES = new Set<SoundName>(["tap", "switchOn", "switchOff", "pop", "copy"]);

function soundFor(element: Element): SoundName | null {
  const override = element.getAttribute("data-sound");
  if (override === "none") return null;
  if (override && SOUND_NAMES.has(override as SoundName)) return override as SoundName;
  return "tap";
}

export function SoundEffects() {
  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const control = target.closest('a, button, [role="radio"], [role="button"]');
      if (!(control instanceof HTMLElement)) return;
      if (control.closest("[data-sound='none']")) return;
      const sound = soundFor(control);
      if (sound) playSound(sound);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  return null;
}
