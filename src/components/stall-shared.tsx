"use client";

// Pieces both versions of the landing stall share: the 2D SVG one (Stall.tsx,
// used when WebGL isn't available) and the 3D one (stall3d/Stall3D.tsx).

import Link from "next/link";
import { projects } from "@/content/resume";
import { LangToggle, useLang, type T } from "@/lib/lang";
import { showStory } from "@/content/story";

export const CONTACT_ACTION = "#contact";

export const menuItems: { label: T; href: string }[] = [
  { label: { zh: "简历", en: "Resume" }, href: "/resume" },
  { label: { zh: "我的故事", en: "My story" }, href: "/story" },
  { label: { zh: "联系我", en: "Contact" }, href: CONTACT_ACTION },
].filter((m) => showStory || m.href !== "/story");

// Balls on the griddle: one per project, with a raw one at each end.
export type BallData = {
  slug?: string;
  title?: string;
  role?: T;
  preview?: T;
  tags?: string[];
};

export const ballData: BallData[] = [
  {},
  ...projects.map((p) => ({
    slug: p.slug,
    title: p.title,
    role: p.role,
    preview: p.preview,
    tags: p.tags,
  })),
  {},
];

// A warm short griddle sizzle made from band-passed crackle noise, so no audio file is needed.
/** A Web Audio context, or null where the browser has none (old or locked-down browsers). */
export function createAudio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    return new Ctor();
  } catch {
    return null;
  }
}

export function sizzle(ctx: AudioContext) {
  if (ctx.state === "suspended") void ctx.resume();
  const dur = 0.48;
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    const env = Math.sin(Math.min(1, i / (ctx.sampleRate * 0.04)) * (Math.PI / 2)) * (1 - i / data.length);
    const crackle = Math.random() < 0.025 ? 2.8 : 1;
    data[i] = (Math.random() * 2 - 1) * crackle * env;
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const band = ctx.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = 3400;
  band.Q.value = 0.75;
  const gain = ctx.createGain();
  gain.gain.value = 0.16;
  src.connect(band).connect(gain).connect(ctx.destination);
  src.start();
}

/** Subtle wooden tap synthesized with Web Audio when sound is on. */
export function woodTap(ctx: AudioContext) {
  if (ctx.state === "suspended") void ctx.resume();
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(520, now);
  osc.frequency.exponentialRampToValueAtTime(190, now + 0.065);
  gain.gain.setValueAtTime(0.08, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.08);
}

/** Soft tactile thump + paper contact burst synthesized with Web Audio for ink-stamp feedback. */
export function stampThud(ctx: AudioContext) {
  if (ctx.state === "suspended") void ctx.resume();
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const thudGain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(155, now);
  osc.frequency.exponentialRampToValueAtTime(58, now + 0.09);
  thudGain.gain.setValueAtTime(0.12, now);
  thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
  osc.connect(thudGain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.105);

  const dur = 0.045;
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    const env = 1 - i / data.length;
    data[i] = (Math.random() * 2 - 1) * env;
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buf;
  const band = ctx.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = 1200;
  band.Q.value = 1.1;
  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.08, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  noise.connect(band).connect(noiseGain).connect(ctx.destination);
  noise.start(now);
}

export function StallHeader({
  sound,
  onToggleSound,
  isDay = false,
}: {
  sound: boolean;
  onToggleSound: () => void;
  isDay?: boolean;
}) {
  const { t } = useLang();
  return (
    <header className="pointer-events-none relative z-20 flex items-center justify-between px-5 py-4 sm:px-6 sm:py-5 md:px-10">
      {/* pointer-events-none: the bar spans the full width over the 3D sky, and the
          Sun/Moon peak sits under it; only the controls themselves take clicks. */}
      {/* Logo in place of the name; the name stays for screen readers and search. */}
      <span className="flex items-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/images/logo.png`}
          alt=""
          width={44}
          height={44}
          className="h-10 w-10 sm:h-11 sm:w-11"
        />
        <span className="sr-only">{t({ zh: "王愉超", en: "Wang Yuchao" })}</span>
      </span>
      <div className="pointer-events-auto flex items-center gap-2.5">
        {/* Sound toggle styled after lawted.tech: a translucent block with a crisp speaker icon. */}
        <button
          type="button"
          onClick={onToggleSound}
          aria-pressed={sound}
          aria-label={sound ? t({ zh: "关闭声音", en: "Mute" }) : t({ zh: "打开声音", en: "Unmute" })}
          title={sound ? t({ zh: "声音已开", en: "Sound on" }) : t({ zh: "打开声音", en: "Enable sound" })}
          className={
            "flex h-8 items-center justify-center rounded-full border px-3 backdrop-blur-sm transition-all duration-200 " +
            (isDay
              ? sound
                ? "border-[#b8732a]/60 bg-[#fff5e2]/85 text-[#8a4d12]"
                : "border-[#5a4834]/20 bg-[#fffaf0]/75 text-[#4a3c2d] hover:border-[#5a4834]/45 hover:text-[#1f1812]"
              : sound
                ? "border-[#e6b36c]/60 bg-[#2a1d14]/70 text-[#ffda9c]"
                : "border-white/15 bg-black/35 text-[#e6dfd3] hover:border-white/35 hover:text-white")
          }
        >
          <svg
            viewBox="0 0 24 24"
            width="16"
            height="16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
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
        <LangToggle variant={isDay ? "light" : "dark"} />
      </div>
    </header>
  );
}

