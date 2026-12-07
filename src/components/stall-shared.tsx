"use client";

// Pieces both versions of the landing stall share: the 2D SVG one (Stall.tsx,
// used when WebGL isn't available) and the 3D one (stall3d/Stall3D.tsx).

import Link from "next/link";
import WarmTooltip, { WarmTooltipGroup } from "@/components/motion/WarmTooltip";
import { entryKindLabel, experience, projects, type EntryKind } from "@/content/resume";
import { SoundToggle, createAudio, sizzle, stampThud, woodTap } from "@/lib/audio";
import { LangToggle, useLang, type T } from "@/lib/lang";
import { showStory } from "@/content/story";

export { createAudio, sizzle, stampThud, woodTap };

export const CONTACT_ACTION = "#contact";
export type StallView = "overview" | "counter";

export const menuItems: { label: T; href: string }[] = [
  { label: { zh: "简历", en: "Resume" }, href: "/resume" },
  { label: { zh: "我的故事", en: "My story" }, href: "/story" },
  { label: { zh: "联系我", en: "Contact" }, href: CONTACT_ACTION },
].filter((m) => showStory || m.href !== "/story");

// Balls on the griddle: 5 columns x 2 rows = 10 wells total.
// Back-row index 3 is reserved for the octopus chef flipping a ball; the remaining
// 9 wells accommodate up to 9 projects automatically as projects are added.
export type BallData = {
  slug?: string;
  kind?: EntryKind;
  title?: string;
  role?: T;
  preview?: T;
  tags?: string[];
};

export type GriddleSlot = BallData & {
  row: 0 | 1;
  col: number;
  chefFlip?: boolean;
};

const COLS = 5;
const CHEF_COL = 3;
// Fill center front row first, then outer front wells, then back row around the chef.
const PROJECT_FILL_ORDER: [0 | 1, number][] = [
  [0, 1],
  [0, 2],
  [0, 3],
  [0, 0],
  [0, 4],
  [1, 1],
  [1, 2],
  [1, 0],
  [1, 4],
];

const stallEntries = [...projects, ...experience];
export const stallEntries2D = [...experience, ...projects];

const slotByKey = new Map<string, BallData>();
stallEntries.forEach((p, idx) => {
  const target = PROJECT_FILL_ORDER[idx];
  if (!target) return;
  slotByKey.set(`${target[0]}-${target[1]}`, {
    slug: p.slug,
    kind: p.kind,
    title: p.title,
    role: p.role,
    preview: p.preview,
    tags: p.tags,
  });
});

export const griddleSlots: GriddleSlot[] = [
  ...Array.from({ length: COLS }, (_, col) => ({
    row: 0 as const,
    col,
    ...slotByKey.get(`0-${col}`),
  })),
  ...Array.from({ length: COLS }, (_, col) => ({
    row: 1 as const,
    col,
    chefFlip: col === CHEF_COL,
    ...(col === CHEF_COL ? {} : slotByKey.get(`1-${col}`)),
  })),
];

export const ballData: BallData[] = griddleSlots.filter((s) => s.row === 0);

export function StallHeader({
  isDay = false,
}: {
  sound?: boolean;
  onToggleSound?: () => void;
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
        <WarmTooltipGroup delay={300} warmWindow={500}>
          <WarmTooltip
            side="bottom"
            size="sm"
            surfaceColor="#231c15"
            inkColor="#faf4e8"
            showFuse={false}
            content={t({ zh: "背景音乐与音效", en: "BGM & sound" })}
          >
            <SoundToggle variant={isDay ? "light" : "dark"} />
          </WarmTooltip>
          <WarmTooltip
            side="bottom"
            size="sm"
            surfaceColor="#231c15"
            inkColor="#faf4e8"
            showFuse={false}
            content={t({ zh: "切换中英文", en: "Switch language" })}
          >
            <LangToggle variant={isDay ? "light" : "dark"} />
          </WarmTooltip>
        </WarmTooltipGroup>
      </div>
    </header>
  );
}

