"use client";

import Link from "next/link";
import { useRef } from "react";
import GradualBlur from "@/components/motion/GradualBlur";
import WarmTooltip, { WarmTooltipGroup } from "@/components/motion/WarmTooltip";
import { allEntries, type DetailSection, type Screenshot } from "@/content/resume";
import { showStory } from "@/content/story";
import { SoundToggle } from "@/lib/audio";
import { LangToggle, useLang, usePageTitle } from "@/lib/lang";
import AgentSystemDiagram from "./AgentSystemDiagram";
import DailyBriefDiagram from "./DailyBriefDiagram";
import NoteGenerationDiagram from "./NoteGenerationDiagram";
import TaskCarryoverDiagram from "./TaskCarryoverDiagram";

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
    <div className="paper-surface relative min-h-screen text-[#1c1814]">
      <div aria-hidden className="paper-grain-overlay fixed inset-0" />

      {/* Sticky header always preserves a direct visible link back home AND back to resume. */}
      <header className="print-hide sticky top-0 z-30 border-b border-[#dfd2bc]/80 bg-[#faf6ee]/[0.88] backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[960px] items-center justify-between px-5 sm:px-6 md:px-10">
          <nav aria-label={t({ zh: "页面导航", en: "Breadcrumb" })} className="flex items-center gap-2 text-[13.5px] text-[#5e5548]">
            <Link href="/" className="link-draw hover:text-[#1c1814]">
              {t({ zh: "← 回到摊子", en: "← Stall" })}
            </Link>
            <span aria-hidden className="text-[#c5baa8]">/</span>
            <Link href="/resume" className="link-draw hover:text-[#1c1814]">
              {t({ zh: "简历", en: "Resume" })}
            </Link>
          </nav>
          <div className="flex items-center gap-2.5 sm:gap-3.5">
            {showStory && (
              <Link href="/story" className="link-draw hidden text-[13.5px] text-[#5e5548] hover:text-[#1c1814] sm:inline-block">
                {t({ zh: "我的故事", en: "My story" })}
              </Link>
            )}
            <WarmTooltipGroup delay={260} warmWindow={500}>
              <WarmTooltip
                side="bottom"
                size="sm"
                surfaceColor="#231c15"
                inkColor="#faf4e8"
                showFuse={false}
                content={t({ zh: "背景音乐与音效", en: "BGM & sound" })}
              >
                <SoundToggle variant="light" />
              </WarmTooltip>
              <WarmTooltip
                side="bottom"
                size="sm"
                surfaceColor="#231c15"
                inkColor="#faf4e8"
                showFuse={false}
                content={t({ zh: "切换中英文", en: "Switch language" })}
              >
                <LangToggle variant="light" />
              </WarmTooltip>
            </WarmTooltipGroup>
          </div>
        </div>
      </header>

      <GradualBlur
        position="top"
        target="page"
        height="2.25rem"
        strength={1.1}
        layers={4}
        tint="rgba(250, 246, 238, 0.88)"
        autoHide
        zIndex={20}
        style={{ top: 57 }}
        className="print-hide"
      />

      <main className="relative z-10 mx-auto max-w-[700px] px-5 pb-28 pt-9 motion-safe:animate-[entry-appear_450ms_cubic-bezier(0.22,1,0.36,1)] sm:px-6 md:pt-14">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-[#7c7061]">
          <span>{t(entry.role)}</span>
          <span aria-hidden className="text-[#c9bda9]">·</span>
          <span className="font-mono-ui text-[12px]">{t(entry.time)}</span>
        </div>

        <h1
          className={
            "mt-3 font-serif-zh text-[34px] font-semibold leading-[1.15] text-[#1c1814] sm:text-[42px] " +
            (lang === "zh" ? "tracking-[0.01em]" : "tracking-[-0.025em]")
          }
        >
          {entry.title}
        </h1>

        <p className="mt-5 text-[16.5px] leading-[1.8] text-[#453e35] sm:text-[17.5px]">{t(entry.preview)}</p>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
          <p className="font-mono-ui text-[12px] tracking-[0.02em] text-[#8d7f6d]">
            {entry.tags.join(" · ")}
          </p>

          {entry.links.length > 0 && (
            <div className="flex flex-wrap gap-2.5">
              {entry.links.map((l) => (
                <a
                  key={l.href}
                  href={l.href}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#d5bc93] bg-[#faf3e4] px-3.5 py-1.5 text-[13px] font-medium text-[#8f4714] transition-all duration-200 hover:border-[#c13b2a] hover:bg-[#fff8ee] hover:text-[#c13b2a]"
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
          entry.slug === "agent-workspace" && <AgentSystemDiagram className="mt-10" />
        )}

        <div className="mt-12 space-y-12 border-t border-[#e4d6be] pt-10">
          {entry.detail.map((section, sIdx) => (
            <section key={section.heading.en}>
              <div className="flex items-baseline gap-3">
                <span className="font-mono-ui text-[11.5px] font-medium text-[#c13b2a]">0{sIdx + 1}</span>
                <h2 className="font-serif-zh text-[22px] font-semibold text-[#1c1814] sm:text-[24px]">
                  {t(section.heading)}
                </h2>
              </div>
              <DetailSectionBody section={section} />
            </section>
          ))}
          {entry.timeline && (
            <section aria-labelledby="entry-timeline-heading">
              <h2 id="entry-timeline-heading" className="font-serif-zh text-[25px] font-semibold text-[#1c1814] sm:text-[29px]">
                {t(entry.timeline.heading)}
              </h2>
              <ol role="list" className="ml-[5px] mt-6 space-y-8 border-l border-[#dcc9ab] sm:space-y-10">
                {entry.timeline.stages.map((stage) => (
                  <li key={stage.heading.en} className="relative pl-5 sm:pl-7">
                    <span
                      aria-hidden
                      className="absolute -left-[5px] top-[0.78em] size-[9px] rounded-full border-2 border-[#c13b2a] bg-[#faf6ee] ring-4 ring-[#faf6ee]"
                    />
                    <h3 className="font-serif-zh text-[20px] font-semibold leading-snug text-[#241c14] sm:text-[22px]">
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
          className="print-hide mt-16 grid gap-3 border-t border-[#e4d6be] pt-9 sm:grid-cols-2"
        >
          <Link
            href={`/p/${prev.slug}`}
            className="group relative overflow-hidden rounded-xl border border-[#dfd2bc] bg-[#fffdf8]/75 px-4 py-3.5 transition-all duration-200 hover:border-[#c13b2a]/55 hover:bg-[#fff9f0]"
          >
            <div aria-hidden className="pointer-events-none absolute inset-[4px] rounded-[8px] border border-[#e6d8c0]/45" />
            <span className="relative font-mono-ui text-[11px] text-[#857867]">{t({ zh: "← 上一篇", en: "← Previous" })}</span>
            <p className="relative mt-1 font-serif-zh text-[17px] font-semibold text-[#1c1814] transition-colors group-hover:text-[#c13b2a]">
              {prev.title}
            </p>
          </Link>
          <Link
            href={`/p/${next.slug}`}
            className="group relative overflow-hidden rounded-xl border border-[#dfd2bc] bg-[#fffdf8]/75 px-4 py-3.5 text-left transition-all duration-200 hover:border-[#c13b2a]/55 hover:bg-[#fff9f0] sm:text-right"
          >
            <div aria-hidden className="pointer-events-none absolute inset-[4px] rounded-[8px] border border-[#e6d8c0]/45" />
            <span className="relative font-mono-ui text-[11px] text-[#857867]">{t({ zh: "下一篇 →", en: "Next →" })}</span>
            <p className="relative mt-1 font-serif-zh text-[17px] font-semibold text-[#1c1814] transition-colors group-hover:text-[#c13b2a]">
              {next.title}
            </p>
          </Link>
        </nav>

        <footer className="print-hide mt-10 flex flex-wrap items-center justify-between gap-4 text-[13.5px] text-[#6d6355]">
          <Link href="/" className="link-draw hover:text-[#1c1814]">
            {t({ zh: "← 回到摊子", en: "← Back to the stall" })}
          </Link>
          <Link href="/resume" className="link-draw hover:text-[#1c1814]">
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
            {t(paragraph).split("**").map((text, part) =>
              part % 2 === 0 ? (
                text
              ) : (
                <strong key={part} className="u-highlight-a">
                  {text}
                </strong>
              ),
            )}
          </p>
        ))}
      </div>
      {section.diagram === "note-generation" && <NoteGenerationDiagram />}
      {section.diagram === "task-carryover" && <TaskCarryoverDiagram />}
      {section.diagram === "daily-brief" && <DailyBriefDiagram />}
      {section.diagram === "agent-system" && <AgentSystemDiagram />}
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
        className="group relative block w-full overflow-hidden rounded-2xl border border-[#dfd0b6] bg-[#f4ebdc]/85 p-2 text-left shadow-[0_24px_54px_-28px_rgba(60,40,12,0.24)] transition-colors duration-200 hover:border-[#c13b2a]/45 sm:p-3"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={image.src}
          alt={caption}
          loading={lazy ? "lazy" : undefined}
          className="w-full rounded-xl border border-[#e4d4bc] motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-[1.008]"
        />
        <span className="print-hide pointer-events-none absolute bottom-4 right-4 rounded-full bg-[#1c1814]/[0.76] px-2.5 py-1 text-[11px] text-[#faf4e8] opacity-0 backdrop-blur-sm transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
          {t({ zh: "放大查看", en: "Expand" })}
        </span>
      </button>
      <figcaption className="mt-3 text-center text-[13px] text-[#6d6355]">
        <span aria-hidden className="font-mono-ui mr-1.5 text-[11px] text-[#9c6528]">
          PLATE ·
        </span>
        {caption}
      </figcaption>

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
