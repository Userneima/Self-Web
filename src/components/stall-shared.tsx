"use client";

import Link from "next/link";
import { assetPath } from "@/lib/asset";
import { experience, projects } from "@/content/resume";
import { SoundToggle } from "@/lib/audio";
import { LangToggle, useLang, type T } from "@/lib/lang";
import { egg } from "@/components/stall3d/config";

export const CONTACT_ACTION = "#contact";
export type StallView = "overview" | "counter";

export const menuItems: { label: T; href: string }[] = [
  { label: { zh: "简历", en: "Resume" }, href: "/resume" },
  { label: { zh: "我的故事", en: "My story" }, href: "/story" },
  { label: { zh: "联系我", en: "Contact" }, href: CONTACT_ACTION },
];

export type BallKind = "internship" | "solo" | "charity";

const BALL_KIND_LABEL: Record<BallKind, T> = {
  internship: { zh: "实习项目", en: "Internship" },
  solo: { zh: "独立项目", en: "Solo project" },
  charity: { zh: "公益项目", en: "Pro bono" },
};

// Balls on the griddle: 5 columns x 2 rows = 10 wells total.
// Back-row index 3 is reserved for the octopus chef flipping a ball; the remaining
// 9 wells accommodate up to 9 entries automatically as entries are added.
export type BallData = {
  slug?: string;
  /** The hologram easter-egg ball: shows a card like a work, but opens nothing. */
  holo?: boolean;
  title?: string;
  kind?: BallKind;
  role?: T;
  preview?: T;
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
].filter(([row, col]) => !(row === 1 && col === egg.holo.col)) as [0 | 1, number][];

const stallEntries = [
  ...projects.map((p) => ({ ...p, kind: p.charity ? ("charity" as const) : ("solo" as const) })),
  ...experience.map((p) => ({ ...p, kind: "internship" as const })),
];

const slotByKey = new Map<string, BallData>();
stallEntries.forEach((p, idx) => {
  const target = PROJECT_FILL_ORDER[idx];
  if (!target) return;
  slotByKey.set(`${target[0]}-${target[1]}`, {
    slug: p.slug,
    title: p.title,
    kind: p.kind,
    role: p.role,
    preview: p.preview,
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
    ...(col === CHEF_COL ? {} : col === egg.holo.col ? { holo: true } : slotByKey.get(`1-${col}`)),
  })),
];

