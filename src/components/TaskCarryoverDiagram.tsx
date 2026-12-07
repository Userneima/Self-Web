import { useLang } from "@/lib/lang";

const branches = [
  {
    state: { zh: "已完成", en: "Completed" },
    action: { zh: "保留原记录", en: "Keep the record" },
    destination: { zh: "原来的日记", en: "Original entry" },
  },
  {
    state: { zh: "未完成", en: "Unfinished" },
    action: { zh: "你点「挪到这篇」", en: 'You choose "Carry into this diary"' },
    destination: { zh: "新日记的今日计划", en: "Plan in the latest entry" },
  },
];

export default function TaskCarryoverDiagram() {
  const { t } = useLang();

  return (
    <figure aria-labelledby="task-carryover" className="mt-6 rounded-2xl border border-[#e7dac5] bg-[#f8f1e4] p-3.5 sm:p-6">
      <figcaption id="task-carryover" className="scroll-mt-20 font-serif-zh text-[19px] font-medium leading-snug text-[#2c2319] sm:text-[22px]">
        {t({ zh: "没做完的事怎么接到下一篇", en: "How unfinished tasks carry forward" })}
      </figcaption>
      <div className="mt-5">
        <div className="mx-auto w-fit rounded-lg border border-[#ddc9ad] bg-[#fffdf8] px-4 py-2 text-center text-[14px] font-medium text-[#382b1f]">
          {t({ zh: "旧日记里的待办", en: "Checklist in the earlier entry" })}
        </div>
        <div aria-hidden className="mx-auto h-3 w-px bg-[#b99970]" />
        <div aria-hidden className="mx-auto h-px w-1/2 bg-[#b99970]" />
        <div className="grid grid-cols-2">
          {branches.map((branch, index) => (
            <div key={branch.state.en} className="grid min-w-0 grid-rows-[auto_1fr] px-1 sm:px-2">
              <div className="relative grid min-h-[76px] place-content-center px-1 py-3 text-center before:absolute before:inset-y-0 before:left-1/2 before:w-px before:bg-[#b99970]">
                <p className="relative bg-[#f8f1e4] px-1 text-[12px] font-semibold text-[#5d4125]">{t(branch.state)}</p>
                <p className="relative bg-[#f8f1e4] px-1 text-[11px] leading-snug text-[#6d4d2d] sm:text-[12px]">{t(branch.action)}</p>
                <span aria-hidden className="absolute bottom-0 left-1/2 size-[5px] -translate-x-[2px] -translate-y-px rotate-45 border-b border-r border-[#9b7449]" />
              </div>
              <div className={`grid place-content-center rounded-xl border px-2 py-3 text-center text-[14px] font-semibold text-[#382b1f] sm:px-4 sm:text-[15px] ${index === 0 ? "border-[#e4d4bc] bg-[#fffdf8]" : "border-[#caa16d] bg-[#f1dfbf]"}`}>
                {t(branch.destination)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </figure>
  );
}
