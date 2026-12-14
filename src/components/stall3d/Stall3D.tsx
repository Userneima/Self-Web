"use client";

// The 3D landing page. Owns hover/zoom/sound/day-night state and navigation,
// and draws the HTML around the canvas (header, footer, keyboard buttons).
// Falls back to the 2D SVG stall when the browser can't do WebGL.

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { Component, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Vector3Like } from "three";
import { GuestDialog } from "../GuestCord";
import StallFallback from "@/components/StallFallback";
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
import { egg, flavorBySlug, slotPoint } from "./config";
import { assetPath } from "@/lib/asset";
import { resetHoverCursor } from "./cursor";
import "./signboard-fonts.css";
import "./stall-poster.css";
import {
  getCelestialProgress,
  getLocalHours,
  getNaturalMode,
  readStoredMode,
  writeStoredMode,
  type DayNightMode,
} from "./timeOfDay";

// Keep the split point visible to Next so the exported HTML preloads the
// scene chunks. R3F mounts the WebGL renderer only in the browser.
const Scene = dynamic(() => import("./Scene"), { loading: () => null });
const ContactCardModal = dynamic(() => import("@/components/ContactCardModal"), { ssr: false });
const SIGN_FALLBACK_FONT = '"Songti SC", "STSong", Georgia, serif';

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

