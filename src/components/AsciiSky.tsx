"use client";

import { useEffect, useRef, useState } from "react";
import { AsciiSkyRenderer } from "@/lib/ascii-sky";
import { getSkyPaused, subscribeSkyPaused } from "@/lib/sky-store";

type AsciiSkyProps = {
  className?: string;
  imageSrc?: string;
  focusX?: number;
  focusY?: number;
  zoom?: number;
  drift?: boolean;
  driftScale?: number;
};

const FRAME_MS = 1000 / 24;

export function AsciiSky({ className, imageSrc, focusX, focusY, zoom, drift, driftScale }: AsciiSkyProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const renderer = new AsciiSkyRenderer(canvas, { imageSrc, focusX, focusY, zoom, drift, driftScale });
    let disposed = false;
    let raf = 0;
    let lastFrame = -FRAME_MS * 2;
    let startTime = 0;
    let currentT = 8;
    let intersecting = true;
    let ready = false;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (now - lastFrame < FRAME_MS) return;
      lastFrame = now;
      currentT = (now - startTime) / 1000;
      renderer.renderFrame(currentT);
    };

    const renderStatic = () => {
      if (ready) renderer.renderFrame(currentT);
    };

    const sync = () => {
      const shouldRun =
        ready && !disposed && !reducedMotion && intersecting && !document.hidden && !getSkyPaused();
      if (shouldRun && raf === 0) {
        startTime = performance.now() - currentT * 1000;
        lastFrame = -FRAME_MS * 2;
        raf = requestAnimationFrame(frame);
      } else if (!shouldRun && raf !== 0) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };

    const resizeObserver = new ResizeObserver(() => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (width <= 0 || height <= 0) return;
      renderer.resize(width, height);
      if (reducedMotion || getSkyPaused() || raf === 0) renderStatic();
      sync();
    });
    resizeObserver.observe(canvas);

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        intersecting = entries[0]?.isIntersecting ?? true;
        sync();
      },
      { threshold: 0 },
    );
    intersectionObserver.observe(canvas);

    const onVisibilityChange = () => sync();
    document.addEventListener("visibilitychange", onVisibilityChange);

    const themeObserver = new MutationObserver(() => {
      const theme = document.documentElement.dataset.theme === "light" ? "light" : "dark";
      renderer.setTheme(theme);
      if (reducedMotion || getSkyPaused() || raf === 0) renderStatic();
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    const unsubscribe = subscribeSkyPaused(sync);

    renderer
      .init()
      .then(() => {
        if (disposed) return;
        ready = true;
        const width = canvas.clientWidth;
        const height = canvas.clientHeight;
        if (width > 0 && height > 0) renderer.resize(width, height);
        const theme = document.documentElement.dataset.theme === "light" ? "light" : "dark";
        renderer.setTheme(theme);
        if (reducedMotion) renderer.renderFrame(currentT);
        setShown(true);
        sync();
      })
      .catch(() => {
        // The placeholder stays visible when the artwork cannot be decoded.
      });

    return () => {
      disposed = true;
      if (raf !== 0) cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      themeObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      unsubscribe();
    };
  }, [imageSrc, focusX, focusY, zoom, drift, driftScale]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`absolute inset-0 h-full w-full ${className ?? ""} ${shown ? "opacity-100" : "opacity-0"} transition-opacity duration-700`}
    />
  );
}
