"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { BrandIcon } from "@/components/BrandIcon";
import { site } from "@/data/site";
import { playSound } from "@/lib/sound";

export function CopyEmailButton() {
  const t = useTranslations("hero");
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(site.email);
    } catch {
      return;
    }
    setCopied(true);
    playSound("copy");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <span className="copy-email-wrap relative -top-px ml-0.5 inline-flex items-center">
      <button
        type="button"
        data-sound="none"
        onClick={copy}
        aria-label={t("copyEmail")}
        className="copy-email-btn relative inline-flex size-[1.1em] items-center justify-center rounded-full text-faint transition-colors hover:text-fg"
      >
        <span className="relative inline-flex size-[0.85em] items-center justify-center">
          <BrandIcon
            name="copy"
            className={`absolute inset-0 m-auto size-full transition-opacity duration-150 ${copied ? "opacity-0" : "opacity-100"}`}
          />
          <BrandIcon
            name="check"
            className={`absolute inset-0 m-auto size-full text-lilac transition-opacity duration-150 ${copied ? "opacity-100" : "opacity-0"}`}
          />
        </span>
      </button>
      {copied ? (
        <span role="status" className="copy-toast">
          {t("emailCopied")}
        </span>
      ) : null}
    </span>
  );
}
