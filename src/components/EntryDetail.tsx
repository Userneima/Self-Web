"use client";

import Link from "next/link";
import { useRef } from "react";
import { allEntries, type DetailSection, type Screenshot } from "@/content/resume";
import { showStory } from "@/content/story";
import { LangToggle, useLang, usePageTitle } from "@/lib/lang";
import FluentFlowDemo from "./FluentFlowDemo";

// Role split documented in resume.ts for agent-workspace (no invented facts).
const multiModelSplit = [
  { model: "Claude", role: { zh: "判断和验收", en: "Judges & accepts" } },
  { model: "DeepSeek", role: { zh: "执行", en: "Executes" } },
  { model: "Codex", role: { zh: "审查", en: "Reviews" } },
  { model: "Gemini", role: { zh: "起稿", en: "Drafts" } },
];

export default function EntryDetail({ slug }: { slug: string }) {
  const { lang, t } = useLang();

  const idx = allEntries.findIndex((e) => e.slug === slug);
  const entry = allEntries[idx]!;
  const prev = allEntries[(idx - 1 + allEntries.length) % allEntries.length];
  const next = allEntries[(idx + 1) % allEntries.length];

  usePageTitle({
    zh: `${entry.title} · 王愉超`,
    en: `${entry.title} · Wang Yuchao`,
  });

  return (
    <div className="paper-surface min-h-screen text-[#171512]">
      {/* Sticky header always preserves a direct visible link back home AND back to resume. */}
      <header className="print-hide sticky top-0 z-30 border-b border-[#ece4d5]/70 bg-[#fcfaf5]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-[960px] items-center justify-between px-5 py-3.5 sm:px-6 md:px-10">
          <nav aria-label={t({ zh: "页面导航", en: "Breadcrumb" })} className="flex items-center gap-2 text-[13.5px] text-[#5e5548]">
            <Link href="/" className="link-draw hover:text-[#171512]">
              {t({ zh: "← 回到摊子", en: "← Stall" })}
            </Link>
            <span aria-hidden className="text-[#c5baa8]">/</span>
            <Link href="/resume" className="link-draw hover:text-[#171512]">
              {t({ zh: "简历", en: "Resume" })}
            </Link>
          </nav>
          <div className="flex items-center gap-4">
            {showStory && (
              <Link href="/story" className="link-draw hidden text-[13.5px] text-[#5e5548] hover:text-[#171512] sm:inline-block">
                {t({ zh: "我的故事", en: "My story" })}
              </Link>
            )}
            <LangToggle variant="light" />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[700px] px-5 pb-28 pt-9 motion-safe:animate-[entry-appear_450ms_cubic-bezier(0.22,1,0.36,1)] sm:px-6 md:pt-14">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13.5px] text-[#7c7163]">
          <span>{t(entry.role)}</span>
          <span aria-hidden className="text-[#c9bda9]">·</span>
          <span className="font-mono-ui text-[12.5px]">{t(entry.time)}</span>
        </div>

        <h1
          className={
            "mt-3 font-serif-zh text-[36px] font-medium leading-[1.15] text-[#171512] sm:text-[44px] " +
            (lang === "zh" ? "tracking-[0.01em]" : "tracking-[-0.025em]")
          }
        >
          {entry.title}
        </h1>

        <p className="mt-5 text-[17px] leading-[1.75] text-[#453e35] sm:text-[18px]">{t(entry.preview)}</p>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-1.5">
            {entry.tags.map((tag) => (
              <span key={tag} className="font-mono-ui rounded-full bg-[#f1eadc] px-3 py-1 text-[11.5px] text-[#7c5323]">
                {tag}
              </span>
            ))}
          </div>

          {entry.links.length > 0 && (
            <div className="flex flex-wrap gap-3">
              {entry.links.map((l) => (
                <a
                  key={l.href}
                  href={l.href}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#d9c7a8] bg-[#faf4e8] px-4 py-1.5 text-[13.5px] font-medium text-[#9f5c18] transition-all duration-200 hover:border-[#b87b35] hover:bg-[#f5ebd8] hover:text-[#7c430c]"
                >
                  <span>{t(l.label)}</span>
                  <span aria-hidden>↗</span>
                </a>
              ))}
            </div>
          )}
        </div>

        {entry.image ? (
          <ScreenshotFigure image={entry.image} className="mt-10" />
        ) : (
          entry.slug === "agent-workspace" && (
            <figure className="mt-10 rounded-2xl border border-[#e7dfd0] bg-[#f7f2e8]/80 p-5 sm:p-6">
              <p className="font-mono-ui text-[11px] uppercase tracking-[0.14em] text-[#8d7d67]">
                {t({ zh: "多模型分工", en: "Multi-model split" })}
              </p>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {multiModelSplit.map((m) => (
                  <div
                    key={m.model}
                    className="rounded-xl border border-[#e6dccb] bg-[#fffdf8] px-3.5 py-3 shadow-[0_6px_18px_-12px_rgba(60,40,12,0.2)]"
                  >
                    <p className="font-mono-ui text-[13px] font-medium text-[#171512]">{m.model}</p>
                    <p className="mt-1 text-[12.5px] text-[#7c5627]">{t(m.role)}</p>
                  </div>
                ))}
              </div>
              <figcaption className="mt-3.5 text-[12.5px] text-[#7c7162]">
                {t({
                  zh: "规则、skill 与自动检查放在同一个 git 仓库，多台电脑、多个 agent 共用。",
                  en: "Rules, skills and automatic checks live in one git repo shared across machines and agents.",
                })}
              </figcaption>
            </figure>
          )
        )}

        <div className="mt-12 space-y-12 border-t border-[#ebe3d5] pt-10">
          {entry.detail.map((section, sIdx) => (
            <section key={section.heading.en}>
              <div className="flex items-baseline gap-3">
                <span className="font-mono-ui text-[11.5px] text-[#b8864b]">0{sIdx + 1}</span>
                <h2 className="font-serif-zh text-[22px] font-medium text-[#171512] sm:text-[24px]">
                  {t(section.heading)}
                </h2>
              </div>
              <DetailSectionBody section={section} />
            </section>
          ))}
          {entry.slug === "fluentflow" && <FluentFlowDemo />}
          {entry.timeline && (
            <section aria-labelledby="entry-timeline-heading">
              <h2 id="entry-timeline-heading" className="font-serif-zh text-[26px] font-medium text-[#171512] sm:text-[30px]">
                {t(entry.timeline.heading)}
              </h2>
              <ol role="list" className="ml-[5px] mt-6 space-y-8 border-l border-[#dac8ae] sm:space-y-10">
                {entry.timeline.stages.map((stage) => (
                  <li key={stage.heading.en} className="relative pl-5 sm:pl-7">
                    <span aria-hidden className="absolute -left-[5px] top-[0.8em] size-[9px] rounded-full bg-[#a66b32] ring-4 ring-[#fcfaf5]" />
                    <h3 className="font-serif-zh text-[20px] font-medium leading-snug text-[#2c2319] sm:text-[23px]">
                      {t(stage.heading)}
                    </h3>
                    <DetailSectionBody section={stage} />
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>

        {/* Seamless next/previous navigation across all experience & project write-ups */}
        <nav
          aria-label={t({ zh: "更多作品与经历", en: "More entries" })}
          className="print-hide mt-16 grid gap-3 border-t border-[#ebe3d5] pt-9 sm:grid-cols-2"
        >
          <Link
            href={`/p/${prev.slug}`}
            className="group rounded-xl border border-[#e7dfd0] bg-[#faf6ee]/70 px-4 py-3.5 transition-all duration-200 hover:border-[#d3be9a] hover:bg-[#f4ecdd]"
          >
            <span className="text-[11.5px] text-[#857867]">{t({ zh: "← 上一篇", en: "← Previous" })}</span>
            <p className="mt-1 font-serif-zh text-[17px] text-[#171512] transition-colors group-hover:text-[#9c5816]">
              {prev.title}
            </p>
          </Link>
          <Link
            href={`/p/${next.slug}`}
            className="group rounded-xl border border-[#e7dfd0] bg-[#faf6ee]/70 px-4 py-3.5 text-left transition-all duration-200 hover:border-[#d3be9a] hover:bg-[#f4ecdd] sm:text-right"
          >
            <span className="text-[11.5px] text-[#857867]">{t({ zh: "下一篇 →", en: "Next →" })}</span>
            <p className="mt-1 font-serif-zh text-[17px] text-[#171512] transition-colors group-hover:text-[#9c5816]">
              {next.title}
            </p>
          </Link>
        </nav>

        <footer className="print-hide mt-10 flex flex-wrap items-center justify-between gap-4 text-[13.5px] text-[#6d6355]">
          <Link href="/" className="link-draw hover:text-[#171512]">
            {t({ zh: "← 回到摊子", en: "← Back to the stall" })}
          </Link>
          <Link href="/resume" className="link-draw hover:text-[#171512]">
            {t({ zh: "查看完整简历 →", en: "Full resume →" })}
          </Link>
        </footer>
      </main>
    </div>
  );
}

function DetailSectionBody({ section }: { section: DetailSection }) {
  const { t } = useLang();

  return (
    <>
      <div className="mt-4 space-y-4">
        {section.body.map((paragraph, index) => (
          <p key={index} className="text-[15.5px] leading-[1.9] text-[#353029] sm:text-[16px]">
            {t(paragraph).split("**").map((text, part) => part % 2 === 0 ? text : (
              <strong key={part} className="font-medium text-[#2c2319] underline decoration-[#e6c499] decoration-[3px] underline-offset-[3px]">
                {text}
              </strong>
            ))}
          </p>
        ))}
      </div>
      {section.steps && (
        <ol className="mt-5 flex flex-wrap gap-x-2 gap-y-2 rounded-xl border border-[#e8d9c0] bg-[#f9f1e2] px-3 py-2.5 text-[13px] font-medium text-[#5d4125] sm:gap-x-3 sm:px-4">
          {section.steps.map((step, index) => (
            <li key={step.en} className="flex items-center gap-2 sm:gap-3">
              {index > 0 && <span aria-hidden className="text-[#996a3d]">→</span>}
              {t(step)}
            </li>
          ))}
        </ol>
      )}
      {section.image && <ScreenshotFigure image={section.image} className="mt-6" lazy />}
    </>
  );
}

function ScreenshotFigure({ image, className, lazy }: { image: Screenshot; className: string; lazy?: boolean }) {
  const { t } = useLang();
  const dialog = useRef<HTMLDialogElement>(null);
  const caption = t(image.caption);

  return (
    <figure className={className}>
      <button
        type="button"
        onClick={(event) => {
          event.currentTarget.focus({ preventScroll: true });
          dialog.current?.showModal();
        }}
        aria-label={t({ zh: "放大查看", en: "Expand" }) + " · " + caption}
        aria-haspopup="dialog"
        className="group relative block w-full overflow-hidden rounded-2xl border border-[#e7dfd0] bg-[#f5efe4]/80 p-2 text-left shadow-[0_24px_54px_-28px_rgba(60,40,12,0.3)] transition-colors duration-200 hover:border-[#d5c3a3] sm:p-3"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={image.src}
          alt={caption}
          loading={lazy ? "lazy" : undefined}
          className="w-full rounded-xl border border-[#ebe3d4] motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-[1.008]"
        />
        <span className="print-hide pointer-events-none absolute bottom-4 right-4 rounded-full bg-[#171512]/[0.72] px-2.5 py-1 text-[11px] text-[#f5efe6] opacity-0 backdrop-blur-sm transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
          {t({ zh: "放大查看", en: "Expand" })}
        </span>
      </button>
      <figcaption className="mt-3 text-center text-[13px] text-[#6d6355]">{caption}</figcaption>

      <dialog
        ref={dialog}
        aria-label={caption}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        className="print-hide m-auto max-h-[calc(100%-2rem)] max-w-[calc(100%-2rem)] overflow-auto bg-transparent text-white backdrop:bg-black/85 backdrop:backdrop-blur-sm sm:max-w-[min(64rem,calc(100%-4rem))]"
      >
        <div className="w-fit max-w-full">
          <button
            type="button"
            autoFocus
            onClick={() => dialog.current?.close()}
            className="mb-2.5 ml-auto block rounded-full border border-white/30 bg-[#171512] px-4 py-2 text-sm hover:bg-[#342d25] focus-visible:outline focus-visible:outline-offset-[-3px]"
          >
            {t({ zh: "关闭大图", en: "Close preview" })}
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image.src}
            alt={caption}
            loading="lazy"
            className="max-h-[calc(100dvh-8rem)] w-auto max-w-full rounded-xl border border-white/15 object-contain shadow-2xl"
          />
          <p className="mt-3 max-w-5xl text-center text-xs text-white/85">{caption}</p>
        </div>
      </dialog>
    </figure>
  );
}
