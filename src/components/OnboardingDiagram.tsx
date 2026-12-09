import type { ReactNode } from "react";
import { useLang, type T } from "@/lib/lang";
import { WoodblockPlate } from "./DiagramPlate";

const PIECES: T[] = [
  { zh: "CLI", en: "CLI" },
  { zh: "skill", en: "Skills" },
  { zh: "MCP", en: "MCP" },
  { zh: "插件 ×3", en: "Plugins ×3" },
];

function Step({ children, tone = "plain" }: { children: ReactNode; tone?: "plain" | "stuck" | "done" }) {
  const toneClass =
    tone === "stuck"
      ? "border-dashed border-[#c13b2a]/55 bg-[#c13b2a]/[0.06] text-[#a63022]"
      : tone === "done"
        ? "border-[#c99a5d] bg-[#efe0c1] text-[#342619]"
        : "border-[#e4d4bc] bg-[#fffdf8] text-[#382b1f]";
  return (
    <div className={`flex w-full items-center justify-center rounded-[10px] border px-3 py-2 text-center text-[13px] font-medium leading-snug sm:text-[14px] ${toneClass}`}>
      {children}
    </div>
  );
}

function Arrow() {
  return (
    <span aria-hidden className="shrink-0 self-center text-[14px] leading-none text-[#9e784c] max-sm:rotate-90">
      →
    </span>
  );
}

export default function OnboardingDiagram() {
  const { t } = useLang();

  return (
    <WoodblockPlate id="onboarding" title={t({ zh: "新用户是怎么装上 Skardi 的", en: "How new users actually install Skardi" })}>
      <div className="space-y-5">
        <div>
          <p className="text-[12px] font-medium text-[#6d4d2d]">{t({ zh: "改前", en: "Before" })}</p>
          <div className="mt-2 grid grid-cols-1 justify-items-center gap-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1.6fr)_auto_minmax(0,1fr)] sm:items-stretch">
            <Step>{t({ zh: "仓库链接丢给 agent", en: "Repo link to an agent" })}</Step>
            <Arrow />
            <div className="w-full rounded-[10px] border border-dashed border-[#c9b08a] px-2.5 py-2">
              <div className="flex flex-wrap justify-center gap-1.5">
                {PIECES.map((piece) => (
                  <span
                    key={piece.en}
                    className="rounded-full border border-dashed border-[#b89566]/70 bg-[#fffdf8] px-2 py-0.5 text-[12px] text-[#5c4630]"
                  >
                    {t(piece)}
                  </span>
                ))}
              </div>
              <p className="mt-1.5 text-center text-[12px] text-[#7a6450]">
                {t({ zh: "各装各的，先装哪个？", en: "Separate installs; which comes first?" })}
              </p>
            </div>
            <Arrow />
            <Step tone="stuck">{t({ zh: "卡住，装到一半放弃", en: "Stalls halfway" })}</Step>
          </div>
        </div>

        <div className="border-t border-[#e0cfb3] pt-5">
          <p className="text-[12px] font-medium text-[#6d4d2d]">{t({ zh: "改后", en: "After" })}</p>
          <div className="mt-2 grid grid-cols-1 justify-items-center gap-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1.6fr)_auto_minmax(0,1fr)] sm:items-stretch">
            <Step>{t({ zh: "仓库链接丢给 agent", en: "Repo link to an agent" })}</Step>
            <Arrow />
            <div className="w-full rounded-[10px] border border-[#d6b384] bg-[#fffdf8] px-2.5 py-2">
              <p className="mb-1.5 text-center text-[13px] font-medium text-[#382b1f] sm:text-[14px]">
                {t({ zh: "一个安装脚本", en: "One installer" })}
              </p>
              <div className="flex flex-wrap justify-center gap-1.5">
                {PIECES.map((piece) => (
                  <span key={piece.en} className="rounded-full bg-[#f4ead5] px-2 py-0.5 text-[12px] text-[#5c4630]">
                    {t(piece)} ✓
                  </span>
                ))}
              </div>
              <p className="mt-1.5 text-center text-[12px] text-[#7a6450]">
                {t({ zh: "一次配齐，几个插件合成一个", en: "All at once, plugins merged into one" })}
              </p>
            </div>
            <Arrow />
            <Step tone="done">{t({ zh: "Claude Code、Codex 直接能用", en: "Works in Claude Code, Codex" })}</Step>
          </div>
        </div>
      </div>
    </WoodblockPlate>
  );
}
