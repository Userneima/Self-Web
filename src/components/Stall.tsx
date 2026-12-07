"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { projects } from "@/content/resume";
import { showStory } from "@/content/story";
import { useLang, type T } from "@/lib/lang";
import { BallLabel, CONTACT_ACTION, StallFooter, StallHeader, createAudio, sizzle, woodTap } from "@/components/stall-shared";
import ContactCardModal from "@/components/ContactCardModal";
import {
  getCelestialProgress,
  getLocalHours,
  getNaturalMode,
  readStoredMode,
  writeStoredMode,
  type DayNightMode,
} from "@/components/stall3d/timeOfDay";

// The 2D fallback landing screen: a takoyaki stall drawn as one inline SVG
// (viewBox 1200 x 800), with matching day/night mode, patterned noren, cartoon
// octopus chef, and clean title-only signboard. Interactive spots are HTML
// buttons laid over the drawing at the same percentages.

const W = 1200;
const H = 800;
const pct = (v: number, of: number) => `${(v / of) * 100}%`;

// Balls on the griddle. Projects get toppings; the two ends are still raw batter.
type Ball = { x: number; slug?: string; title?: string; preview?: T; tags?: string[] };
const BALL_Y = 424;
const BALL_R = 24;
const GAP = 62;
const first = 600 - ((projects.length + 1) / 2) * GAP;
const balls: Ball[] = [
  { x: first },
  ...projects.map((p, i) => ({ x: first + (i + 1) * GAP, slug: p.slug, title: p.title, preview: p.preview, tags: p.tags })),
  { x: first + (projects.length + 1) * GAP },
];

const menu: { label: T; href: string; y: number }[] = [
  { label: { zh: "简历", en: "Resume" }, href: "/resume" },
  { label: { zh: "我的故事", en: "My story" }, href: "/story" },
  { label: { zh: "联系我", en: "Contact" }, href: CONTACT_ACTION },
]
  .filter((m) => showStory || m.href !== "/story")
  .map((m, i) => ({ ...m, y: 560 + i * 44 }));

type Zoom = { x: number; y: number; href: string } | null;

function Takoyaki({ ball, lifted }: { ball: Ball; lifted: boolean }) {
  const done = Boolean(ball.slug);
  const { x } = ball;
  const y = BALL_Y;
  const r = BALL_R;
  return (
    <g>
      {/* The hole shows once the ball lifts out. */}
      <ellipse cx={x} cy={y + 6} rx={r - 2} ry={7} fill="#141416" />
      {/* Plain CSS here: Framer Motion's animate didn't apply on this nested SVG group. */}
      <g
        style={{
          transformOrigin: `${x}px ${y}px`,
          transformBox: "view-box",
          transform: lifted ? "translateY(-30px) scale(1.12)" : "none",
          transition: "transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1)",
        }}
      >
        <circle cx={x} cy={y} r={r} fill={done ? "url(#ball)" : "url(#batter)"} />
        {done && (
          <>
            <path
              d={`M${x - r + 3},${y - 4} C${x - r + 6},${y - r - 2} ${x + r - 6},${y - r - 2} ${x + r - 3},${y - 4} C${x + 10},${y + 2} ${x - 10},${y + 2} ${x - r + 3},${y - 4}Z`}
              fill="#5a2a12"
            />
            <polyline
              points={`${x - 15},${y - 9} ${x - 9},${y - 17} ${x - 3},${y - 9} ${x + 3},${y - 17} ${x + 9},${y - 9} ${x + 15},${y - 16}`}
              fill="none"
              stroke="#fff4d6"
              strokeWidth={2.4}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx={x - 7} cy={y - 13} r={1.6} fill="#5d8f34" />
            <circle cx={x + 6} cy={y - 6} r={1.4} fill="#5d8f34" />
            <circle cx={x + 1} cy={y - 18} r={1.4} fill="#5d8f34" />
            <path
              className="bonito"
              d={`M${x - 4},${y - 22} q4,-6 8,-1 q-3,2 -8,1z`}
              fill="#efc29a"
              style={{ transformOrigin: `${x}px ${y - 22}px`, transformBox: "view-box" }}
            />
            <path
              className="bonito bonito-2"
              d={`M${x + 6},${y - 20} q5,-4 7,1 q-4,1 -7,-1z`}
              fill="#e6b088"
              style={{ transformOrigin: `${x + 6}px ${y - 20}px`, transformBox: "view-box" }}
            />
          </>
        )}
        {/* Soft highlight on the dome. */}
        <ellipse cx={x - 8} cy={y - 8} rx={6} ry={4} fill="#fff" opacity={done ? 0.12 : 0.3} />
      </g>
    </g>
  );
}

