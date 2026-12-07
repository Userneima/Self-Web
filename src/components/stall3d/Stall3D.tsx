"use client";

// The 3D landing page. Owns hover/zoom/sound/day-night state and navigation,
// and draws the HTML around the canvas (header, footer, keyboard buttons).
// Falls back to the 2D SVG stall when the browser can't do WebGL.

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { Component, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import StallFallback from "@/components/StallFallback";
import ContactCardModal from "@/components/ContactCardModal";
import {
  BallLabel,
  CONTACT_ACTION,
  StallFooter,
  StallHeader,
  griddleSlots,
  menuItems,
  type StallView,
} from "@/components/stall-shared";
import { useAudio } from "@/lib/audio";
import { useLang, usePageTitle } from "@/lib/lang";
import { useReducedMotion } from "@/lib/reducedMotion";
import { flavorBySlug } from "./config";
import { slotPosition } from "./parts/Griddle";
import { resetHoverCursor } from "./cursor";
import "./signboard-fonts.css";
import {
  getCelestialProgress,
  getLocalHours,
  getNaturalMode,
  readStoredMode,
  writeStoredMode,
  type DayNightMode,
} from "./timeOfDay";

const Scene = dynamic(() => import("./Scene"), { ssr: false });

// If the 3D scene throws (old browser, GPU driver trouble, a missing canvas
// API), swap to the 2D stall instead of showing Next's error page.
class SceneBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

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
  const reduce = useReducedMotion();
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [sceneReady, setSceneReady] = useState(false);
  const [serifFont, setSerifFont] = useState("serif");
  const [displayFontsReady, setDisplayFontsReady] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const [view, setView] = useState<StallView>("overview");
  const [zoomTo, setZoomTo] = useState<THREE.Vector3 | null>(null);
  const [contactOpen, setContactOpen] = useState(false);
  const [mode, setMode] = useState<DayNightMode>("night");
  const [realHours, setRealHours] = useState<number>(21);
  const { setMood, playSizzle, playWoodTap } = useAudio();
  const manual = useRef(false);
  const timer = useRef<number | null>(null);
  // Ball a touch tap has already opened the label for (see tapBall).
  const armed = useRef<number | null>(null);
  // Set by a ball tap during the current click inside the 3D stage, so the stage's
  // click handler (which runs after the 3D scene's) knows not to close that card.
  const ballTapped = useRef(false);
  const lastPointerType = useRef<string>("");
  const fontProbe = useRef<HTMLSpanElement>(null);

  usePageTitle({ zh: "王愉超", en: "Wang Yuchao" });

  useEffect(() => setWebgl(hasWebGL()), []);
  useEffect(() => () => void (timer.current && window.clearTimeout(timer.current)), []);

  useEffect(() => {
    const syncHash = () => setContactOpen(window.location.hash === CONTACT_ACTION);
    syncHash();
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, []);

  // Resolve initial day/night from localStorage override or visitor's local clock,
  // and refresh the clock position every minute.
  useEffect(() => {
    const syncClock = () => {
      const nowHours = getLocalHours();
      setRealHours(nowHours);
      const stored = readStoredMode();
      setMode(stored ?? getNaturalMode(nowHours));
    };
    syncClock();
    const id = window.setInterval(() => {
      const nowHours = getLocalHours();
      setRealHours(nowHours);
      // `manual` covers browsers where storage is blocked, so the minute tick
      // doesn't undo a switch the visitor just made.
      if (!manual.current && !readStoredMode()) setMode(getNaturalMode(nowHours));
    }, 60_000);
    return () => window.clearInterval(id);
  }, []);

  // Sign, plaque, chalkboard, and hanging-tag text is drawn onto canvases, so
  // wait for the calligraphy/hand-script fonts and serif arrow fallback to load
  // all required glyphs before drawing crisply.
  useEffect(() => {
    const el = fontProbe.current;
    if (!el) return;
    const family = getComputedStyle(el).fontFamily;
    if (!document.fonts?.load) {
      setSerifFont(family); // no Font Loading API: draw with whatever has loaded
      setDisplayFontsReady(true);
      return;
    }
    const sampleZh = "章鱼烧作品今日菜单简历我的故事联系我";
    const sampleEn = "Takoyaki Works Menu Resume My story Contact";
    Promise.all([
      document.fonts.load(`400 64px ${family}`, "→"),
      document.fonts.load('400 120px "Ma Shan Zheng"', sampleZh),
      document.fonts.load('400 120px "Kaushan Script"', sampleEn),
    ])
      .catch(() => undefined)
      .then(() => {
        setSerifFont(family);
        setDisplayFontsReady(true);
      });
  }, [webgl]);

  const isDay = mode === "day";
  // The inline script in app/layout.tsx sets this before first paint; keep it in
  // step with toggles and audio mood so colors and BGM filter stay aligned.
  useEffect(() => {
    document.documentElement.dataset.time = mode;
    setMood(mode);
  }, [mode, setMood]);
  const celestialProgress = useMemo(() => getCelestialProgress(realHours, mode), [realHours, mode]);

  const toggleDayNight = useCallback(() => {
    setMode((prev) => {
      const next: DayNightMode = prev === "day" ? "night" : "day";
      writeStoredMode(next);
      manual.current = true;
      return next;
    });
  }, []);

  const balls = useMemo(
    () =>
      griddleSlots.map((s) => ({
        slug: s.slug,
        done: Boolean(s.slug),
        label: s.title ?? "",
        row: s.row,
        col: s.col,
        chefFlip: s.chefFlip,
      })),
    [],
  );
  const cookedSlots = useMemo(
    () =>
      griddleSlots
        .map((s, idx) => ({ slot: s, idx }))
        .filter((item): item is { slot: (typeof griddleSlots)[number] & { slug: string; title: string }; idx: number } =>
          Boolean(item.slot.slug && item.slot.title),
        ),
    [],
  );
  const stallFont = useMemo(() => {
    if (!displayFontsReady) return serifFont;
    return lang === "zh" ? `"Ma Shan Zheng", ${serifFont}` : `"Kaushan Script", ${serifFont}`;
  }, [displayFontsReady, lang, serifFont]);
  const info = useMemo(
    () => ({ lang, t, font: stallFont, reduce, mode, isDay, celestialProgress }),
    [lang, t, stallFont, reduce, mode, isDay, celestialProgress],
  );
  const handleSceneReady = useCallback(() => setSceneReady(true), []);

  const toggleView = useCallback(() => {
    playWoodTap();
    armed.current = null;
    setHover(null);
    resetHoverCursor();
    setView((prev) => (prev === "overview" ? "counter" : "overview"));
  }, [playWoodTap]);

  const enterCounter = useCallback(() => {
    playWoodTap();
    armed.current = null;
    setHover(null);
    resetHoverCursor();
    setView("counter");
  }, [playWoodTap]);

  useEffect(() => {
    if (contactOpen || view !== "counter") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        armed.current = null;
        setHover(null);
        resetHoverCursor();
        setView("overview");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [contactOpen, view]);

  const openContact = useCallback(() => {
    armed.current = null;
    setHover(null);
    resetHoverCursor();
    setContactOpen(true);
    try {
      if (window.location.hash !== CONTACT_ACTION) window.history.replaceState(null, "", CONTACT_ACTION);
    } catch {}
  }, []);

  const closeContact = useCallback(() => {
    setContactOpen(false);
    try {
      if (window.location.hash === CONTACT_ACTION) {
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
      }
    } catch {}
  }, []);

  function hoverBall(i: number | null) {
    if (i !== null && i !== hover && griddleSlots[i]?.slug) playSizzle();
    setHover(i);
  }

  function go(href: string, at: THREE.Vector3 | null) {
    playWoodTap();
    if (href === CONTACT_ACTION) {
      openContact();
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

  function isTouchInput(pointerType?: string) {
    return pointerType === "touch" || window.matchMedia("(hover: none)").matches;
  }

  // On touch screens (or touch taps on hybrid devices) the first tap shows the label, the second opens the project.
  // Tracked apart from `hover` because a tap also fires pointer-over first.
  function tapBall(i: number, at: THREE.Vector3 | null, fromCanvas = true, pointerType?: string) {
    if (fromCanvas) ballTapped.current = true;
    const b = griddleSlots[i];
    const touch = isTouchInput(pointerType ?? lastPointerType.current);
    if (!b?.slug || (touch && armed.current !== i)) {
      armed.current = i;
      hoverBall(i);
      return;
    }
    go(`/p/${b.slug}`, at);
  }

  if (webgl === false) return <StallFallback />;

  return (
    <main
      onPointerDown={(e) => {
        lastPointerType.current = e.pointerType;
      }}
      className="relative flex h-[100svh] flex-col overflow-hidden transition-colors duration-500"
      style={{
        // CSS variables (globals.css) so the pre-hydration script picks day or
        // night before React runs; otherwise a daytime visit flashes dark first.
        backgroundColor: "var(--stall-bg)",
        color: "var(--stall-ink)",
      }}
    >
      {/* Subtle atmospheric glow behind the canvas while WebGL boots. */}
      <div
        aria-hidden
        className={
          "pointer-events-none absolute inset-0 transition-opacity duration-700 " +
          (sceneReady ? "opacity-0" : "opacity-100")
        }
        style={{
          background: isDay
            ? "radial-gradient(ellipse 60% 48% at 50% 42%, rgba(255,244,210,0.42), rgba(146,203,242,0) 74%)"
            : "radial-gradient(ellipse 55% 42% at 50% 52%, rgba(232,126,56,0.16), rgba(20,16,32,0) 72%)",
        }}
      />

      <span ref={fontProbe} aria-hidden className="font-serif-zh pointer-events-none absolute opacity-0">
        字A
      </span>
      <StallHeader isDay={isDay} />

      <div className="flex-1" />

      {/* Full-bleed 3D stage behind the translucent header and footer. Props stop
          the 3D click from reaching onPointerMissed, so on touch screens a tap on
          a lantern or stool closes an open ball card here instead. */}
      <div
        className="absolute inset-0"
        onClick={() => {
          const tappedBall = ballTapped.current;
          ballTapped.current = false;
          if (tappedBall || armed.current === null) return;
          if (!isTouchInput(lastPointerType.current)) return;
          armed.current = null;
          setHover(null);
        }}
      >
        {webgl && (
          <SceneBoundary onError={() => setWebgl(false)}>
            <Scene
              info={info}
              view={view}
              balls={balls}
              hover={hover}
              label={
                hover !== null && griddleSlots[hover] ? (
                  <BallLabel
                    ball={griddleSlots[hover]}
                    translate={t}
                    onOpen={
                      griddleSlots[hover].slug
                        ? () => {
                            const s = griddleSlots[hover]!;
                            go(`/p/${s.slug}`, new THREE.Vector3(...slotPosition(s.row, s.col)));
                          }
                        : undefined
                    }
                  />
                ) : null
              }
              menu={menuItems}
              zoomTo={zoomTo}
              onHover={(i) => {
                // Real mouse hover; touch taps go through tapBall instead.
                if (window.matchMedia("(hover: hover)").matches) hoverBall(i);
              }}
              onBall={(i, at) => tapBall(i, at)}
              onEnterCounter={enterCounter}
              onSign={(at) => go("/resume", at)}
              onMenu={(href, at) => go(href, at)}
              onToggleDayNight={toggleDayNight}
              onMiss={() => {
                armed.current = null;
                setHover(null);
                if (view === "counter" && window.matchMedia("(hover: hover)").matches) {
                  setView("overview");
                }
              }}
              onReady={handleSceneReady}
            />
          </SceneBoundary>
        )}

        {/* Keyboard and screen-reader path: the same stall actions as plain buttons,
            shown cleanly above the footer whenever focused via keyboard. */}
        <nav
          aria-label={t({ zh: "摊子上能点的东西", en: "Things on the stall" })}
          className="absolute bottom-24 left-1/2 z-30 flex -translate-x-1/2 flex-wrap justify-center gap-2"
        >
          <button
            type="button"
            className="sr-only rounded-full border border-[#e6b36c]/60 bg-[#18121f]/90 px-3.5 py-1.5 text-xs text-[#fff4e0] backdrop-blur-md focus-visible:not-sr-only"
            onClick={toggleDayNight}
          >
            {isDay
              ? t({ zh: "太阳：切到夜晚", en: "Sun: switch to night" })
              : t({ zh: "月亮：切到白天", en: "Moon: switch to day" })}
          </button>
          <button
            type="button"
            className="sr-only rounded-full border border-[#e6b36c]/60 bg-[#18121f]/90 px-3.5 py-1.5 text-xs text-[#fff4e0] backdrop-blur-md focus-visible:not-sr-only"
            onClick={toggleView}
          >
            {view === "counter"
              ? t({ zh: "退回摊子全景", en: "Return to full stall" })
              : t({ zh: "拉近到板前看全部作品", en: "Zoom to counter view" })}
          </button>
          <button
            type="button"
            className="sr-only rounded-full border border-[#e6b36c]/60 bg-[#18121f]/90 px-3.5 py-1.5 text-xs text-[#fff4e0] backdrop-blur-md focus-visible:not-sr-only"
            onClick={() => go("/resume", null)}
          >
            {t({ zh: "招牌：看简历", en: "Signboard: open resume" })}
          </button>
          {griddleSlots.map(
            (b, i) =>
              b.slug && (
                <button
                  type="button"
                  key={b.slug}
                  className="sr-only rounded-full border border-[#e6b36c]/60 bg-[#18121f]/90 px-3.5 py-1.5 text-xs text-[#fff4e0] backdrop-blur-md focus-visible:not-sr-only"
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(null)}
                  onClick={() => go(`/p/${b.slug}`, null)}
                >
                  {t({ zh: `章鱼烧：${b.title}`, en: `Takoyaki: ${b.title}` })}
                </button>
              ),
          )}
          {menuItems.map((m) => (
            <button
              type="button"
              key={m.href}
              className="sr-only rounded-full border border-[#e6b36c]/60 bg-[#18121f]/90 px-3.5 py-1.5 text-xs text-[#fff4e0] backdrop-blur-md focus-visible:not-sr-only"
              onClick={() => go(m.href, null)}
            >
              {t(m.label)}
            </button>
          ))}
        </nav>
      </div>

      {/* Scheme A: show direct tappable project chips cleanly above the footer in Counter View
          so desktop and narrow screens keep the griddle and custom takoyaki balls completely uncluttered. */}
      {view === "counter" && !zoomTo && (
        <div
          aria-label={t({ zh: "铁板作品快捷列表", en: "Griddle projects" })}
          className="relative z-20 mx-auto mb-1 flex max-w-[92vw] flex-wrap items-center justify-center gap-1.5 px-3"
        >
          {cookedSlots.map(({ slot, idx }) => {
            const active = hover === idx;
            const flavorDotColor = (slot.slug && flavorBySlug[slot.slug]?.dot) || "#d4843a";
            return (
              <button
                key={slot.slug}
                type="button"
                aria-pressed={active}
                onMouseEnter={() => {
                  if (window.matchMedia("(hover: hover)").matches) hoverBall(idx);
                }}
                onMouseLeave={() => {
                  if (window.matchMedia("(hover: hover)").matches) hoverBall(null);
                }}
                onClick={(e) =>
                  tapBall(
                    idx,
                    new THREE.Vector3(...slotPosition(slot.row, slot.col)),
                    false,
                    e.detail === 0 ? "keyboard" : lastPointerType.current,
                  )
                }
                className={
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-medium backdrop-blur-sm transition-colors " +
                  (active
                    ? "border-[#e6b36c] bg-[#fff4de] text-[#3a2209]"
                    : isDay
                      ? "border-[#5a4834]/30 bg-[#fffaf0]/[0.88] text-[#2c2015] hover:border-[#b87f3b]"
                      : "border-white/20 bg-[#1d1526]/80 text-[#f3ece0] hover:border-[#e6b36c]/70")
                }
              >
                <span
                  aria-hidden
                  className="inline-block h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: flavorDotColor }}
                />
                <span>{slot.title}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* The 3D menu board is hidden below aspect 0.8 (config camera.narrowAspect),
          e.g. a portrait iPad at >=768px, so the footer links must show there too. */}
      <StallFooter
        isDay={isDay}
        view={view}
        onToggleView={toggleView}
        showMenuLinks="md:hidden [@media(max-aspect-ratio:4/5)]:!flex"
        onOpenContact={() => {
          playWoodTap();
          openContact();
        }}
      />

      <ContactCardModal open={contactOpen} onClose={closeContact} isDay={isDay} />

      {/* Fade gently into the destination page's warm paper tone at the end of the camera push-in. */}
      {zoomTo && (
        <div className="pointer-events-none fixed inset-0 z-50 bg-[#faf6ee] opacity-0 animate-[fade-to-paper_400ms_ease_450ms_forwards]" />
      )}
    </main>
  );
}
