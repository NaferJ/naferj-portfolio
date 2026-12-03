"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";

const INTERVAL_MS = 2600;

export function Greeting() {
  const t = useTranslations("greeting");
  const locale = useLocale();
  const words = locale === "es" ? [t("hola"), t("hello")] : [t("hello"), t("hola")];
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      setIndex((value) => (value + 1) % words.length);
    }, INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [words.length]);

  return (
    <>
      <p className="hero-in text-[13px] font-medium text-faint" aria-hidden="true">
        <span className="greeting-words">
          {words.map((word, wordIndex) => (
            <span key={word} className={`greeting-word ${wordIndex === index ? "is-on" : ""}`}>
              {word}
            </span>
          ))}
        </span>
      </p>
      <span className="sr-only">{words[0]}</span>
    </>
  );
}