export function StallFooter({
  showMenuLinks = "md:hidden",
  isDay = false,
  view = "overview",
  onToggleView,
  onOpenContact,
}: {
  showMenuLinks?: string;
  isDay?: boolean;
  view?: StallView;
  onToggleView?: () => void;
  onOpenContact?: () => void;
}) {
  const { t } = useLang();
  const inCounter = view === "counter";
  return (
    <footer className="relative z-20 flex flex-col items-center gap-2.5 px-4 pb-[max(20px,env(safe-area-inset-bottom))] pt-2 text-center">
      <p
        className={
          "text-[12px] tracking-[0.02em] " +
          (inCounter
            ? "rounded-full border px-3.5 py-1 backdrop-blur-md shadow-sm " +
              (isDay
                ? "border-[#8c5a28]/25 bg-[#fffaf0]/[0.88] text-[#3e2f20]"
                : "border-white/15 bg-[#16101d]/80 text-[#f2e8d8]")
            : isDay
              ? "text-[#4a3e32]"
              : "text-[#a59a8e]")
        }
      >
        {inCounter ? (
          <>
            <span className="hidden md:inline">
              {t({
                zh: "点一颗章鱼烧进详情，点空白或按 Esc 退回全景",
                en: "Click a takoyaki to view, or click outside / Esc for full stall",
              })}
            </span>
            <span className="md:hidden">
              {t({ zh: "点铁板上的作品或下方标签查看详情", en: "Tap a takoyaki or chip below to open" })}
            </span>
          </>
        ) : onToggleView ? (
          <>
            <span className="hidden md:inline">
              {t({ zh: "悬停铁板上的作品，或拉近到板前查看", en: "Hover over the griddle, or step up to the counter" })}
            </span>
            <span className="md:hidden">
              {t({ zh: "点铁板上的一颗看看，或拉近到板前", en: "Tap the griddle, or step up to the counter" })}
            </span>
          </>
        ) : (
          <>
            <span className="hidden md:inline">
              {t({ zh: "悬停铁板上的作品，点招牌进简历", en: "Hover over the griddle, or click the sign for my resume" })}
            </span>
            <span className="md:hidden">
              {t({ zh: "点铁板上的一颗看看，点招牌进简历", en: "Tap one on the griddle, or tap the sign for resume" })}
            </span>
          </>
        )}
      </p>
      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 sm:gap-x-4">
        {onToggleView && (
          <button
            type="button"
            onClick={onToggleView}
            aria-pressed={inCounter}
            className={
              "inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-[13px] font-medium backdrop-blur-sm transition-all duration-200 " +
              (inCounter
                ? isDay
                  ? "border-[#8c5a28]/70 bg-[#fff3da]/95 text-[#4a2b0d] shadow-sm hover:bg-[#ffe9be]"
                  : "border-[#e6b36c]/75 bg-[#2e1e15]/90 text-[#ffe0ad] shadow-sm hover:border-[#f0c784] hover:bg-[#3a2519]"
                : isDay
                  ? "border-[#5a4834]/30 bg-[#fffaf0]/80 text-[#3f3123] hover:border-[#8c5a28]/65 hover:bg-[#fffaf0] hover:text-[#1f160d]"
                  : "border-white/20 bg-[#1a1322]/65 text-[#ede5d8] hover:border-[#e6b36c]/60 hover:bg-[#241a29]/85 hover:text-[#fff6e8]")
            }
          >
            {inCounter ? (
              <>
                <span aria-hidden>←</span>
                <span>{t({ zh: "退回全景", en: "Full stall" })}</span>
              </>
            ) : (
              <>
                <svg viewBox="0 0 24 24" width="13.5" height="13.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <circle cx="11" cy="11" r="7" />
                  <path d="m21 21-4.3-4.3" />
                  <path d="M11 8v6M8 11h6" />
                </svg>
                <span>{t({ zh: "拉近到板前", en: "Counter view" })}</span>
              </>
            )}
          </button>
        )}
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
export function BallLabel({
  ball,
  className = "",
  translate,
}: {
  ball: BallData;
  className?: string;
  translate?: (x: T) => string;
}) {
  const { t: langT } = useLang();
  const t = translate ?? langT;
  return (
    <div
      className={
        "w-[min(276px,80vw)] rounded-2xl border border-[#e5dac6] bg-[#fdfbf6]/95 px-4 py-3.5 text-left text-[#1d1915] shadow-[0_22px_45px_-14px_rgba(8,4,14,0.78)] backdrop-blur-md " +
        className
      }
    >
      {ball.slug ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <p className="font-serif-zh text-[17px] font-medium leading-tight text-[#171310]">{ball.title}</p>
            {ball.kind && (
              <span
                className={
                  "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10.5px] font-medium " +
                  (ball.kind === "internship"
                    ? "border-[#bfd0dc] bg-[#edf4f8] text-[#2c536d]"
                    : "border-[#e4c392] bg-[#fbf1df] text-[#8d4f14]")
                }
              >
                <span
                  aria-hidden
                  className={
                    "size-1.5 rounded-full " +
                    (ball.kind === "internship" ? "bg-[#3f789d]" : "bg-[#d48436]")
                  }
                />
                {t(entryKindLabel[ball.kind])}
              </span>
            )}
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
