"use client";

import { useEffect } from "react";
import { useLang } from "@/lib/lang";

function dismiss() {
  document.documentElement.dataset.introSeen = "1";
}

export default function NameIntro() {
  const { t } = useLang();
  useEffect(() => {
    try {
      sessionStorage.setItem("stall-intro", "1");
    } catch {}
    // Also cover a slow hydration that missed the CSS animation end.
    const intro = document.querySelector(".stall-intro");
    if (intro && getComputedStyle(intro).visibility === "hidden") dismiss();
  }, []);

  return (
    <button type="button" className="stall-intro" onClick={dismiss} onAnimationEnd={dismiss}
      aria-label={t({ zh: "王愉超，章鱼烧。跳过开场", en: "Wang Yuchao, Takoyaki. Skip intro" })}>
      <span lang="zh-CN">王愉超<small>章鱼烧</small></span>
      <span lang="en">Wang Yuchao<small>Takoyaki</small></span>
    </button>
  );
}
