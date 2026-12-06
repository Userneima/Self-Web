"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { projects } from "@/content/resume";
import { LangToggle, useLang, type T } from "@/lib/lang";

// The landing screen: a takoyaki stall at night, drawn as one inline SVG
// (viewBox 1200 x 800). Interactive spots are HTML buttons laid over the
// drawing at the same percentages, so they are keyboard and screen-reader
// friendly. Clicking one pushes the "camera" into that spot, then navigates.

const W = 1200;
const H = 800;
const pct = (v: number, of: number) => `${(v / of) * 100}%`;

// Balls on the griddle. Projects get toppings; the two ends are still raw batter.
type Ball = { x: number; slug?: string; title?: string; preview?: T };
const BALL_Y = 424;
const BALL_R = 24;
const GAP = 62;
const first = 600 - ((projects.length + 1) / 2) * GAP;
const balls: Ball[] = [
  { x: first },
  ...projects.map((p, i) => ({ x: first + (i + 1) * GAP, slug: p.slug, title: p.title, preview: p.preview })),
  { x: first + (projects.length + 1) * GAP },
];

const contactHref = "mailto:wyc1186164839@gmail.com";

const menu: { label: T; href: string; y: number }[] = [
  { label: { zh: "简历", en: "Resume" }, href: "/resume", y: 548 },
  { label: { zh: "我的故事", en: "My story" }, href: "/story", y: 584 },
  { label: { zh: "联系我", en: "Contact" }, href: contactHref, y: 620 },
];

type Zoom = { x: number; y: number; href: string } | null;

// A short sizzle made from filtered noise, so no audio file is needed.
function sizzle(ctx: AudioContext) {
  const dur = 0.5;
  const buf = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    const crackle = Math.random() < 0.02 ? 3 : 1;
    data[i] = (Math.random() * 2 - 1) * crackle * (1 - i / data.length);
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const band = ctx.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = 3200;
  band.Q.value = 0.7;
  const gain = ctx.createGain();
  gain.gain.value = 0.18;
  src.connect(band).connect(gain).connect(ctx.destination);
  src.start();
}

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

