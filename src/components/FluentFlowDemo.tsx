"use client";

import { useState } from "react";
import { fluentFlowDemo } from "@/content/fluentflow-demo";
import { useLang } from "@/lib/lang";

export default function FluentFlowDemo() {
  const { t } = useLang();
  const [selected, setSelected] = useState(0);
  const { moments, heading, instruction } = fluentFlowDemo;
  const moment = moments[selected];

  return (
    <section aria-labelledby="fluentflow-demo-title" className="rounded-2xl border border-[#e7dac5] bg-[#f8f1e4] p-4 sm:p-6">
      <h2 id="fluentflow-demo-title" className="scroll-mt-20 font-serif-zh text-[22px] font-medium text-[#2c2319] sm:text-[24px]">
        {t(heading)}
      </h2>
      <p className="mt-2 text-[14px] leading-relaxed text-[#695846]">{t(instruction)}</p>
      <div role="group" aria-label={t({ zh: "课件时间戳", en: "Lesson timestamps" })} className="mt-4 grid grid-cols-3 gap-1.5 sm:gap-2">
        {moments.map((item, index) => (
          <button
            key={item.time}
            type="button"
            aria-pressed={index === selected}
            aria-controls="fluentflow-demo-excerpt"
            onClick={() => setSelected(index)}
            className="rounded-lg border border-[#dfd2bf] bg-[#fffcf6] px-1.5 py-2.5 text-center text-[#59452f] hover:border-[#bd9664] aria-pressed:border-[#a36e37] aria-pressed:bg-[#f1dfbf] aria-pressed:text-[#472c14] sm:px-3"
          >
            <span className="font-mono-ui block text-[14px] font-semibold">{item.time}</span>
            <span className="mt-0.5 block text-[12px] leading-snug">{t(item.heading)}</span>
          </button>
        ))}
      </div>
      <div id="fluentflow-demo-excerpt" aria-live="polite" aria-atomic="true" className="mt-3 grid overflow-hidden rounded-xl border border-[#e4d8c5] bg-[#fffdf8] sm:grid-cols-2">
        <div className="border-b border-[#e4d8c5] p-4 sm:border-b-0 sm:border-r">
          <p className="text-[12px] font-medium text-[#76552e]">{t({ zh: "转写原文", en: "Transcript" })}</p>
          <blockquote className="mt-2 border-l-2 border-[#c38f53] pl-3 text-[14px] leading-relaxed text-[#3d3429]">
            {t(moment.transcript)}
          </blockquote>
        </div>
        <div className="p-4">
          <p className="text-[12px] font-medium text-[#76552e]">{t({ zh: "对应笔记", en: "Matching notes" })}</p>
          <h3 className="mt-1.5 font-serif-zh text-[17px] font-medium text-[#2c2319]">{t(moment.heading)}</h3>
          <p className="mt-1 text-[14px] leading-relaxed text-[#3d3429]">{t(moment.note)}</p>
          {moment.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={moment.image.src} alt={t(moment.image.caption)} width={920} height={518} className="mt-3 w-full rounded-md border border-[#e4d8c5]" />
          )}
        </div>
      </div>
    </section>
  );
}