// Plays a one-off CSS animation (globals.css .poke-*) each time `n` changes; the
// key remount restarts it. Origin is in SVG viewBox units.
function Poke({ n, kind, ox, oy, children }: { n: number; kind: string; ox: number; oy: number; children: React.ReactNode }) {
  return (
    <g key={n} className={n ? `poke-${kind}` : undefined} style={{ transformOrigin: `${ox}px ${oy}px`, transformBox: "view-box" }}>
      {children}
    </g>
  );
}

function Lantern({ x, isDay }: { x: number; isDay: boolean }) {
  const top = 204;
  return (
    <g className="lantern" style={{ transformOrigin: `${x}px ${top}px`, transformBox: "view-box" }}>
      {!isDay && <circle cx={x} cy={262} r={80} fill="url(#lanternGlow)" className="glow" />}
      <line x1={x} y1={top} x2={x} y2={226} stroke="#2a1a12" strokeWidth={2} />
      <ellipse cx={x} cy={262} rx={28} ry={36} fill={isDay ? "#d95736" : "#d6452e"} />
      {[244, 256, 268, 280].map((ry) => (
        <path key={ry} d={`M${x - 26},${ry} Q${x},${ry + 5} ${x + 26},${ry}`} stroke="#a3301f" strokeWidth={1.2} fill="none" opacity={0.7} />
      ))}
      <rect x={x - 15} y={224} width={30} height={7} rx={2} fill="#2a1a12" />
      <rect x={x - 15} y={293} width={30} height={7} rx={2} fill="#2a1a12" />
    </g>
  );
}