export default function Stall3D() {
  const router = useRouter();
  const { lang, t } = useLang();
  const reduce = useReducedMotion();
  const [webgl, setWebgl] = useState(true);
  const [sceneReady, setSceneReady] = useState(false);
  const [showPoster, setShowPoster] = useState(true);
  // Which language's sign font has loaded. Tracked per language: switching 中→EN must
  // redraw the signs once the other font arrives, not draw them in the fallback for good.
  const [displayFontsReadyFor, setDisplayFontsReadyFor] = useState<typeof lang | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [view, setView] = useState<StallView>("overview");
  // Height of the footer bar over the bottom of the 3D stage; phones keep the menu board above it.
  const footerRef = useRef<HTMLDivElement>(null);
  const [footerPx, setFooterPx] = useState(0);
  const [guestOpen, setGuestOpen] = useState(false);
  useEffect(() => {
    const el = footerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setFooterPx(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const [zoomTo, setZoomTo] = useState<Vector3Like | null>(null);
  const [contactOpen, setContactOpen] = useState(false);
  // Easter egg: decided once per page load, after mount so the static HTML stays the same.
  const [eggScreen, setEggScreen] = useState(false);
  useEffect(() => {
    setEggScreen(Math.random() < egg.screenChance);
  }, []);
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
  const labelRef = useRef<HTMLDivElement>(null);

  usePageTitle({ zh: "王愉超", en: "Wang Yuchao" });

  useEffect(() => {
    if (typeof window.WebGLRenderingContext === "undefined") {
      setWebgl(false);
    }
  }, []);
  useEffect(() => {
    if (!sceneReady) return;
    const id = window.setTimeout(() => setShowPoster(false), 350);
    return () => window.clearTimeout(id);
  }, [sceneReady]);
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
  // wait for the active language's calligraphy/hand-script font before drawing crisply.
  useEffect(() => {
    if (!webgl || !document.fonts?.load) {
      setDisplayFontsReadyFor(lang);
      return;
    }
    const req =
      lang === "zh"
        ? document.fonts.load('400 120px "Ma Shan Zheng"', "章鱼烧作品今日菜单简历我的故事联系我")
        : document.fonts.load('400 120px "Kaushan Script"', "Takoyaki Works Menu Resume My story Contact");
    req
      .catch(() => undefined)
      .then(() => {
        setDisplayFontsReadyFor(lang);
      });
  }, [webgl, lang]);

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
        done: Boolean(s.slug || s.holo),
        holo: s.holo,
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
    if (displayFontsReadyFor !== lang) return SIGN_FALLBACK_FONT;
    return lang === "zh" ? `"Ma Shan Zheng", ${SIGN_FALLBACK_FONT}` : `"Kaushan Script", ${SIGN_FALLBACK_FONT}`;
  }, [displayFontsReadyFor, lang]);
  const info = useMemo(
    () => ({ lang, t, font: stallFont, reduce, mode, isDay, celestialProgress }),
    [lang, t, stallFont, reduce, mode, isDay, celestialProgress],
  );
  const handleSceneReady = useCallback(() => setSceneReady(true), []);

  // A tapped work starts a camera push-in and opens its page 850ms later; leaving
  // the view or opening the contact card in that window cancels the trip.
  const cancelPendingNav = useCallback(() => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
    setZoomTo(null);
  }, []);

  const toggleView = useCallback(() => {
    playWoodTap();
    cancelPendingNav();
    armed.current = null;
    setHover(null);
    resetHoverCursor();
    setView((prev) => (prev === "overview" ? "counter" : "overview"));
  }, [playWoodTap, cancelPendingNav]);

  const enterCounter = useCallback(() => {
    playWoodTap();
    cancelPendingNav();
    armed.current = null;
    setHover(null);
    resetHoverCursor();
    setView("counter");
  }, [playWoodTap, cancelPendingNav]);

  useEffect(() => {
    if (contactOpen || guestOpen || view !== "counter") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        cancelPendingNav();
        armed.current = null;
        setHover(null);
        resetHoverCursor();
        setView("overview");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [contactOpen, guestOpen, view, cancelPendingNav]);

  const openGuestbook = useCallback(() => {
    playWoodTap();
    cancelPendingNav();
    armed.current = null;
    setHover(null);
    resetHoverCursor();
    setGuestOpen(true);
  }, [playWoodTap, cancelPendingNav]);

  const openContact = useCallback(() => {
    cancelPendingNav();
    armed.current = null;
    setHover(null);
    resetHoverCursor();
    setContactOpen(true);
    try {
      if (window.location.hash !== CONTACT_ACTION) window.history.replaceState(null, "", CONTACT_ACTION);
    } catch {}
  }, [cancelPendingNav]);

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

  function go(href: string, at: Vector3Like | null) {
    playWoodTap();
    if (href === CONTACT_ACTION) {
      openContact();
      return;
    }
    // Plain static pages (the gacha game) sit outside the Next router.
    const open = href.endsWith(".html") ? () => window.location.assign(assetPath(href)) : () => router.push(href);
    if (reduce || !at) {
      open();
      return;
    }
    if (timer.current) window.clearTimeout(timer.current);
    setZoomTo(at);
    if (!href.endsWith(".html")) router.prefetch(href);
    timer.current = window.setTimeout(open, 850);
  }

  function isTouchInput(pointerType?: string) {
    return pointerType === "touch" || window.matchMedia("(hover: none)").matches;
  }

  // On touch screens (or touch taps on hybrid devices) the first tap shows the label, the second opens the project.
  // Tracked apart from `hover` because a tap also fires pointer-over first.
  function tapBall(i: number, at: Vector3Like | null, fromCanvas = true, pointerType?: string) {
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
      {/* Pre-rendered WebP poster paints at FCP while WebGL boots and GLBs load, then fades cleanly. */}
      {showPoster && (
        <div
          aria-hidden
          className={
            "stall-poster pointer-events-none absolute inset-0 z-10 transition-opacity duration-300 " +
            (sceneReady ? "opacity-0" : "opacity-100")
          }
        />
      )}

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
              labelRef={labelRef}
              menu={menuItems}
              bottomInset={footerPx}
              zoomTo={zoomTo}
              onHover={(i) => {
                // Real mouse hover; touch taps go through tapBall instead.
                if (window.matchMedia("(hover: hover)").matches) hoverBall(i);
              }}
              onBall={(i, at) => tapBall(i, at)}
              onEnterCounter={enterCounter}
              onSign={(at) => go("/resume", at)}
              onMenu={(href, at) => go(href, at)}
              onGuestbook={openGuestbook}
              eggScreen={eggScreen}
              onEggScreen={(at) => go(egg.gameHref, at)}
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

        {hover !== null && griddleSlots[hover] && (
          <div
            ref={labelRef}
            className="pointer-events-none fixed left-0 top-0 z-30"
            style={{ visibility: "hidden" }}
          >
            <BallLabel
              ball={griddleSlots[hover]}
              translate={t}
              onOpen={
                griddleSlots[hover].slug
                  ? () => {
                      const s = griddleSlots[hover]!;
                      go(`/p/${s.slug}`, slotPoint(s.row, s.col));
                    }
                  : undefined
              }
            />
          </div>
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
          <button
            type="button"
            className="sr-only rounded-full border border-[#e6b36c]/60 bg-[#18121f]/90 px-3.5 py-1.5 text-xs text-[#fff4e0] backdrop-blur-md focus-visible:not-sr-only"
            onClick={openGuestbook}
          >
            {t({ zh: "留言本", en: "Guestbook" })}
          </button>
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
                    slotPoint(slot.row, slot.col),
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

      <div ref={footerRef} className="relative z-20">
        <StallFooter isDay={isDay} view={view} onToggleView={toggleView} />
      </div>

      {guestOpen && <GuestDialog isDay={isDay} close={() => setGuestOpen(false)} />}
      {contactOpen && <ContactCardModal open={contactOpen} onClose={closeContact} isDay={isDay} />}

      {/* Fade gently into the destination page's warm paper tone at the end of the camera push-in. */}
      {zoomTo && (
        <div className="pointer-events-none fixed inset-0 z-50 bg-[#faf6ee] opacity-0 animate-[fade-to-paper_400ms_ease_450ms_forwards]" />
      )}
    </main>
  );
}
