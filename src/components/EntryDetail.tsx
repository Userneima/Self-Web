"use client";

import Link from "next/link";
import { useRef } from "react";
import ReadingShell from "@/components/ReadingShell";
import { allEntries, type DetailSection, type Screenshot } from "@/content/resume";
import { useLang, usePageTitle } from "@/lib/lang";
import AgentSystemDiagram from "./AgentSystemDiagram";
import DailyBriefDiagram from "./DailyBriefDiagram";
import NoteGenerationDiagram from "./NoteGenerationDiagram";
import OnboardingDiagram from "./OnboardingDiagram";
import GlimmerSystemDiagram from "./GlimmerSystemDiagram";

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
    <ReadingShell
      nav={
        <nav aria-label={t({ zh: "页面导航", en: "Breadcrumb" })} className="flex items-center gap-2 text-[13.5px] text-[#5e5548]">
          <Link href="/" className="link-draw hover:text-[#1c1814]">
            {t({ zh: "← 回到摊子", en: "← Stall" })}
          </Link>
          <span aria-hidden className="text-[#c5baa8]">/</span>
          <Link href="/resume" className="link-draw hover:text-[#1c1814]">
            {t({ zh: "简历", en: "Resume" })}
          </Link>
        </nav>
      }
    >
      <main className="mx-auto max-w-[680px] px-5 pb-24 pt-9 motion-safe:animate-[entry-appear_400ms_cubic-bezier(0.22,1,0.36,1)] sm:px-6 md:pt-14">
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

        {entry.links.length > 0 && (
          <div className="mt-5 flex flex-wrap gap-2.5">
            {entry.links.map((l) => (
              <a
                key={l.href}
                href={l.href}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#d5bc93] bg-[#faf3e4] px-3.5 py-1.5 text-[13px] font-medium text-[#8f4714] transition-colors duration-150 hover:border-[#c13b2a] hover:bg-[#fff8ee] hover:text-[#c13b2a]"
              >
                <span>{t(l.label)}</span>
                <span aria-hidden>↗</span>
              </a>
            ))}
          </div>
        )}

        {entry.image ? (
          <ScreenshotFigure image={entry.image} className="mt-10" />
        ) : (
          entry.slug === "agent-workspace" && <AgentSystemDiagram className="mt-10" />
        )}

        <div className="mt-12 space-y-12 border-t border-[#e4d8c4] pt-10">
          {entry.detail.map((section) => (
            <section key={section.heading.en}>
              <h2 className="font-serif-zh text-[22px] font-semibold text-[#1c1814] sm:text-[24px]">
                {t(section.heading)}
              </h2>
              <DetailSectionBody section={section} />
            </section>
          ))}
          {entry.timeline && (
            <section aria-labelledby="entry-timeline-heading">
              <h2 id="entry-timeline-heading" className="font-serif-zh text-[24px] font-semibold text-[#1c1814] sm:text-[28px]">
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

        <nav
          aria-label={t({ zh: "更多作品与经历", en: "More entries" })}
          className="print-hide mt-16 grid gap-3 border-t border-[#e4d8c4] pt-9 sm:grid-cols-2"
        >
          <Link
            href={`/p/${prev.slug}`}
            className="group rounded-xl border border-[#dfd2bc] bg-[#fffdf8] px-4 py-3.5 transition-colors duration-150 hover:border-[#c13b2a]/50 hover:bg-[#f7f0e2]"
          >
            <span className="font-mono-ui text-[12px] text-[#857867]">{t({ zh: "← 上一篇", en: "← Previous" })}</span>
            <p className="mt-1 font-serif-zh text-[17px] font-semibold text-[#1c1814] transition-colors group-hover:text-[#c13b2a]">
              {prev.title}
            </p>
          </Link>
          <Link
            href={`/p/${next.slug}`}
            className="group rounded-xl border border-[#dfd2bc] bg-[#fffdf8] px-4 py-3.5 text-left transition-colors duration-150 hover:border-[#c13b2a]/50 hover:bg-[#f7f0e2] sm:text-right"
          >
            <span className="font-mono-ui text-[12px] text-[#857867]">{t({ zh: "下一篇 →", en: "Next →" })}</span>
            <p className="mt-1 font-serif-zh text-[17px] font-semibold text-[#1c1814] transition-colors group-hover:text-[#c13b2a]">
              {next.title}
            </p>
          </Link>
        </nav>
      </main>
    </ReadingShell>
  );
}

function DetailSectionBody({ section }: { section: DetailSection }) {
  const { t } = useLang();

  const paragraphs = (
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
  );

  return (
    <>
      {section.lead ? (
        <p className="mt-3 text-[17px] font-semibold leading-[1.7] text-[#241c14] sm:text-[18px]">{t(section.lead)}</p>
      ) : (
        paragraphs
      )}
      {section.diagram === "note-generation" && <NoteGenerationDiagram />}
      {section.diagram === "glimmer-system" && <GlimmerSystemDiagram />}
      {section.diagram === "daily-brief" && <DailyBriefDiagram />}
      {section.diagram === "agent-system" && <AgentSystemDiagram />}
      {section.diagram === "onboarding" && <OnboardingDiagram />}
      {section.image && <ScreenshotFigure image={section.image} className="mt-6" lazy />}
      {section.lead && (
        <details className="group mt-4">
          <summary className="inline-flex cursor-pointer list-none items-center gap-1 text-[13.5px] text-[#8f4714] hover:text-[#c13b2a] [&::-webkit-details-marker]:hidden">
            <span className="group-open:hidden">{t({ zh: "展开完整经过", en: "Read the full story" })}</span>
            <span className="hidden group-open:inline">{t({ zh: "收起", en: "Collapse" })}</span>
            <span aria-hidden className="transition-transform duration-150 group-open:rotate-180">⌄</span>
          </summary>
          {paragraphs}
        </details>
      )}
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
        className="group block w-full cursor-zoom-in overflow-hidden rounded-xl border border-[#e4d8c4] bg-[#f4ebdc] p-2 text-left transition-colors duration-150 hover:border-[#c13b2a]/45 sm:p-2.5"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={image.src}
          alt={caption}
          loading={lazy ? "lazy" : undefined}
          className="w-full rounded-lg border border-[#e4d4bc]"
        />
      </button>
      <figcaption className="mt-2.5 text-center text-[13px] text-[#6d6355]">{caption}</figcaption>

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
            className="mb-2.5 ml-auto block rounded-full border border-white/30 bg-[#171512] px-4 py-1.5 text-sm hover:bg-[#342d25] focus-visible:outline focus-visible:outline-offset-[-3px]"
          >
            {t({ zh: "关闭", en: "Close" })}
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
