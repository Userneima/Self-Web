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
    // globals.css picks the English faces from this; the pre-paint script in app/layout.tsx sets it first.
    document.documentElement.dataset.lang = lang;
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

const LANG_OPTIONS: { value: Lang; label: string }[] = [
  { value: "zh", label: "中" },
  { value: "en", label: "EN" },
];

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
    <div
      role="radiogroup"
      aria-label={lang === "zh" ? "切换语言" : "Switch language"}
      className={
        "inline-flex h-8 items-center rounded-full border p-[2px] transition-colors duration-150 " +
        (isLight
          ? "border-[#dfd2bc] bg-[#efe6d4]/90"
          : "border-white/25 bg-[#140e1a]/70 backdrop-blur-sm") +
        (className ? ` ${className}` : "")
      }
    >
      {LANG_OPTIONS.map((opt) => {
        const active = lang === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setLang(opt.value)}
            className={
              "inline-flex h-[26px] min-w-[30px] items-center justify-center rounded-full px-2 text-[12px] font-medium transition-colors duration-150 " +
              (active
                ? isLight
                  ? "bg-[#fffdf8] text-[#1c1814] shadow-sm"
                  : "bg-[#e6b36c]/25 text-[#fff6e8]"
                : isLight
                  ? "text-[#786c5c] hover:text-[#1c1814]"
                  : "text-[#b8afa2] hover:text-[#fff6e8]")
            }
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
