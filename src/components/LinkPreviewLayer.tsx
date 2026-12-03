"use client";

import { useEffect, useRef, useState } from "react";
import { BrandIcon } from "@/components/BrandIcon";
import { getLinkPreview, type LinkPreview } from "@/data/link-previews";

const CARD_WIDTH = 300;
const OFFSET_X = 18;
const OFFSET_Y = 20;
const EDGE = 8;

function PreviewImage({ src }: { readonly src: string }) {
  const [current, setCurrent] = useState(src);
  const [previous, setPrevious] = useState<string | null>(null);
  const [seenSrc, setSeenSrc] = useState(src);

  // Adjust state during render when the source changes (React-sanctioned
  // derived-state pattern) so the outgoing image can cross-fade out.
  if (seenSrc !== src) {
    setSeenSrc(src);
    setPrevious(current);
    setCurrent(src);
  }

  useEffect(() => {
    if (!previous) return;
    const id = window.setTimeout(() => setPrevious(null), 280);
    return () => window.clearTimeout(id);
  }, [previous]);

  return (
    <div className="lp-media">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {previous ? <img src={previous} alt="" aria-hidden="true" className="lp-img lp-img-out" /> : null}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img key={current} src={current} alt="" className="lp-img lp-img-in" />
    </div>
  );
}

function SiteBody({ preview }: { readonly preview: LinkPreview }) {
  return (
    <>
      {preview.image ? <PreviewImage src={preview.image} /> : null}
      <div className="lp-foot">
        <BrandIcon name={preview.domain === "github.com" ? "github" : "globe"} className="size-3.5 shrink-0 text-faint" />
        <span className="lp-title">{preview.title}</span>
        <span className="lp-domain">{preview.domain}</span>
      </div>
    </>
  );
}

export function LinkPreviewLayer() {
  const [preview, setPreview] = useState<LinkPreview | null>(null);
  const [shown, setShown] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const anchorRef = useRef<HTMLAnchorElement | null>(null);
  const hideTimer = useRef(0);
  const finePointer = useRef(false);
  const reducedMotion = useRef(false);
  const pos = useRef({ x: -9999, y: -9999, mx: 0, my: 0, px: 0, tilt: 0, raf: 0, running: false });

  useEffect(() => {
    const fineQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      finePointer.current = fineQuery.matches;
      reducedMotion.current = motionQuery.matches;
    };
    sync();
    fineQuery.addEventListener("change", sync);
    motionQuery.addEventListener("change", sync);

    const p = pos.current;

    const tick = () => {
      p.running = false;
      const anchor = anchorRef.current;
      const card = cardRef.current;
      if (!anchor || !card) return;
      const w = card.offsetWidth || CARD_WIDTH;
      const h = card.offsetHeight || 220;
      let dx = p.mx + OFFSET_X;
      let dy = p.my + OFFSET_Y;
      if (dx + w > window.innerWidth - EDGE) dx = p.mx - w - OFFSET_X;
      if (dy + h > window.innerHeight - EDGE) dy = p.my - h - OFFSET_Y;
      dx = Math.max(EDGE, Math.min(dx, window.innerWidth - w - EDGE));
      dy = Math.max(EDGE, Math.min(dy, window.innerHeight - h - EDGE));
      if (reducedMotion.current) {
        p.x = dx;
        p.y = dy;
        p.tilt = 0;
      } else {
        const vx = p.x - p.px;
        p.px = p.x;
        p.x += (dx - p.x) * 0.16;
        p.y += (dy - p.y) * 0.16;
        const targetTilt = Math.max(-6, Math.min(6, vx * 0.45));
        p.tilt += (targetTilt - p.tilt) * 0.18;
      }
      card.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
      if (innerRef.current && !reducedMotion.current) {
        innerRef.current.style.transform = `perspective(800px) rotateY(${p.tilt}deg)`;
      } else if (innerRef.current) {
        innerRef.current.style.transform = "none";
      }
      if (Math.abs(dx - p.x) > 0.4 || Math.abs(dy - p.y) > 0.4 || Math.abs(p.tilt) > 0.05) {
        p.raf = requestAnimationFrame(tick);
        p.running = true;
      }
    };

    const ensureLoop = () => {
      if (!p.running) {
        p.running = true;
        p.raf = requestAnimationFrame(tick);
      }
    };

    const show = (item: LinkPreview, anchor: HTMLAnchorElement, x: number, y: number) => {
      window.clearTimeout(hideTimer.current);
      anchorRef.current = anchor;
      setPreview(item);
      setShown(true);
      // Snap to the first target so the card never flashes at the origin.
      const w = CARD_WIDTH;
      const h = 220;
      let dx = x + OFFSET_X;
      let dy = y + OFFSET_Y;
      if (dx + w > window.innerWidth - EDGE) dx = x - w - OFFSET_X;
      if (dy + h > window.innerHeight - EDGE) dy = y - h - OFFSET_Y;
      p.x = Math.max(EDGE, Math.min(dx, window.innerWidth - w - EDGE));
      p.y = Math.max(EDGE, Math.min(dy, window.innerHeight - h - EDGE));
      p.px = p.x;
      p.tilt = 0;
      p.mx = x;
      p.my = y;
      cardRef.current?.style.setProperty("transform", `translate3d(${p.x}px, ${p.y}px, 0)`);
      ensureLoop();
    };

    const hide = () => {
      anchorRef.current = null;
      setShown(false);
      window.clearTimeout(hideTimer.current);
      hideTimer.current = window.setTimeout(() => setPreview(null), 160);
    };

    const onPointerOver = (event: PointerEvent) => {
      if (!finePointer.current) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest("a[data-preview][href]");
      if (!(anchor instanceof HTMLAnchorElement)) {
        if (anchorRef.current) hide();
        return;
      }
      if (anchor === anchorRef.current) return;
      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#")) {
        hide();
        return;
      }
      const item = getLinkPreview(href);
      if (!item) {
        hide();
        return;
      }
      show(item, anchor, event.clientX, event.clientY);
    };

    const onPointerOut = (event: PointerEvent) => {
      const anchor = anchorRef.current;
      if (!anchor) return;
      const next = event.relatedTarget;
      if (next instanceof Node && anchor.contains(next)) return;
      // Another link takes over through pointerover; hiding here would flicker.
      if (next instanceof Element && next.closest("a[href]")) return;
      hide();
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!finePointer.current || !anchorRef.current) return;
      p.mx = event.clientX;
      p.my = event.clientY;
      ensureLoop();
    };

    const onDismiss = () => hide();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && anchorRef.current) hide();
    };

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerover", onPointerOver);
    document.addEventListener("pointerout", onPointerOut);
    document.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerdown", onDismiss, true);
    window.addEventListener("scroll", onDismiss, { capture: true, passive: true });

    return () => {
      fineQuery.removeEventListener("change", sync);
      motionQuery.removeEventListener("change", sync);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerover", onPointerOver);
      document.removeEventListener("pointerout", onPointerOut);
      document.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerdown", onDismiss, true);
      window.removeEventListener("scroll", onDismiss, true);
      cancelAnimationFrame(p.raf);
      window.clearTimeout(hideTimer.current);
    };
  }, []);

  return (
    <div
      ref={cardRef}
      data-preview-layer
      aria-hidden="true"
      className={`link-preview-card ${shown ? "is-shown" : ""}`}
      style={{ transform: "translate3d(-9999px, -9999px, 0)" }}
    >
      <div ref={innerRef} className="lp-card-inner">
        {preview ? <SiteBody preview={preview} /> : null}
      </div>
    </div>
  );
}
