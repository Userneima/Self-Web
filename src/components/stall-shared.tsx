"use client";

// Pieces both versions of the landing stall share: the 2D SVG one (Stall.tsx,
// used when WebGL isn't available) and the 3D one (stall3d/Stall3D.tsx).

import Link from "next/link";
import { projects } from "@/content/resume";
import { LangToggle, useLang, type T } from "@/lib/lang";

export const contactHref = "mailto:wyc1186164839@gmail.com";

export const menuItems: { label: T; href: string }[] = [
  { label: { zh: "简历", en: "Resume" }, href: "/resume" },
  { label: { zh: "我的故事", en: "My story" }, href: "/story" },
  { label: { zh: "联系我", en: "Contact" }, href: contactHref },
];

// Balls on the griddle: one per project, with a raw one at each end.
export type BallData = { slug?: string; title?: string; preview?: T };
export const ballData: BallData[] = [
  {},
  ...projects.map((p) => ({ slug: p.slug, title: p.title, preview: p.preview })),
  {},
];

// A short sizzle made from filtered noise, so no audio file is needed.
export function sizzle(ctx: AudioContext) {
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

export function StallHeader({ sound, onToggleSound }: { sound: boolean; onToggleSound: () => void }) {
  const { t } = useLang();
  return (
    <header className="relative z-20 flex items-center justify-between px-6 py-5 md:px-10">
      <span className="font-serif-zh text-sm tracking-[0.15em]">{t({ zh: "王愉超", en: "Wang Yuchao" })}</span>
      <div className="flex items-center gap-3">
        {/* Sound toggle styled after lawted.tech: a dark translucent block with a speaker icon. */}
        <button
          onClick={onToggleSound}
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
  );
}

export function StallFooter({ showMenuLinks = "md:hidden" }: { showMenuLinks?: string }) {
  const { t } = useLang();
  return (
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
      {/* The menu board can fall outside narrow screens, so its entries repeat here. */}
      <div className={`flex gap-5 text-xs text-[#cfc8bc] ${showMenuLinks}`}>
        <Link href="/story" className="link-draw py-1">{t({ zh: "我的故事", en: "My story" })}</Link>
        <a href={contactHref} className="link-draw py-1">{t({ zh: "联系我", en: "Contact" })}</a>
      </div>
    </footer>
  );
}

/** The card above a hovered ball. */
export function BallLabel({ ball, className = "" }: { ball: BallData; className?: string }) {
  const { t } = useLang();
  return (
    <div className={`w-[min(260px,40vw)] rounded-xl bg-[#fdfcf9] px-4 py-3 text-[#1d1d1d] shadow-[0_14px_30px_-10px_rgba(0,0,0,0.6)] ${className}`}>
      {ball.slug ? (
        <>
          <p className="font-serif-zh text-base">{ball.title}</p>
          <p className="mt-1 text-xs leading-relaxed text-[#555]">{ball.preview && t(ball.preview)}</p>
          <p className="mt-2 text-[11px] text-[#c0782e]">{t({ zh: "点一下尝尝 →", en: "Click to taste →" })}</p>
        </>
      ) : (
        <p className="text-sm text-[#555]">{t({ zh: "还在烤，下一个作品。", en: "Still cooking. Next project." })}</p>
      )}
    </div>
  );
}
