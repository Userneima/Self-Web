"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import RubberSegment from "@/components/motion/RubberSegment";

// Chinese and English live side by side in the content files as { zh, en }.
// The page is exported in Chinese; on load we switch to English if the visitor
// chose it before, or if their browser isn't set to Chinese.

export type Lang = "zh" | "en";
export type T = { zh: string; en: string };

const KEY = "lang";

const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({
  lang: "zh",
  setLang: () => {},
});

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("zh");

  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(KEY);
    } catch {}
    if (saved === "zh" || saved === "en") setLangState(saved);
    else if (!navigator.language.toLowerCase().startsWith("zh")) setLangState("en");
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem(KEY, l);
    } catch {}
  }, []);

  return <Ctx.Provider value={{ lang, setLang }}>{children}</Ctx.Provider>;
}

export function useLang() {
  const { lang, setLang } = useContext(Ctx);
  const t = useCallback((x: T) => x[lang], [lang]);
  return { lang, setLang, t };
}

/** Keeps the browser tab title aligned with the active language. */
export function usePageTitle(title: T) {
  const { lang } = useLang();
  const next = lang === "zh" ? title.zh : title.en;
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      document.title = next;
    });
    return () => cancelAnimationFrame(id);
  }, [next]);
}

export function LangToggle({
  variant = "dark",
  className = "",
  "aria-describedby": ariaDescribedBy,
}: {
  variant?: "dark" | "light";
  className?: string;
  "aria-describedby"?: string;
}) {
  const { lang, setLang } = useLang();
  const isLight = variant === "light";
  return (
    <RubberSegment
      items={[
        { value: "zh", label: "中" },
        { value: "en", label: "EN" },
      ]}
      value={lang}
      onChange={(v) => setLang(v as Lang)}
      size="sm"
      radius={999}
      inset={2}
      equalSlots
      stretch={75}
      squash={2}
      draggable={false}
      aria-label={lang === "zh" ? "切换语言" : "Switch language"}
      aria-describedby={ariaDescribedBy}
      trackColor={isLight ? "rgba(235, 224, 204, 0.85)" : "rgba(20, 14, 26, 0.72)"}
      thumbColor={isLight ? "#fffdf8" : "rgba(230, 179, 108, 0.24)"}
      textColor={isLight ? "#7c7061" : "#b8afa2"}
      activeTextColor={isLight ? "#1c1814" : "#fff6e8"}
      className={
        "border " +
        (isLight ? "border-[#dfd2bc] " : "border-white/25 backdrop-blur-sm ") +
        className
      }
    />
  );
}
