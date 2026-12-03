"use client";

import { useEffect, useRef } from "react";

export function HeatmapTips() {
  const tipRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const tip = document.createElement("div");
    tip.className = "hm-tip-card";
    tip.setAttribute("aria-hidden", "true");
    document.body.appendChild(tip);
    tipRef.current = tip;

    let current: HTMLElement | null = null;

    const hide = () => {
      current = null;
      tip.classList.remove("is-visible");
    };

    const onPointerOver = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const cell = target.closest<HTMLElement>(".hm-cell[data-tip]");
      if (!cell) {
        if (current) hide();
        return;
      }
      if (cell === current) return;
      current = cell;
      const text = cell.getAttribute("data-tip") ?? "";
      tip.textContent = text;
      const rect = cell.getBoundingClientRect();
      tip.classList.add("is-visible");
      const tipWidth = tip.offsetWidth || 160;
      const tipHeight = tip.offsetHeight || 26;
      let x = rect.left + rect.width / 2 - tipWidth / 2;
      let y = rect.bottom + 6;
      x = Math.max(8, Math.min(x, window.innerWidth - tipWidth - 8));
      if (y + tipHeight > window.innerHeight - 8) y = rect.top - tipHeight - 6;
      tip.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    };

    const onPointerOut = (event: PointerEvent) => {
      const next = event.relatedTarget;
      if (current && next instanceof Node && current.contains(next)) return;
      if (next instanceof Element && next.closest(".hm-cell[data-tip]")) return;
      hide();
    };

    const onScroll = () => hide();

    document.addEventListener("pointerover", onPointerOver, { passive: true });
    document.addEventListener("pointerout", onPointerOut, { passive: true });
    window.addEventListener("scroll", onScroll, { capture: true, passive: true });

    return () => {
      document.removeEventListener("pointerover", onPointerOver);
      document.removeEventListener("pointerout", onPointerOut);
      window.removeEventListener("scroll", onScroll, true);
      tip.remove();
      tipRef.current = null;
    };
  }, []);

  return null;
}