export function StallHeader({ isDay = false }: { isDay?: boolean }) {
  const { t } = useLang();
  return (
    <header className="pointer-events-none relative z-20 flex items-center justify-between px-5 py-4 sm:px-6 sm:py-5 md:px-10">
      {/* pointer-events-none: the bar spans the full width over the 3D sky, and the
          Sun/Moon peak sits under it; only the controls themselves take clicks. */}
      <span className="flex items-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={assetPath("/images/logo.png")}
          alt=""
          width={44}
          height={44}
          className="h-10 w-10 sm:h-11 sm:w-11"
        />
        <span className="sr-only">{t({ zh: "王愉超", en: "Wang Yuchao" })}</span>
      </span>
      <div className="pointer-events-auto flex items-center gap-2.5">
        <SoundToggle variant={isDay ? "light" : "dark"} />
        <LangToggle variant={isDay ? "light" : "dark"} />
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
    <footer className="relative z-20 flex flex-col items-center gap-2 px-4 pb-[max(20px,env(safe-area-inset-bottom))] pt-2 text-center">
      <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-2 sm:gap-x-4">
        {onToggleView && (
          <button
            type="button"
            onClick={onToggleView}
            aria-pressed={inCounter}
            className={
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] sm:px-4 font-medium backdrop-blur-sm transition-all duration-200 " +
              (inCounter
                ? isDay
                  ? "border-[#8c5a28]/70 bg-[#fff3da]/95 text-[#4a2b0d] shadow-sm hover:bg-[#ffe9be]"
                  : "border-[#e6b36c]/75 bg-[#2e1e15]/90 text-[#ffe0ad] shadow-sm hover:border-[#f0c784] hover:bg-[#3a2519]"
                : isDay
                  ? "border-[#5a4834]/30 bg-[#fffaf0]/85 text-[#3f3123] hover:border-[#8c5a28]/65 hover:bg-[#fffaf0] hover:text-[#1f160d]"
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
            "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] sm:px-4 backdrop-blur-sm transition-all duration-200 " +
            (isDay
              ? "border-[#8c5a28]/45 bg-[#fff8ea]/85 text-[#5c3614] hover:border-[#8c5a28]/80 hover:bg-[#fffaf0] hover:text-[#2e1a08]"
              : "border-[#e6b36c]/35 bg-[#1f1520]/65 text-[#f2c37c] hover:border-[#e6b36c]/75 hover:bg-[#2a1b24]/85 hover:text-[#ffe0ad]")
          }
        >
          <span>{t({ zh: "简历", en: "Resume" })}</span>
          <span aria-hidden>→</span>
        </Link>
        {/* On narrow screens the 3D menu board is hidden, so Story and Contact sit alongside. */}
        <Link
          href="/story"
          className={`link-draw py-1.5 text-[13px] ${isDay ? "text-[#3f3328] hover:text-[#1c140e]" : "text-[#d6cec1] hover:text-[#fff6e8]"} ${showMenuLinks}`}
        >
          {t({ zh: "我的故事", en: "My story" })}
        </Link>
        {onOpenContact && (
          <button
            type="button"
            onClick={onOpenContact}
            className={`link-draw py-1.5 text-[13px] ${isDay ? "text-[#3f3328] hover:text-[#1c140e]" : "text-[#d6cec1] hover:text-[#fff6e8]"} ${showMenuLinks}`}
          >
            {t({ zh: "联系我", en: "Contact" })}
          </button>
        )}
      </div>
    </footer>
  );
}

/** Tactile paper card anchored above the hovered/selected ball. */
export function BallLabel({
  ball,
  className = "",
  translate,
  onOpen,
}: {
  ball: BallData;
  className?: string;
  translate?: (x: T) => string;
  onOpen?: () => void;
}) {
  const { t: langT } = useLang();
  const t = translate ?? langT;
  const cardClass =
    "w-[min(276px,82vw)] rounded-xl border border-[#e5dac6] bg-[#fdfbf6] px-4 py-3 text-left text-[#1d1915] shadow-[0_18px_40px_-14px_rgba(8,4,14,0.72)] backdrop-blur-md " +
    className;

  if (ball.holo) {
    return (
      <div className={cardClass}>
        <p className="font-serif-zh text-[16.5px] font-semibold leading-tight text-[#171310]">
          {t({ zh: "全息章鱼烧", en: "Hologram takoyaki" })}
        </p>
        <p className="mt-1.5 text-[12.5px] leading-[1.6] text-[#575046]">
          {t({
            zh: "它不是作品，是个线索：这个摊子上藏着一个彩蛋。那是一台扭蛋机的入口。",
            en: "Not a project, just a clue: there's an easter egg hidden somewhere on this stall. It's the way into a gacha machine.",
          })}
        </p>
      </div>
    );
  }

  if (!ball.slug) {
    return (
      <div className={cardClass}>
        <p className="text-[13px] text-[#5a5146]">{t({ zh: "还在烤", en: "Cooking" })}</p>
      </div>
    );
  }

  const content = (
    <>
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <p className="font-serif-zh text-[16.5px] font-semibold leading-tight text-[#171310]">{ball.title}</p>
          {ball.kind && (
            <span
              className={
                "inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[12px] font-medium leading-none " +
                (ball.kind === "internship"
                  ? "border-[#c13b2a]/25 bg-[#c13b2a]/[0.08] text-[#a63022]"
                  : ball.kind === "charity"
                    ? "border-[#4f7a4a]/35 bg-[#e8f0e0] text-[#3b6236]"
                    : "border-[#b89566]/45 bg-[#f4ead5] text-[#6d4820]")
              }
            >
              {t(BALL_KIND_LABEL[ball.kind])}
            </span>
          )}
        </div>
        <span aria-hidden className="shrink-0 pt-0.5 text-[13px] text-[#c13b2a]">↗</span>
      </div>
      {ball.preview && (
        <p className="mt-1.5 text-[12.5px] leading-[1.6] text-[#575046]">{t(ball.preview)}</p>
      )}
      <p className="mt-1.5 text-[12px] leading-none text-[#a39888]">{t({ zh: "点击查看详情", en: "Click to open" })}</p>
    </>
  );

  if (onOpen) {
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onOpen();
        }}
        className={`${cardClass} pointer-events-none transition-colors hover:border-[#c99a5d] [@media(hover:none)]:pointer-events-auto`}
      >
        {content}
      </button>
    );
  }

  return <div className={cardClass}>{content}</div>;
}
