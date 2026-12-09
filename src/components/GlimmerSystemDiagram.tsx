import type { ReactNode } from "react";
import { useLang, type T } from "@/lib/lang";
import { WoodblockPlate } from "./DiagramPlate";

/** Solid = in daily use today; dashed = planned, not built yet. */
function Box({ children, planned = false }: { children: ReactNode; planned?: boolean }) {
  const tone = planned
    ? "border-dashed border-[#b89566]/80 bg-transparent text-[#5c4630]"
    : "border-[#e4d4bc] bg-[#fffdf8] text-[#382b1f]";
  return (
    <div className={`flex w-full items-center justify-center rounded-[10px] border px-3 py-2 text-center text-[13px] font-medium leading-snug sm:text-[14px] ${tone}`}>
      {children}
    </div>
  );
}

function Arrow({ down = false }: { down?: boolean }) {
  return (
    <span
      aria-hidden
      className={`shrink-0 self-center justify-self-center text-[14px] leading-none text-[#9e784c] ${down ? "rotate-90" : "max-sm:rotate-90"}`}
    >
      →
    </span>
  );
}

const ROWS: { from: T; via?: T; planned: boolean }[] = [
  { from: { zh: "我每天写的记录和待办", en: "What I write and plan each day" }, planned: false },
  {
    from: { zh: "和 agent 的每一次对话", en: "Every conversation with an agent" },
    via: { zh: "毕设在做的工具：按事情归成线", en: "My thesis tool: grouped into threads" },
    planned: true,
  },
  {
    from: { zh: "生活里的录音（飞书录音豆）", en: "Everyday recordings (Feishu recorder)" },
    via: { zh: "FluentFlow 整理成参考材料", en: "FluentFlow turns them into notes" },
    planned: true,
  },
];

export default function GlimmerSystemDiagram() {
  const { t } = useLang();

  return (
    <WoodblockPlate id="glimmer-system" title={t({ zh: "日记是中枢，别的东西往里接", en: "The diary as the hub" })}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,2.2fr)_auto_minmax(0,1fr)] sm:items-center sm:gap-3">
        <div className="space-y-3">
          {ROWS.map((row) =>
            row.via ? (
              <div
                key={row.from.en}
                className="grid grid-cols-1 justify-items-center gap-2 max-sm:rounded-[12px] max-sm:bg-[#eee1c9] max-sm:p-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-stretch"
              >
                <Box planned={row.planned}>{t(row.from)}</Box>
                <Arrow />
                <Box planned>{t(row.via)}</Box>
              </div>
            ) : (
              <div key={row.from.en} className="max-sm:rounded-[12px] max-sm:bg-[#eee1c9] max-sm:p-2">
                <Box planned={row.planned}>{t(row.from)}</Box>
              </div>
            ),
          )}
        </div>

        <Arrow />

        <div className="flex flex-col items-center gap-2">
          <div className="w-full rounded-[10px] border border-[#c99a5d] bg-[#efe0c1] px-3 py-3 text-center">
            <p className="text-[14px] font-semibold text-[#342619] sm:text-[15px]">Glimmer</p>
            <p className="mt-1 text-[12px] leading-snug text-[#5c4630]">
              {t({ zh: "今天的计划 · 长期任务的下一步", en: "Today's plan · next steps for long projects" })}
            </p>
          </div>
          <Arrow down />
          <Box planned>{t({ zh: "AI 补上我没注意到的视角", en: "AI adds angles I missed" })}</Box>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 border-t border-[#e0cfb3] pt-3 text-[12px] text-[#7a6450]">
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="inline-block h-3 w-5 rounded-[3px] border border-[#e4d4bc] bg-[#fffdf8]" />
          {t({ zh: "已经在用", en: "In use" })}
        </span>
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="inline-block h-3 w-5 rounded-[3px] border border-dashed border-[#b89566]/80" />
          {t({ zh: "打算做", en: "Planned" })}
        </span>
      </div>
    </WoodblockPlate>
  );
}
