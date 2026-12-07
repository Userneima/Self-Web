"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";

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
}: {
  variant?: "dark" | "light";
  className?: string;
}) {
  const { lang, setLang } = useLang();
  const isLight = variant === "light";
  return (
    <button
      type="button"
      onClick={() => setLang(lang === "zh" ? "en" : "zh")}
      aria-label={lang === "zh" ? "Switch to English" : "切换到中文"}
      className={
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium tracking-[0.04em] transition-all duration-200 " +
        (isLight
          ? "border-[#dfd6c6] bg-[#faf6ee]/80 text-[#5c5346] hover:border-[#bba98c] hover:text-[#171512] "
          : "border-white/25 bg-[#140e1a]/65 text-[#efe8dc] backdrop-blur-sm hover:border-[#e6b36c]/60 hover:text-[#fff6e8] ") +
        className
      }
    >
      <span className={lang === "zh" ? (isLight ? "text-[#171512]" : "text-[#fff6e8]") : "opacity-45"}>中</span>
      <span aria-hidden className="opacity-30">/</span>
      <span className={lang === "en" ? (isLight ? "text-[#171512]" : "text-[#fff6e8]") : "opacity-45"}>EN</span>
    </button>
  );
}