export default function Stall() {
  const router = useRouter();
  const { t } = useLang();
  const reduce = useReducedMotion();
  const [hover, setHover] = useState<number | null>(null);
  const [zoom, setZoom] = useState<Zoom>(null);
  const [sound, setSound] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [mode, setMode] = useState<DayNightMode>("night");
  const [realHours, setRealHours] = useState<number>(21);
  const audio = useRef<AudioContext | null>(null);
  const manual = useRef(false);
  // Click counters for the decorative props; each bump replays that prop's animation.
  const [pokes, setPokes] = useState<Record<string, number>>({});
  const [menuHover, setMenuHover] = useState<number | null>(null);
  const poke = (id: string) => {
    setPokes((p) => ({ ...p, [id]: (p[id] ?? 0) + 1 }));
    if (sound && audio.current) woodTap(audio.current);
  };
  const timer = useRef<number | null>(null);
  // Which ball a touch tap has already opened the label for.
  const armed = useRef<number | null>(null);

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);

  useEffect(() => {
    const syncHash = () => setContactOpen(window.location.hash === CONTACT_ACTION);
    syncHash();
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, []);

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

  const isDay = mode === "day";
  // The inline script in app/layout.tsx sets this before first paint; keep it in
  // step with toggles so the CSS background variables follow.
  useEffect(() => {
    document.documentElement.dataset.time = mode;
  }, [mode]);
  const celestialProgress = useMemo(() => getCelestialProgress(realHours, mode), [realHours, mode]);
  // Arc in SVG 1200x800 viewBox: left low (140, 175) -> center high (600, 26) -> right low (1060, 175)
  // x stays within 300..900 so a 390px phone (which shows ~275..925 of the 720px-min
  // stage) never crops it; the top is flat at y=8 for x≈426..774 so the body clears
  // the signboard (470..730 x 50..124) instead of sitting inside it and its button.
  const celX = 300 + 600 * celestialProgress;
  const celY = 95 - 87 * Math.pow(Math.min(1, Math.sin(celestialProgress * Math.PI) / 0.6), 0.7);

  const toggleDayNight = useCallback(() => {
    setMode((prev) => {
      const next: DayNightMode = prev === "day" ? "night" : "day";
      writeStoredMode(next);
      manual.current = true;
      return next;
    });
  }, []);

  const openContact = useCallback(() => {
    armed.current = null;
    setHover(null);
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

  function enter(i: number) {
    setHover(i);
    if (sound && audio.current && balls[i].slug) sizzle(audio.current);
  }

  function go(x: number, y: number, href: string) {
    if (href === CONTACT_ACTION) {
      if (sound && audio.current) woodTap(audio.current);
      openContact();
      return;
    }
    if (reduce) {
      router.push(href);
      return;
    }
    if (timer.current) window.clearTimeout(timer.current);
    setZoom({ x, y, href });
    router.prefetch(href);
    timer.current = window.setTimeout(() => router.push(href), 850);
  }

  // On touch screens the first tap shows the label, the second opens the project.
  function tapBall(i: number) {
    const b = balls[i];
    const touch = window.matchMedia("(hover: none)").matches;
    if (!b.slug || (touch && armed.current !== i)) {
      armed.current = i;
      setHover(i);
      return;
    }
    go(b.x, BALL_Y, `/p/${b.slug}`);
  }

  function toggleSound() {
    if (!audio.current) audio.current = createAudio();
    if (!audio.current) return; // no Web Audio here: leave the sound off
    const next = !sound;
    setSound(next);
    if (next) sizzle(audio.current);
  }

  const hovered = hover !== null ? balls[hover] : null;

  return (
    <main
      className="relative flex h-[100svh] flex-col overflow-hidden transition-colors duration-500"
      style={{
        // Variables from globals.css, set before hydration (see app/layout.tsx).
        background: "var(--stall-bg-2d)",
        color: "var(--stall-ink)",
      }}
    >
      <StallHeader sound={sound} onToggleSound={toggleSound} isDay={isDay} />

      <div className="relative flex-1">
        {/* Outer box centres the scene; the inner one scales for the push-in
            (Framer Motion owns the inner transform, so centring can't live there). */}
        <div className="absolute left-1/2 top-1/2 aspect-[3/2] w-[max(80%,720px)] max-w-[min(1040px,110svh)] -translate-x-1/2 -translate-y-1/2">
          <motion.div
            className="absolute inset-0"
            animate={zoom ? { scale: 3.2 } : { scale: 1 }}
            transition={{ duration: 0.85, ease: [0.65, 0, 0.35, 1] }}
            style={{ transformOrigin: zoom ? `${pct(zoom.x, W)} ${pct(zoom.y, H)}` : "50% 50%" }}
          >
            <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
              <defs>
                <radialGradient id="warm" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#ffae5a" stopOpacity={isDay ? "0.1" : "0.32"} />
                  <stop offset="100%" stopColor="#ffae5a" stopOpacity="0" />
                </radialGradient>
                <radialGradient id="lanternGlow">
                  <stop offset="0%" stopColor="#ff7a45" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#ff7a45" stopOpacity="0" />
                </radialGradient>
                <radialGradient id="moonGlow">
                  <stop offset="30%" stopColor={isDay ? "#ffe28a" : "#f3e6c4"} stopOpacity={isDay ? "0.42" : "0.14"} />
                  <stop offset="100%" stopColor={isDay ? "#ffe28a" : "#f3e6c4"} stopOpacity="0" />
                </radialGradient>
                <radialGradient id="ball" cx="35%" cy="30%" r="75%">
                  <stop offset="0%" stopColor="#e7ab5c" />
                  <stop offset="100%" stopColor="#9c5a22" />
                </radialGradient>
                <radialGradient id="batter" cx="35%" cy="30%" r="75%">
                  <stop offset="0%" stopColor="#f6e0a8" />
                  <stop offset="100%" stopColor="#d4ab62" />
                </radialGradient>
                <linearGradient id="backwall" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={isDay ? "#8c5b34" : "#5a3820"} />
                  <stop offset="100%" stopColor={isDay ? "#5c391e" : "#2e1c11"} />
                </linearGradient>
              </defs>

              {/* Sky: Sun or Moon along time-of-day arc + stars (night) or clouds (day) */}
              <circle cx={celX} cy={celY} r={isDay ? 98 : 90} fill="url(#moonGlow)" />
              <circle cx={celX} cy={celY} r={32} fill={isDay ? "#ffd252" : "#f3e6c4"} opacity={isDay ? 0.98 : 0.85} />
              {!isDay ? (
                [
                  [80, 230], [260, 60], [380, 150], [820, 70], [1010, 160], [1120, 60], [960, 300], [60, 400],
                ].map(([sx, sy], i) => (
                  <circle key={i} cx={sx} cy={sy} r={1.6} fill="#f2ede4" className="star" style={{ animationDelay: `${i * 0.7}s` }} />
                ))
              ) : (
                <g opacity={0.78} fill="#fffdf7">
                  <ellipse cx={230} cy={135} rx={68} ry={22} />
                  <ellipse cx={265} cy={125} rx={44} ry={20} />
                  <ellipse cx={960} cy={150} rx={64} ry={20} />
                  <ellipse cx={928} cy={140} rx={40} ry={18} />
                </g>
              )}

              {/* Warm light spilling from the stall, and the ground */}
              <circle cx={600} cy={400} r={560} fill="url(#warm)" />
              {/* Ground runs past the drawing so wide screens show no edge. */}
              <rect x={-3000} y={690} width={7200} height={2000} fill={isDay ? "#d5c7b0" : "#100d13"} />
              <ellipse cx={600} cy={698} rx={400} ry={16} fill={isDay ? "#6b5c4a" : "#000"} opacity={isDay ? 0.25 : 0.5} />

              {/* Back wall and shelf, seen under the curtain */}
              <rect x={328} y={196} width={544} height={276} fill="url(#backwall)" />
              <rect x={350} y={362} width={500} height={8} fill="#6e4426" />
              <rect x={372} y={322} width={16} height={40} rx={4} fill="#4a2410" />
              <rect x={374} y={314} width={12} height={10} rx={2} fill="#c9452e" />
              <rect x={398} y={330} width={14} height={32} rx={4} fill="#f2ead8" />
              <rect x={400} y={322} width={10} height={10} rx={2} fill="#e0b83a" />
              <rect x={780} y={334} width={44} height={28} rx={4} fill="#3c6e8a" />
              <rect x={784} y={328} width={36} height={8} rx={2} fill="#2b4f63" />
              <rect x={720} y={340} width={40} height={22} rx={3} fill="#c8a06a" />

              {/* Cartoon Octopus Chef peeking behind the griddle */}
              <Poke n={pokes.octopus ?? 0} kind="hop" ox={600} oy={395}>
              <g transform="translate(600, 355)">
                <path d="M-38,24 Q-62,32 -56,12" stroke="#f6f0e0" strokeWidth={11} strokeLinecap="round" fill="none" />
                <path d="M38,24 Q62,32 56,12" stroke="#f6f0e0" strokeWidth={11} strokeLinecap="round" fill="none" />
                <circle cx={0} cy={0} r={40} fill="#e6943e" stroke="#593524" strokeWidth={3} />
                <path d="M-39,-6 C-34,-42 34,-42 39,-6 Q26,4 16,-8 Q4,8 -8,-6 Q-22,4 -39,-6 Z" fill="#5e2108" />
                <polyline points="-22,-18 -10,-30 -2,-17 10,-30 22,-18" fill="none" stroke="#f6f2e4" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
                <circle cx={-13} cy={6} r={4.5} fill="#593524" />
                <circle cx={13} cy={6} r={4.5} fill="#593524" />
                <path d="M-5,13 Q0,19 5,13" fill="none" stroke="#593524" strokeWidth={3} strokeLinecap="round" />
              </g>
              </Poke>

              {/* Posts */}
              <rect x={318} y={150} width={18} height={330} fill="#6e4426" />
              <rect x={864} y={150} width={18} height={330} fill="#6e4426" />

              {/* Steam over the griddle */}
              {[500, 600, 700].map((sx, i) => (
                <path
                  key={sx}
                  className="steam"
                  style={{ animationDelay: `${i * 1.1}s` }}
                  d={`M${sx},388 C${sx - 12},360 ${sx + 14},342 ${sx},312`}
                  stroke="#fff"
                  strokeWidth={7}
                  strokeLinecap="round"
                  fill="none"
                />
              ))}

              {/* Counter, griddle and balls */}
              <rect x={290} y={470} width={620} height={22} rx={3} fill="#b07a46" />
              <rect x={290} y={488} width={620} height={4} fill="#7e522c" />
              <rect x={402} y={414} width={396} height={22} rx={8} fill="#3b3b40" />
              {balls.map((b, i) => (
                <Takoyaki key={b.x} ball={b} lifted={hover === i} />
              ))}
              <rect x={410} y={432} width={380} height={38} rx={4} fill="#26262a" />
              <rect x={410} y={432} width={380} height={3} fill="#4a4a50" />

              {/* Cabinet */}
              <rect x={305} y={492} width={590} height={182} fill="#7a4b2a" />
              {Array.from({ length: 11 }, (_, i) => (
                <line key={i} x1={354 + i * 49} y1={492} x2={354 + i * 49} y2={674} stroke="#5e381e" strokeWidth={2} />
              ))}
              <rect x={500} y={506} width={200} height={92} rx={3} fill="#efe3c8" />
              <text x={600} y={548} textAnchor="middle" fontSize={t({ zh: "26", en: "22" })} fill="#3a2416" className="svg-serif">
                {t({ zh: "现烤作品", en: "Fresh projects" })}
              </text>
              <text x={600} y={578} textAnchor="middle" fontSize={13} fill="#8a5a34" letterSpacing={t({ zh: "3", en: "1" })}>
                {t({ zh: "每一颗都是自己做的", en: "every one made by me" })}
              </text>

              {/* Wheel and leg */}
              <circle cx={348} cy={668} r={40} fill="none" stroke="#4a2e1c" strokeWidth={10} />
              {[0, 45, 90, 135].map((a) => (
                <line
                  key={a}
                  x1={348 + 36 * Math.cos((a * Math.PI) / 180)}
                  y1={668 + 36 * Math.sin((a * Math.PI) / 180)}
                  x2={348 - 36 * Math.cos((a * Math.PI) / 180)}
                  y2={668 - 36 * Math.sin((a * Math.PI) / 180)}
                  stroke="#4a2e1c"
                  strokeWidth={4}
                />
              ))}
              <circle cx={348} cy={668} r={8} fill="#2e1c11" />
              <rect x={856} y={672} width={18} height={24} fill="#4a2e1c" />

              {/* Stools */}
              {[430, 790].map((sx) => (
                <Poke key={sx} n={pokes[`stool${sx}`] ?? 0} kind="hop" ox={sx} oy={692}>
                  <rect x={sx - 24} y={612} width={6} height={80} fill="#5e381e" />
                  <rect x={sx + 18} y={612} width={6} height={80} fill="#5e381e" />
                  <ellipse cx={sx} cy={612} rx={36} ry={10} fill="#c48a52" />
                  <ellipse cx={sx} cy={609} rx={36} ry={8} fill="#d29a60" />
                </Poke>
              ))}

              {/* Roof and signboard (title only, no subtitle) */}
              <polygon points="262,198 938,198 896,136 304,136" fill="#4a2c1a" />
              <rect x={255} y={192} width={690} height={14} fill="#5c3820" />
              <rect x={300} y={132} width={600} height={8} fill="#3a2214" />
              <rect x={530} y={110} width={10} height={28} fill="#3a2214" />
              <rect x={660} y={110} width={10} height={28} fill="#3a2214" />
              <rect x={470} y={50} width={260} height={74} rx={8} fill="#ead7b2" stroke="#5c3820" strokeWidth={5} />
              <text x={600} y={99} textAnchor="middle" fontSize={38} fill="#3a2416" className="svg-serif" letterSpacing={8}>
                {t({ zh: "章鱼烧", en: "Takoyaki" })}
              </text>

              {/* Bright warm patterned curtain (noren, zero text) */}
              <rect x={330} y={202} width={540} height={5} fill="#2b1a10" />
              {[0, 1, 2].map((i) => {
                const px = 338 + i * 177;
                const cx = px + 85;
                return (
                  <g key={i} className="noren" style={{ transformOrigin: `${cx}px 206px`, transformBox: "view-box", animationDelay: `${i * 0.4}s` }}>
                    <rect x={px} y={206} width={170} height={94} fill="#f4e6c8" />
                    <rect x={px} y={206} width={170} height={5} fill="#2e6b8c" />
                    <circle cx={cx} cy={240} r={16} fill="none" stroke="#2e6b8c" strokeWidth={2.5} />
                    <circle cx={cx} cy={240} r={9} fill={i === 1 ? "#d95b38" : "none"} stroke="#d95b38" strokeWidth={2} />
                    {[0, 1, 2, 3, 4].map((w) => (
                      <path
                        key={w}
                        d={`M${px + 10 + w * 32},292 A16,16 0 0 1 ${px + 42 + w * 32},292`}
                        fill="none"
                        stroke="#2e6b8c"
                        strokeWidth={2.2}
                      />
                    ))}
                    <rect x={px} y={293} width={170} height={7} fill="#255773" />
                  </g>
                );
              })}

              {[282, 918].map((lx) => (
                <Poke key={lx} n={pokes[`lantern${lx}`] ?? 0} kind="swing" ox={lx} oy={204}>
                  <Lantern x={lx} isDay={isDay} />
                </Poke>
              ))}

              {/* Menu board */}
              <line x1={988} y1={700} x2={1012} y2={500} stroke="#6e4426" strokeWidth={8} />
              <line x1={1102} y1={700} x2={1078} y2={500} stroke="#6e4426" strokeWidth={8} />
              <rect x={975} y={478} width={140} height={198} rx={6} fill="#27302b" stroke="#8a5a34" strokeWidth={8} />
              <text x={1045} y={514} textAnchor="middle" fontSize={18} fill="#f2ede4" className="svg-serif" letterSpacing={3}>
                {t({ zh: "今日菜单", en: "MENU" })}
              </text>
              <line x1={1000} y1={526} x2={1090} y2={526} stroke="#f2ede4" strokeOpacity={0.35} strokeWidth={1.5} strokeDasharray="4 4" />
              {/* Wooden tags hanging from brass nails; the hovered one swings. */}
              {menu.map((m, i) => (
                <g
                  key={m.href}
                  className={menuHover === i ? "tag-swing" : undefined}
                  style={{ transformOrigin: `1045px ${m.y - 22}px`, transformBox: "view-box" }}
                >
                  <path d={`M1045,${m.y - 22} L1003,${m.y - 13} M1045,${m.y - 22} L1087,${m.y - 13}`} stroke="#d8c8a8" strokeWidth={1.4} fill="none" />
                  <rect x={995} y={m.y - 14} width={100} height={28} rx={4} fill="#d9b07a" stroke="#8a5a34" strokeWidth={2} />
                  <circle cx={1003} cy={m.y - 9} r={1.8} fill="#6e4426" />
                  <circle cx={1087} cy={m.y - 9} r={1.8} fill="#6e4426" />
                </g>
              ))}
              {menu.map((m) => (
                <circle key={m.href} cx={1045} cy={m.y - 22} r={3.2} fill="#d7a94a" stroke="#7a5418" strokeWidth={1} />
              ))}
            </svg>

            {/* Clickable Moon / Sun toggle */}
            <button
              type="button"
              onClick={toggleDayNight}
              aria-label={isDay ? t({ zh: "太阳：切到夜晚", en: "Sun: switch to night" }) : t({ zh: "月亮：切到白天", en: "Moon: switch to day" })}
              className="absolute cursor-pointer rounded-full transition-transform hover:scale-110 focus-visible:outline-offset-4"
              style={{ left: pct(celX - 44, W), top: pct(celY - 44, H), width: pct(88, W), height: pct(88, H) }}
            />

            {/* Clickable spots, laid over the drawing */}
            <button
              onClick={() => go(600, 87, "/resume")}
              aria-label={t({ zh: "招牌：看简历", en: "Signboard: open resume" })}
              className="absolute rounded-lg transition-transform hover:scale-[1.04] focus-visible:outline-offset-4"
              style={{ left: pct(470, W), top: pct(50, H), width: pct(260, W), height: pct(74, H) }}
            />
            {balls.map((b, i) => (
              <button
                key={b.x}
                onMouseEnter={() => enter(i)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(i)}
                onBlur={() => {
                  setHover(null);
                  armed.current = null;
                }}
                onClick={() => tapBall(i)}
                aria-label={b.title ? t({ zh: `章鱼烧：${b.title}`, en: `Takoyaki: ${b.title}` }) : t({ zh: "还在烤的章鱼烧", en: "Takoyaki still cooking" })}
                className="absolute rounded-full"
                style={{
                  left: pct(b.x - 28, W),
                  top: pct(BALL_Y - 44, H),
                  width: pct(56, W),
                  height: pct(70, H),
                }}
              />
            ))}
            {menu.map((m, i) => (
              <button
                key={m.href}
                onClick={() => go(1045, m.y, m.href)}
                onMouseEnter={() => setMenuHover(i)}
                onMouseLeave={() => setMenuHover(null)}
                onFocus={() => setMenuHover(i)}
                onBlur={() => setMenuHover(null)}
                className="tag-item absolute flex items-center justify-center whitespace-nowrap font-serif-zh text-[clamp(10px,1.05vw,15px)] text-[#3a2416]"
                style={{ left: pct(995, W), top: pct(m.y - 14, H), width: pct(100, W), height: pct(28, H) }}
              >
                {t(m.label)}
              </button>
            ))}

            {/* Decorative props: a click plays a small animation (no navigation). */}
            {[
              { id: "lantern282", label: { zh: "灯笼", en: "Lantern" }, x: 252, y: 222, w: 60, h: 80 },
              { id: "lantern918", label: { zh: "灯笼", en: "Lantern" }, x: 888, y: 222, w: 60, h: 80 },
              { id: "octopus", label: { zh: "章鱼厨师", en: "Octopus chef" }, x: 555, y: 315, w: 90, h: 62 },
              { id: "stool430", label: { zh: "凳子", en: "Stool" }, x: 394, y: 600, w: 72, h: 92 },
              { id: "stool790", label: { zh: "凳子", en: "Stool" }, x: 754, y: 600, w: 72, h: 92 },
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                tabIndex={-1}
                aria-hidden
                onClick={() => poke(s.id)}
                title={t(s.label)}
                className="absolute cursor-pointer"
                style={{ left: pct(s.x, W), top: pct(s.y, H), width: pct(s.w, W), height: pct(s.h, H) }}
              />
            ))}

            {/* Label for the ball under the cursor */}
            <AnimatePresence>
              {hovered && (
                <motion.div
                  key={hovered.x}
                  initial={{ opacity: 0, y: "-92%" }}
                  animate={{ opacity: 1, y: "-100%" }}
                  exit={{ opacity: 0, y: "-92%" }}
                  transition={{ duration: 0.18 }}
                  className="pointer-events-none absolute"
                  style={{ left: pct(hovered.x, W), top: pct(BALL_Y - 64, H), x: "-50%" }}
                >
                  <BallLabel ball={hovered} />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      </div>

      <StallFooter
        isDay={isDay}
        onOpenContact={() => {
          if (sound && audio.current) woodTap(audio.current);
          openContact();
        }}
      />

      <ContactCardModal open={contactOpen} onClose={closeContact} isDay={isDay} sound={sound} audioRef={audio} />

      {/* Fade to the resume's paper colour at the end of the push-in. */}
      <AnimatePresence>
        {zoom && (
          <motion.div
            className="pointer-events-none fixed inset-0 z-50 bg-[#fcfaf5]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4, delay: 0.45 }}
          />
        )}
      </AnimatePresence>
    </main>
  );
}
