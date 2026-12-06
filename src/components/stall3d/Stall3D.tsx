"use client";

// The 3D landing page. Owns hover/zoom/sound state and navigation, and draws
// the HTML around the canvas (header, footer, keyboard buttons). Falls back to
// the 2D SVG stall when the browser can't do WebGL.

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type * as THREE from "three";
import Stall from "@/components/Stall";
import { BallLabel, StallFooter, StallHeader, ballData, menuItems, sizzle } from "@/components/stall-shared";
import { useLang } from "@/lib/lang";

const Scene = dynamic(() => import("./Scene"), { ssr: false });

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export default function Stall3D() {
  const router = useRouter();
  const { lang, t } = useLang();
  const reduce = Boolean(useReducedMotion());
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [font, setFont] = useState("serif");
  const [hover, setHover] = useState<number | null>(null);
  const [zoomTo, setZoomTo] = useState<THREE.Vector3 | null>(null);
  const [sound, setSound] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  const timer = useRef<number | null>(null);
  // Ball a touch tap has already opened the label for (see tapBall).
  const armed = useRef<number | null>(null);
  const fontProbe = useRef<HTMLSpanElement>(null);

  useEffect(() => setWebgl(hasWebGL()), []);
  useEffect(() => () => void (timer.current && window.clearTimeout(timer.current)), []);

  // Sign text is drawn onto canvases, so wait for the page serif to load the
  // glyphs we need, then redraw with it.
  useEffect(() => {
    const el = fontProbe.current;
    if (!el) return;
    const family = getComputedStyle(el).fontFamily;
    const sample = "章鱼烧王愉超的摊子点我看简历现烤作品每一颗都是自己做今日菜单我故事联系Takoyaki";
    Promise.all([document.fonts.load(`700 64px ${family}`, sample), document.fonts.load(`500 64px ${family}`, sample)])
      .catch(() => undefined)
      .then(() => setFont(family));
  }, [webgl]);

  const balls = useMemo(() => ballData.map((b) => ({ done: Boolean(b.slug), label: b.title ?? "" })), []);
  const info = useMemo(() => ({ lang, t, font, reduce }), [lang, t, font, reduce]);

  function hoverBall(i: number | null) {
    if (i !== null && i !== hover && sound && audio.current && ballData[i].slug) sizzle(audio.current);
    setHover(i);
  }

  function go(href: string, at: THREE.Vector3 | null) {
    if (href.startsWith("mailto:")) {
      window.location.href = href;
      return;
    }
    if (reduce || !at) {
      router.push(href);
      return;
    }
    if (timer.current) window.clearTimeout(timer.current);
    setZoomTo(at);
    router.prefetch(href);
    timer.current = window.setTimeout(() => router.push(href), 850);
  }

  // On touch screens the first tap shows the label, the second opens the project.
  // Tracked apart from `hover` because a tap also fires pointer-over first.
  function tapBall(i: number, at: THREE.Vector3 | null) {
    const b = ballData[i];
    const touch = window.matchMedia("(hover: none)").matches;
    if (!b.slug || (touch && armed.current !== i)) {
      armed.current = i;
      hoverBall(i);
      return;
    }
    go(`/p/${b.slug}`, at);
  }

  function toggleSound() {
    if (!audio.current) audio.current = new AudioContext();
    const next = !sound;
    setSound(next);
    if (next) sizzle(audio.current);
  }

  if (webgl === false) return <Stall />;

  return (
    <main className="relative flex h-[100svh] flex-col overflow-hidden bg-[#1b1020] text-[#f2ede4]">
      <span ref={fontProbe} aria-hidden className="font-serif-zh pointer-events-none absolute opacity-0">
        字
      </span>
      <StallHeader sound={sound} onToggleSound={toggleSound} />

      <div className="flex-1" />
      {/* The canvas fills the whole screen behind the header and footer. */}
      <div className="absolute inset-0">
        {webgl && (
          <Scene
            info={info}
            balls={balls}
            hover={hover}
            label={hover !== null ? <BallLabel ball={ballData[hover]} /> : null}
            menu={menuItems}
            zoomTo={zoomTo}
            onHover={(i) => {
              // A real mouse hover; touch taps go through tapBall instead.
              if (window.matchMedia("(hover: hover)").matches) hoverBall(i);
            }}
            onBall={(i, at) => tapBall(i, at)}
            onSign={(at) => go("/resume", at)}
            onMenu={(href, at) => go(href, at)}
            onMiss={() => {
              armed.current = null;
              setHover(null);
            }}
          />
        )}

        {/* Keyboard and screen-reader path: the same actions as plain buttons,
            shown only while one of them has focus. */}
        <nav aria-label={t({ zh: "摊子上能点的东西", en: "Things on the stall" })} className="absolute bottom-20 left-1/2 flex -translate-x-1/2 gap-2">
          <button className="sr-only rounded bg-black/70 px-3 py-1 text-sm focus-visible:not-sr-only" onClick={() => go("/resume", null)}>
            {t({ zh: "招牌：看简历", en: "Signboard: open resume" })}
          </button>
          {ballData.map(
            (b, i) =>
              b.slug && (
                <button
                  key={b.slug}
                  className="sr-only rounded bg-black/70 px-3 py-1 text-sm focus-visible:not-sr-only"
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(null)}
                  onClick={() => go(`/p/${b.slug}`, null)}
                >
                  {t({ zh: `章鱼烧：${b.title}`, en: `Takoyaki: ${b.title}` })}
                </button>
              ),
          )}
          {menuItems.map((m) => (
            <button key={m.href} className="sr-only rounded bg-black/70 px-3 py-1 text-sm focus-visible:not-sr-only" onClick={() => go(m.href, null)}>
              {t(m.label)}
            </button>
          ))}
        </nav>
      </div>

      <StallFooter />

      {/* Fade to the resume's paper colour at the end of the push-in. */}
      <AnimatePresence>
        {zoomTo && (
          <motion.div
            className="pointer-events-none fixed inset-0 z-50 bg-[#fdfcf9]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4, delay: 0.45 }}
          />
        )}
      </AnimatePresence>
    </main>
  );
}