export function StallFooter({
  showMenuLinks = "md:hidden",
  isDay = false,
  onOpenContact,
}: {
  showMenuLinks?: string;
  isDay?: boolean;
  onOpenContact?: () => void;
}) {
  const { t } = useLang();
  return (
    <footer className="relative z-20 flex flex-col items-center gap-2.5 px-4 pb-[max(20px,env(safe-area-inset-bottom))] pt-2 text-center">
      <p className={"text-[12px] tracking-[0.02em] " + (isDay ? "text-[#4a3e32]" : "text-[#a59a8e]")}>
        <span className="hidden md:inline">
          {t({ zh: "悬停铁板上的作品，点招牌进简历", en: "Hover over the griddle, or click the sign for my resume" })}
        </span>
        <span className="md:hidden">
          {t({ zh: "点铁板上的一颗看看，点招牌进简历", en: "Tap one on the griddle, or tap the sign for resume" })}
        </span>
      </p>
      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5">
        <Link
          href="/resume"
          className={
            "inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-[13px] backdrop-blur-sm transition-all duration-200 " +
            (isDay
              ? "border-[#8c5a28]/45 bg-[#fff8ea]/85 text-[#5c3614] hover:border-[#8c5a28]/80 hover:bg-[#fffaf0] hover:text-[#2e1a08]"
              : "border-[#e6b36c]/35 bg-[#1f1520]/65 text-[#f2c37c] hover:border-[#e6b36c]/75 hover:bg-[#2a1b24]/85 hover:text-[#ffe0ad]")
          }
        >
          <span>{t({ zh: "直接看简历", en: "View resume" })}</span>
          <span aria-hidden className="transition-transform duration-200 group-hover:translate-x-0.5">
            →
          </span>
        </Link>
        {/* On narrow screens the 3D menu board is hidden, so its other entries sit cleanly alongside. */}
        <div
          className={`flex items-center gap-4 text-[13px] ${isDay ? "text-[#3f3328]" : "text-[#d6cec1]"} ${showMenuLinks}`}
        >
          {showStory && (
            <>
              <Link href="/story" className={`link-draw py-1.5 ${isDay ? "hover:text-[#1c140e]" : "hover:text-[#fff6e8]"}`}>
                {t({ zh: "我的故事", en: "My story" })}
              </Link>
              <span aria-hidden className={isDay ? "text-black/20" : "text-white/20"}>·</span>
            </>
          )}
          <button
            type="button"
            onClick={onOpenContact}
            className={`link-draw py-1.5 ${isDay ? "hover:text-[#1c140e]" : "hover:text-[#fff6e8]"}`}
          >
            {t({ zh: "联系我", en: "Contact" })}
          </button>
        </div>
      </div>
    </footer>
  );
}

/** Tactile paper menu card anchored above the hovered/selected ball. */
export function BallLabel({ ball, className = "" }: { ball: BallData; className?: string }) {
  const { t } = useLang();
  return (
    <div
      className={
        "w-[min(276px,80vw)] rounded-2xl border border-[#e5dac6] bg-[#fdfbf6]/95 px-4 py-3.5 text-left text-[#1d1915] shadow-[0_22px_45px_-14px_rgba(8,4,14,0.78)] backdrop-blur-md " +
        className
      }
    >
      {ball.slug ? (
        <>
          <div className="flex items-center justify-between gap-2">
            <p className="font-serif-zh text-[17px] font-medium leading-tight text-[#171310]">{ball.title}</p>
            <span className="h-2 w-2 shrink-0 rounded-full bg-[#d48436]" aria-hidden />
          </div>
          {ball.preview && (
            <p className="mt-1.5 text-[12.5px] leading-[1.6] text-[#575046]">{t(ball.preview)}</p>
          )}
          {ball.tags && ball.tags.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1">
              {ball.tags.slice(0, 4).map((tag) => (
                <span
                  key={tag}
                  className="font-mono-ui rounded-full bg-[#f2eadc] px-2 py-0.5 text-[10.5px] text-[#7b5224]"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
          <p className="mt-2.5 text-[11.5px] font-medium text-[#b5671e]">
            <span className="[@media(hover:none)]:hidden">
              {t({ zh: "点一下查看详情 →", en: "Click to view details →" })}
            </span>
            <span className="[@media(hover:hover)]:hidden">
              {t({ zh: "再点一次打开 →", en: "Tap again to open →" })}
            </span>
          </p>
        </>
      ) : (
        <div className="flex items-center gap-2.5 py-0.5">
          <span className="h-2 w-2 shrink-0 rounded-full border border-[#c88d4c] bg-[#f4dfa8]" aria-hidden />
          <p className="text-[13px] text-[#5a5146]">
            {t({ zh: "还在烤，下一个作品。", en: "Still cooking. Next project." })}
          </p>
        </div>
      )}
    </div>
  );
}
