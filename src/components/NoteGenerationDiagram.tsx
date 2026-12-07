import { useLang } from "@/lib/lang";
import { DiagramConnector, WoodblockPlate } from "./DiagramPlate";

const tracks = [
  {
    action: { zh: "提取知识点", en: "Extract key points" },
    output: { zh: "课程大纲", en: "Lesson outline" },
    description: { zh: "按主题列出讲过的知识点", en: "A checklist of what the lesson covered" },
    use: { zh: "提供查漏清单", en: "Use as the checklist" },
  },
  {
    action: { zh: "逐段写，再合并", en: "Write in sections, then merge" },
    output: { zh: "笔记初稿", en: "Draft notes" },
    description: { zh: "每段先单独写成笔记，再拼成一篇", en: "Notes from each section combined into one draft" },
    use: { zh: "按大纲逐项核对", en: "Check against the outline" },
  },
];

export default function NoteGenerationDiagram() {
  const { t } = useLang();

  return (
    <WoodblockPlate
      id="note-generation"
      title={t({ zh: "长录屏的笔记是怎么写出来的", en: "How notes come together from a long recording" })}
    >
      <div className="mx-auto w-fit rounded-[10px] border border-[#ddc9ad] bg-[#fffdf8] px-4 py-2 text-center text-[14px] font-medium text-[#382b1f]">
        {t({ zh: "同一份课程转录稿", en: "The same lesson transcript" })}
      </div>
      <div aria-hidden className="mx-auto h-3 w-px bg-[#9e784c]" />
      <div aria-hidden className="mx-auto h-px w-1/2 bg-[#9e784c]" />
      <div className="grid grid-cols-2">
        {tracks.map((track) => (
          <div key={track.output.en} className="flex min-w-0 flex-col px-1 sm:px-2">
            <DiagramConnector>{t(track.action)}</DiagramConnector>
            <div className="flex-1 rounded-[10px] border border-[#e4d4bc] bg-[#fffdf8] px-2.5 py-3 text-center sm:px-4">
              <p className="text-[14px] font-semibold text-[#382b1f] sm:text-[15px]">{t(track.output)}</p>
              <p className="mt-1 text-[12px] leading-relaxed text-[#695846] sm:text-[13px]">{t(track.description)}</p>
            </div>
            <DiagramConnector>{t(track.use)}</DiagramConnector>
          </div>
        ))}
      </div>
      <div className="rounded-[10px] border border-[#c99a5d] bg-[#efe0c1] px-3 py-3 text-center sm:px-4">
        <p className="text-[14px] font-semibold text-[#342619] sm:text-[15px]">
          {t({ zh: "核对后的课程笔记", en: "Reviewed lesson notes" })}
        </p>
        <p className="mt-1 text-[12px] leading-relaxed text-[#59452f] sm:text-[13px]">
          {t({ zh: "发现漏项，回看转录原文再补上", en: "When a point is missing, return to the transcript and fill it in." })}
        </p>
      </div>
    </WoodblockPlate>
  );
}
