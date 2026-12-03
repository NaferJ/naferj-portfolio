"use client";

import { useId } from "react";
import { fillGlyphs, strokeGlyphs } from "@/components/BrandIcon";

export type SocialIconName = "github" | "x" | "instagram" | "linkedin" | "kofi" | "mail";

const INSTAGRAM_STOPS = ["#FEDA75", "#FA7E1E", "#D62976", "#962FBF", "#4F5BD5"] as const;

function ColorGlyph({ name, gradientId }: { name: SocialIconName; gradientId: string }) {
  const common = {
    viewBox: "0 0 24 24",
    "aria-hidden": true as const,
    className: "social-color absolute inset-0 h-full w-full",
  };

  if (name === "mail") {
    return (
      <svg {...common} fill="none" stroke="var(--lilac)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d={strokeGlyphs.mail} />
      </svg>
    );
  }

  const glyph = fillGlyphs[name as keyof typeof fillGlyphs];
  if (name === "instagram") {
    return (
      <svg {...common} fill={`url(#${gradientId})`}>
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            {INSTAGRAM_STOPS.map((stop, index) => (
              <stop key={stop} offset={`${(index / (INSTAGRAM_STOPS.length - 1)) * 100}%`} stopColor={stop} />
            ))}
          </linearGradient>
        </defs>
        <path d={glyph} />
      </svg>
    );
  }

  const brandFill =
    name === "linkedin" ? "#0A66C2" : name === "kofi" ? "#FF5E5B" : "currentColor";
  return (
    <svg {...common} fill={brandFill} className={`${common.className} ${name === "github" || name === "x" ? "social-fg" : ""}`}>
      <path d={glyph} />
    </svg>
  );
}

export function SocialIcon({
  name,
  label,
  className = "size-4",
}: Readonly<{ name: SocialIconName; label?: string; className?: string }>) {
  const gradientId = `ig-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const isFill = name !== "mail";
  const glyph = isFill ? fillGlyphs[name as keyof typeof fillGlyphs] : strokeGlyphs.mail;

  return (
    <span className="social-icon group/icon relative inline-flex shrink-0">
      {isFill ? (
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className={`social-mono ${className}`}>
          <path d={glyph} />
        </svg>
      ) : (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`social-mono ${className}`}
        >
          <path d={glyph} />
        </svg>
      )}
      <ColorGlyph name={name} gradientId={gradientId} />
      {label ? <span className="social-tip">{label}</span> : null}
    </span>
  );
}
