import type { ReactNode } from "react";
import { useLang, type T } from "@/lib/lang";

type Column = {
  key: string;
  firstAction: T;
  middleTitle: T;
  middleDescription: T;
  secondAction: T;
  outcomeTitle: T;
  outcomeDescription: T;
  highlighted?: boolean;
};

const columns: [Column, Column] = [
  {
    key: "before",
    firstAction: { zh: "初版 · 只送零散 SQL", en: "Before · raw SQL only" },
    middleTitle: { zh: "缺少任务上下文", en: "No task context" },
    middleDescription: { zh: "看不出几条查询服务同一件事", en: "Can't tell which queries share a goal" },
    secondAction: { zh: "直接交给模型总结", en: "Summarize as-is" },
    outcomeTitle: { zh: "流水账式罗列", en: "Flat query log" },
    outcomeDescription: { zh: "只列出查过什么，待办易凑数或漏项", en: "Lists lookups; to-dos get padded or missed" },
  },
  {
    key: "after",
    firstAction: { zh: "改法 · 顺带传任务意图", en: "After · attach task intent" },
    middleTitle: { zh: "按任务归类查询", en: "Group queries by task" },
    middleDescription: { zh: "CLI 与 MCP 上报用途，还原做了什么", en: "CLI & MCP pass purpose to show real work" },
    secondAction: { zh: "生成 + 中英场景评测", en: "Generate + bilingual evals" },
    outcomeTitle: { zh: "清晰进展与待办", en: "Clear progress & to-dos" },
    outcomeDescription: { zh: "说清当天推进的事，拦住误报和编造", en: "Shows real work without fabricated tasks" },
    highlighted: true,
  },
];

export default function DailyBriefDiagram() {
  const { t } = useLang();

  return (
    <figure aria-labelledby="daily-brief" className="mt-6 rounded-2xl border border-[#e7dac5] bg-[#f8f1e4] p-3.5 sm:p-6">
      <figcaption id="daily-brief" className="scroll-mt-20 font-serif-zh text-[19px] font-medium leading-snug text-[#2c2319] sm:text-[22px]">
        {t({ zh: "每日简报是怎么从流水账变成工作摘要的", en: "How Daily Brief moved from query logs to work summaries" })}
      </figcaption>
      <div className="mt-5">
        <div className="mx-auto w-fit rounded-lg border border-[#ddc9ad] bg-[#fffdf8] px-4 py-2 text-center text-[14px] font-medium text-[#382b1f]">
          {t({ zh: "Agent 一天发出的查询", en: "Queries an agent runs all day" })}
        </div>
        <div aria-hidden className="mx-auto h-3 w-px bg-[#b99970]" />
        <div aria-hidden className="mx-auto h-px w-1/2 bg-[#b99970]" />
        <div className="grid grid-cols-2">
          {columns.map((col) => (
            <div key={`${col.key}-c1`} className="min-w-0 px-1 sm:px-2">
              <Connector>{t(col.firstAction)}</Connector>
            </div>
          ))}
          {columns.map((col) => (
            <div key={`${col.key}-m`} className="min-w-0 px-1 sm:px-2">
              <div
                className={`flex h-full flex-col justify-center rounded-xl border px-2.5 py-3 text-center sm:px-4 ${
                  col.highlighted ? "border-[#d6b384] bg-[#fffdf8]" : "border-[#e4d4bc] bg-[#fffdf8]"
                }`}
              >
                <p className="text-[14px] font-semibold text-[#382b1f] sm:text-[15px]">{t(col.middleTitle)}</p>
                <p className="mt-1 text-[12px] leading-relaxed text-[#695846] sm:text-[13px]">{t(col.middleDescription)}</p>
              </div>
            </div>
          ))}
          {columns.map((col) => (
            <div key={`${col.key}-c2`} className="min-w-0 px-1 sm:px-2">
              <Connector>{t(col.secondAction)}</Connector>
            </div>
          ))}
          {columns.map((col) => (
            <div key={`${col.key}-o`} className="min-w-0 px-1 sm:px-2">
              <div
                className={`flex h-full flex-col justify-center rounded-xl border px-2.5 py-3 text-center sm:px-4 ${
                  col.highlighted ? "border-[#caa16d] bg-[#f1dfbf]" : "border-[#e4d4bc] bg-[#fffdf8]"
                }`}
              >
                <p className="text-[14px] font-semibold text-[#382b1f] sm:text-[15px]">{t(col.outcomeTitle)}</p>
                <p
                  className={`mt-1 text-[12px] leading-relaxed sm:text-[13px] ${
                    col.highlighted ? "text-[#59452f]" : "text-[#695846]"
                  }`}
                >
                  {t(col.outcomeDescription)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </figure>
  );
}

function Connector({ children }: { children: ReactNode }) {
  return (
    <div className="relative grid h-full min-h-12 place-content-center px-1 py-2.5 text-center before:absolute before:inset-y-0 before:left-1/2 before:w-px before:bg-[#b99970]">
      <span className="relative bg-[#f8f1e4] px-1 text-[11px] leading-snug text-[#6d4d2d] sm:px-2 sm:text-[12px]">{children}</span>
      <span aria-hidden className="absolute bottom-0 left-1/2 size-[5px] -translate-x-[2px] -translate-y-px rotate-45 border-b border-r border-[#9b7449]" />
    </div>
  );
}
