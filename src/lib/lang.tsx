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

export function LangToggle({ className = "" }: { className?: string }) {
  const { lang, setLang } = useLang();
  return (
    <button
      onClick={() => setLang(lang === "zh" ? "en" : "zh")}
      aria-label={lang === "zh" ? "Switch to English" : "切换到中文"}
      className={"rounded-full border px-3 py-1 text-xs transition-colors " + className}
    >
      {lang === "zh" ? "EN" : "中文"}
    </button>
  );
}