function Lantern({ x }: { x: number }) {
  const top = 204;
  return (
    <g className="lantern" style={{ transformOrigin: `${x}px ${top}px`, transformBox: "view-box" }}>
      <circle cx={x} cy={262} r={80} fill="url(#lanternGlow)" className="glow" />
      <line x1={x} y1={top} x2={x} y2={226} stroke="#2a1a12" strokeWidth={2} />
      <ellipse cx={x} cy={262} rx={28} ry={36} fill="#d6452e" />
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
  const audio = useRef<AudioContext | null>(null);
  const timer = useRef<number | null>(null);
  // Which ball a touch tap has already opened the label for. Kept apart from
  // `hover` because Chromium fires mouseenter/focus before click on a tap,
  // which would otherwise make the first tap look like the second.
  const armed = useRef<number | null>(null);

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);

  function enter(i: number) {
    setHover(i);
    if (sound && audio.current && balls[i].slug) sizzle(audio.current);
  }

  function go(x: number, y: number, href: string) {
    if (href.startsWith("mailto:")) {
      window.location.href = href;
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
    if (!audio.current) audio.current = new AudioContext();
    const next = !sound;
    setSound(next);
    if (next) sizzle(audio.current);
  }

  const hovered = hover !== null ? balls[hover] : null;

  return (
    <main className="relative flex h-[100svh] flex-col overflow-hidden bg-[#17131d] text-[#f2ede4]">
      <header className="relative z-20 flex items-center justify-between px-6 py-5 md:px-10">
        <span className="font-serif-zh text-sm tracking-[0.15em]">{t({ zh: "王愉超", en: "Wang Yuchao" })}</span>
        <div className="flex items-center gap-3">
          {/* Sound toggle styled after lawted.tech: a dark translucent block with a speaker icon. */}
          <button
            onClick={toggleSound}
            aria-pressed={sound}
            aria-label={sound ? t({ zh: "关闭声音", en: "Mute" }) : t({ zh: "打开声音", en: "Unmute" })}
            className="flex items-center rounded-md bg-black/50 px-4 py-2 text-white transition-opacity hover:opacity-80"
          >
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M11 5 6 9H2v6h4l5 4V5z" fill="currentColor" />
              {sound ? (
                <>
                  <path d="M15.5 8.5a5 5 0 0 1 0 7" />
                  <path d="M18.5 5.5a9 9 0 0 1 0 13" />
                </>
              ) : (
                <>
                  <line x1="16" y1="9" x2="22" y2="15" />
                  <line x1="22" y1="9" x2="16" y2="15" />
                </>
              )}
            </svg>
          </button>
          <LangToggle className="border-white/15 text-[#cfc8bc] hover:border-white/40" />
        </div>
      </header>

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
                <stop offset="0%" stopColor="#ffae5a" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#ffae5a" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="lanternGlow">
                <stop offset="0%" stopColor="#ff7a45" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#ff7a45" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="moonGlow">
                <stop offset="30%" stopColor="#f3e6c4" stopOpacity="0.14" />
                <stop offset="100%" stopColor="#f3e6c4" stopOpacity="0" />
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
                <stop offset="0%" stopColor="#5a3820" />
                <stop offset="100%" stopColor="#2e1c11" />
              </linearGradient>
            </defs>

            {/* Sky */}
            <circle cx={150} cy={110} r={90} fill="url(#moonGlow)" />
            <circle cx={150} cy={110} r={32} fill="#f3e6c4" opacity={0.85} />
            {[
              [80, 230], [260, 60], [380, 150], [820, 70], [1010, 160], [1120, 60], [960, 300], [60, 400],
            ].map(([sx, sy], i) => (
              <circle key={i} cx={sx} cy={sy} r={1.6} fill="#f2ede4" className="star" style={{ animationDelay: `${i * 0.7}s` }} />
            ))}

            {/* Warm light spilling from the stall, and the ground */}
            <circle cx={600} cy={400} r={560} fill="url(#warm)" />
            {/* Ground runs past the drawing so wide screens show no edge. */}
            <rect x={-3000} y={690} width={7200} height={2000} fill="#100d13" />
            <ellipse cx={600} cy={698} rx={400} ry={16} fill="#000" opacity={0.5} />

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
              <g key={sx}>
                <rect x={sx - 24} y={612} width={6} height={80} fill="#5e381e" />
                <rect x={sx + 18} y={612} width={6} height={80} fill="#5e381e" />
                <ellipse cx={sx} cy={612} rx={36} ry={10} fill="#c48a52" />
                <ellipse cx={sx} cy={609} rx={36} ry={8} fill="#d29a60" />
              </g>
            ))}

            {/* Roof and signboard */}
            <polygon points="262,198 938,198 896,136 304,136" fill="#4a2c1a" />
            <rect x={255} y={192} width={690} height={14} fill="#5c3820" />
            <rect x={300} y={132} width={600} height={8} fill="#3a2214" />
            <rect x={530} y={110} width={10} height={28} fill="#3a2214" />
            <rect x={660} y={110} width={10} height={28} fill="#3a2214" />
            <rect x={470} y={50} width={260} height={74} rx={8} fill="#ead7b2" stroke="#5c3820" strokeWidth={5} />
            <text x={600} y={94} textAnchor="middle" fontSize={34} fill="#3a2416" className="svg-serif" letterSpacing={6}>
              章鱼烧
            </text>
            <text x={600} y={114} textAnchor="middle" fontSize={12} fill="#8a5a34" letterSpacing={t({ zh: "2", en: "0.5" })}>
              {t({ zh: "王愉超的摊子 · 点我看简历", en: "Yuchao's stall · click for resume" })}
            </text>

            {/* Curtain (noren) */}
            <rect x={330} y={202} width={540} height={5} fill="#2b1a10" />
            {[0, 1, 2].map((i) => (
              <g key={i} className="noren" style={{ transformOrigin: `${338 + i * 177 + 85}px 206px`, transformBox: "view-box", animationDelay: `${i * 0.4}s` }}>
                <rect x={338 + i * 177} y={206} width={170} height={94} fill="#22315c" />
                <rect x={338 + i * 177} y={294} width={170} height={6} fill="#1a2648" />
              </g>
            ))}

            <Lantern x={282} />
            <Lantern x={918} />

            {/* Menu board */}
            <line x1={988} y1={700} x2={1012} y2={500} stroke="#6e4426" strokeWidth={8} />
            <line x1={1102} y1={700} x2={1078} y2={500} stroke="#6e4426" strokeWidth={8} />
            <rect x={975} y={478} width={140} height={172} rx={6} fill="#27302b" stroke="#8a5a34" strokeWidth={8} />
            <text x={1045} y={514} textAnchor="middle" fontSize={18} fill="#f2ede4" className="svg-serif" letterSpacing={3}>
              {t({ zh: "今日菜单", en: "MENU" })}
            </text>
            <line x1={1000} y1={526} x2={1090} y2={526} stroke="#f2ede4" strokeOpacity={0.35} strokeWidth={1.5} strokeDasharray="4 4" />
          </svg>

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
          {menu.map((m) => (
            <button
              key={m.href}
              onClick={() => go(1045, m.y, m.href)}
              className="menu-item absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap font-serif-zh text-[clamp(11px,1.25vw,17px)] text-[#f2ede4]"
              style={{ left: pct(1045, W), top: pct(m.y, H) }}
            >
              {t(m.label)}
            </button>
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
                className="pointer-events-none absolute w-[min(260px,40vw)] rounded-xl bg-[#fdfcf9] px-4 py-3 text-[#1d1d1d] shadow-[0_14px_30px_-10px_rgba(0,0,0,0.6)]"
                style={{ left: pct(hovered.x, W), top: pct(BALL_Y - 64, H), x: "-50%" }}
              >
                {hovered.slug ? (
                  <>
                    <p className="font-serif-zh text-base">{hovered.title}</p>
                    <p className="mt-1 text-xs leading-relaxed text-[#555]">{hovered.preview && t(hovered.preview)}</p>
                    <p className="mt-2 text-[11px] text-[#c0782e]">{t({ zh: "点一下尝尝 →", en: "Click to taste →" })}</p>
                  </>
                ) : (
                  <p className="text-sm text-[#555]">{t({ zh: "还在烤，下一个作品。", en: "Still cooking. Next project." })}</p>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
        </div>
      </div>

      <footer className="relative z-20 flex flex-col items-center gap-2 pb-[max(20px,env(safe-area-inset-bottom))] pt-3 text-center">
        <p className="text-xs text-[#8a847a]">
          <span className="[@media(hover:none)]:hidden">
            {t({ zh: "鼠标放到铁板上看看，点招牌进简历", en: "Hover over the griddle, or click the sign for my resume" })}
          </span>
          <span className="[@media(hover:hover)]:hidden">{t({ zh: "点铁板上的一颗看看", en: "Tap one on the griddle" })}</span>
        </p>
        <Link href="/resume" className="link-draw py-1 text-sm text-[#e7b46a]">
          {t({ zh: "直接看简历 →", en: "Skip to resume →" })}
        </Link>
        {/* The menu board falls outside narrow screens, so its entries repeat here. */}
        <div className="flex gap-5 text-xs text-[#cfc8bc] md:hidden">
          <Link href="/story" className="link-draw py-1">{t({ zh: "我的故事", en: "My story" })}</Link>
          <a href={contactHref} className="link-draw py-1">{t({ zh: "联系我", en: "Contact" })}</a>
        </div>
      </footer>

      {/* Fade to the resume's paper colour at the end of the push-in. */}
      <AnimatePresence>
        {zoom && (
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
