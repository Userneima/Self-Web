"use client";

import Link from "next/link";
import { forwardRef, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, type MotionValue } from "framer-motion";
import ClickSpark from "@/components/motion/ClickSpark";
import GradualBlur from "@/components/motion/GradualBlur";
import OctopusSticker from "@/components/motion/OctopusSticker";
import WarmTooltip, { WarmTooltipGroup } from "@/components/motion/WarmTooltip";
import { education, experience, info, projects, skills, type Entry } from "@/content/resume";
import { contacts, showStory } from "@/content/story";
import { SoundToggle, useAudio } from "@/lib/audio";
import { copyText } from "@/lib/clipboard";
import { LangToggle, useLang, usePageTitle } from "@/lib/lang";

const socialContacts = contacts.filter((c) => !c.href.startsWith("mailto:"));

function HankoStamp({ visible, reduce }: { visible: boolean; reduce: boolean }) {
  const { t } = useLang();
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          aria-live="polite"
          initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 1.45, rotate: -14 }}
          animate={reduce ? { opacity: 1 } : { opacity: 1, scale: 1, rotate: -7 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.92, transition: { duration: 0.1 } }}
          transition={reduce ? { duration: 0.12 } : { type: "spring", stiffness: 460, damping: 24 }}
          className="print-hide pointer-events-none absolute right-4 top-4 z-20 select-none rounded-[5px] border-2 border-[#c13b2a]/90 bg-[#fffaf3]/95 p-[2px] shadow-[0_2px_10px_rgba(193,59,42,0.16)] sm:right-5 sm:top-5"
        >
          <div className="border border-[#c13b2a]/45 px-2 py-0.5 text-center">
            <span className="font-serif-zh block text-[11.5px] font-semibold leading-tight tracking-[0.12em] text-[#c13b2a]">
              {t({ zh: "已复制", en: "COPIED" })}
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Section({
  index,
  title,
  count,
  desktopOnlyCount = false,
  children,
}: {
  index: string;
  title: string;
  count?: string;
  desktopOnlyCount?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-12 border-t border-[#e4d6be] pt-7 sm:mt-14 sm:pt-8">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="flex items-baseline gap-2.5 text-[#1c1814]">
          <span className="font-mono-ui text-[11.5px] font-medium tracking-[0.1em] text-[#9c6528]">{index}</span>
          <span className="font-serif-zh text-[22px] font-semibold tracking-[0.01em] sm:text-[25px]">{title}</span>
        </h2>
        {count && (
          <span
            className={
              "font-mono-ui text-[11px] text-[#9a8d7b] " +
              (desktopOnlyCount ? "hidden sm:inline [@media(hover:none)]:hidden" : "")
            }
          >
            {count}
          </span>
        )}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function EntryRow({
  entry,
  onEnter,
  onLeave,
}: {
  entry: Entry;
  onEnter: (e: Entry, ev?: React.MouseEvent) => void;
  onLeave: () => void;
}) {
  const { t } = useLang();
  return (
    <li>
      <Link
        href={`/p/${entry.slug}`}
        onMouseEnter={(ev) => onEnter(entry, ev)}
        onMouseLeave={onLeave}
        onFocus={() => onEnter(entry)}
        onBlur={onLeave}
        className="group -mx-3.5 block rounded-xl border border-transparent px-3.5 py-3.5 transition-all duration-200 hover:border-[#e4d5bc] hover:bg-[#fffdf8]/85 focus-visible:border-[#c13b2a]/50 focus-visible:bg-[#fffdf8]/85 sm:-mx-4 sm:px-4"
      >
        <div className="grid grid-cols-[1fr_auto] items-baseline gap-x-4 gap-y-1">
          <span className="font-serif-zh text-[18.5px] font-semibold tracking-[-0.01em] text-[#1c1814] sm:text-[20px]">
            {entry.title}
            <span
              aria-hidden
              className="ml-2 inline-block text-[14px] text-[#c13b2a] opacity-65 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100"
            >
              ↗
            </span>
          </span>
          <span className="font-mono-ui text-[12px] text-[#7c7061]">{t(entry.time)}</span>
          <span className="col-span-2 text-[14.5px] text-[#5e5448] sm:text-[15px]">{t(entry.role)}</span>
        </div>

        <p className="font-mono-ui mt-2 text-[11.5px] tracking-[0.02em] text-[#8d7f6d]">
          {entry.tags.join(" · ")}
        </p>

        {/* Touch screens have no hover card, so show preview copy & thumbnail inline. */}
        <div className="mt-3 space-y-2.5 [@media(hover:hover)]:hidden">
          <p className="text-[13.5px] leading-relaxed text-[#6b6256]">{t(entry.preview)}</p>
          {entry.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={entry.image.src}
              alt={t(entry.image.caption)}
              loading="lazy"
              className="aspect-[16/10] w-full rounded-lg border border-[#dfd2bc] object-cover object-left-top"
            />
          )}
          <span className="inline-block text-xs font-medium text-[#c13b2a]">
            {t({ zh: "查看详情 →", en: "Read details →" })}
          </span>
        </div>
      </Link>
    </li>
  );
}

const PreviewCard = forwardRef<HTMLDivElement, { entry: Entry; x: MotionValue<number>; y: MotionValue<number> }>(
  function PreviewCard({ entry, x, y }, ref) {
    const { t } = useLang();
    return (
      <motion.div
        ref={ref}
        style={{ left: x, top: y }}
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none fixed z-50 hidden w-[312px] overflow-hidden rounded-2xl border border-[#dfd2bc] bg-[#fffdf9]/[0.98] p-4 shadow-[0_24px_52px_-16px_rgba(45,30,10,0.24)] backdrop-blur-md [@media(hover:hover)]:block"
      >
        <div aria-hidden className="pointer-events-none absolute inset-[5px] rounded-[11px] border border-[#e6d8c0]/55" />
        <div className="relative z-10">
          {entry.image && (
            <div className="mb-3.5 overflow-hidden rounded-xl border border-[#e6d8c0] bg-[#f7f2e8]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={entry.image.src}
                alt=""
                className="aspect-[16/10] w-full object-cover object-left-top"
              />
            </div>
          )}
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-serif-zh text-[18px] font-semibold text-[#1c1814]">{entry.title}</p>
            <span className="font-mono-ui text-[11px] text-[#8d8170]">{t(entry.time)}</span>
          </div>
          <p className="mt-1.5 text-[13px] leading-[1.65] text-[#564e43]">{t(entry.preview)}</p>
          <p className="font-mono-ui mt-2.5 text-[10.5px] tracking-[0.02em] text-[#8d7f6d]">
            {entry.tags.join(" · ")}
          </p>
          <p className="mt-3 text-[11.5px] font-medium text-[#c13b2a]">
            {t({ zh: "点一下看完整介绍 →", en: "Click for full write-up →" })}
          </p>
        </div>
      </motion.div>
    );
  },
);

function splitSkill(text: string): [string, string | null] {
  const zhIdx = text.indexOf("：");
  if (zhIdx !== -1) return [text.slice(0, zhIdx), text.slice(zhIdx + 1).trim()];
  const enIdx = text.indexOf(":");
  if (enIdx !== -1) return [text.slice(0, enIdx), text.slice(enIdx + 1).trim()];
  return [text, null];
}

export default function Resume() {
  const { lang, t } = useLang();
  const { playStampThud } = useAudio();
  const reduce = Boolean(useReducedMotion());
  const [hovered, setHovered] = useState<Entry | null>(null);
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<number | null>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const x = useSpring(mx, { stiffness: 460, damping: 38 });
  const y = useSpring(my, { stiffness: 460, damping: 38 });
  const card = useRef<HTMLDivElement>(null);

  usePageTitle({ zh: "简历 · 王愉超", en: "Resume · Wang Yuchao" });

  useEffect(
    () => () => {
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    },
    [],
  );

  function clampCoords(clientX: number, clientY: number) {
    const w = 312;
    const nx = clientX + 24 + w > window.innerWidth ? Math.max(12, clientX - w - 24) : clientX + 24;
    const h = card.current?.offsetHeight ?? 360;
    const ny = Math.max(16, Math.min(clientY + 14, window.innerHeight - h - 16));
    return [nx, ny] as const;
  }

  function onMove(e: React.MouseEvent) {
    const [nx, ny] = clampCoords(e.clientX, e.clientY);
    mx.set(nx);
    my.set(ny);
  }

  function handleEnter(entry: Entry, ev?: React.MouseEvent) {
    if (ev) {
      const [nx, ny] = clampCoords(ev.clientX, ev.clientY);
      // Jump straight to cursor on initial entry so the card never flies in from (0,0).
      mx.jump(nx);
      my.jump(ny);
    }
    setHovered(entry);
  }

  function copyEmail(email: string) {
    void copyText(email).then((ok) => {
      if (!ok) return;
      playStampThud();
      setCopied(true);
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopied(false), 2200);
    });
  }

  return (
    <div className="paper-surface relative min-h-screen text-[#1c1814]" onMouseMove={onMove}>
      <div aria-hidden className="paper-grain-overlay fixed inset-0" />

      <header className="print-hide sticky top-0 z-30 border-b border-[#dfd2bc]/80 bg-[#faf6ee]/[0.88] backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[960px] items-center justify-between px-5 sm:px-6 md:px-10">
          <Link href="/" className="link-draw text-[13.5px] text-[#5e5548] hover:text-[#1c1814]">
            {t({ zh: "← 回到摊子", en: "← Back to the stall" })}
          </Link>
          <div className="flex items-center gap-3 sm:gap-4">
            {showStory && (
              <Link href="/story" className="link-draw text-[13.5px] text-[#5e5548] hover:text-[#1c1814]">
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
                content={t({ zh: "打印或存为 PDF", en: "Print or save PDF" })}
              >
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="link-draw hidden text-[13.5px] text-[#5e5548] hover:text-[#1c1814] sm:inline-block"
                >
                  {t({ zh: "打印", en: "Print" })}
                </button>
              </WarmTooltip>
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

      <main className="relative z-10 mx-auto max-w-[740px] px-5 pb-28 pt-10 motion-safe:animate-[entry-appear_450ms_cubic-bezier(0.22,1,0.36,1)] sm:px-6 md:pt-14">
        <div className="mb-10 flex items-center justify-center gap-4 text-left sm:mb-12">
          <OctopusSticker />
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1
                className={
                  "font-serif-zh text-[34px] font-semibold leading-tight text-[#1c1814] sm:text-[40px] " +
                  (lang === "zh" ? "tracking-[0.06em]" : "tracking-[-0.02em]")
                }
              >
                {t({ zh: "王愉超", en: "Wang Yuchao" })}
              </h1>
              <span
                aria-hidden
                className="font-serif-zh inline-block -rotate-6 rounded-[4px] border-[1.5px] border-[#c13b2a] bg-[#fffaf3]/[0.92] px-1.5 py-0.5 text-[11px] font-semibold leading-none tracking-[0.1em] text-[#c13b2a]"
              >
                {t({ zh: "愉超", en: "YC" })}
              </span>
            </div>
            <p className="font-mono-ui mt-1 text-[11.5px] tracking-[0.06em] text-[#7c7061]">
              {t({ zh: "AI 产品经理 · 杭州", en: "AI PRODUCT MANAGER · HANGZHOU" })}
            </p>
          </div>
        </div>

        <section
          aria-labelledby="resume-about-heading"
          className="relative rounded-xl border border-[#dfd2bc] bg-[#fffdf8]/[0.82] px-5 py-5 sm:px-6 sm:py-6"
        >
          <div aria-hidden className="pointer-events-none absolute inset-[5px] rounded-[8px] border border-[#e6d8c0]/60" />
          <HankoStamp visible={copied} reduce={reduce} />

          <div className="relative z-10">
            <h2
              id="resume-about-heading"
              className="font-mono-ui mb-3.5 text-[11px] font-medium tracking-[0.12em] text-[#9c6528]"
            >
              01 · {t({ zh: "个人信息", en: "ABOUT" })}
            </h2>
            <dl className="grid gap-x-10 gap-y-2.5 text-[14.5px] sm:grid-cols-2">
              {info.map((item) => {
                const val = t(item.value);
                const isEmail = Boolean(item.copyable || item.href?.startsWith("mailto:"));
                return (
                  <div
                    key={item.label.en}
                    className={"flex flex-wrap items-baseline gap-x-2 gap-y-1 " + (isEmail ? "sm:col-span-2" : "")}
                  >
                    <dt className="text-[#857765]">
                      {t(item.label)}
                      {t({ zh: "：", en: ":" })}
                    </dt>
                    <dd className="flex flex-wrap items-center gap-2 text-[#1c1814]">
                      {isEmail ? (
                        <ClickSpark
                          sparkColor={["#c13b2a", "#d96a42", "#c88d4c"]}
                          shape="line"
                          sparkCount={7}
                          sparkSize={8}
                          sparkRadius={22}
                          sparkWidth={1.6}
                          duration={340}
                          easing="ease-out"
                          disabled={reduce}
                          className="inline-flex flex-wrap items-center gap-2"
                        >
                          <button
                            type="button"
                            onClick={() => copyEmail(val)}
                            aria-label={t({ zh: `点击复制邮箱 ${val}`, en: `Click to copy email ${val}` })}
                            className="link-draw font-mono-ui text-left text-[13.5px]"
                          >
                            {val}
                          </button>
                          <button
                            type="button"
                            onClick={() => copyEmail(val)}
                            className="print-hide rounded-full border border-[#d5b990] bg-[#faf2e2] px-2.5 py-0.5 text-[11.5px] font-medium text-[#7c4714] transition-colors hover:border-[#c13b2a] hover:bg-[#fff8ee] hover:text-[#c13b2a]"
                          >
                            {copied ? t({ zh: "已复制 ✓", en: "Copied ✓" }) : t({ zh: "复制盖章", en: "Copy" })}
                          </button>
                        </ClickSpark>
                      ) : item.href ? (
                        <a href={item.href} className="link-draw font-mono-ui text-[13.5px]">
                          {val}
                        </a>
                      ) : (
                        <span>{val}</span>
                      )}
                    </dd>
                  </div>
                );
              })}
            </dl>
            <div className="print-hide mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#efe4d0] pt-4 text-[13.5px] text-[#756a5b]">
              {socialContacts.map((c) => (
                <a
                  key={c.href}
                  href={c.href}
                  target="_blank"
                  rel="noreferrer"
                  className="link-draw inline-flex items-center gap-1 hover:text-[#1c1814]"
                >
                  <span>{lang === "zh" ? c.label : (c.labelEn ?? c.label)}</span>
                  <span aria-hidden className="text-[11px] text-[#c13b2a]">
                    ↗
                  </span>
                </a>
              ))}
            </div>
          </div>
        </section>

        <Section
          index="02"
          title={t({ zh: "实习经历", en: "Experience" })}
          count={t({ zh: "悬停预览 · 点击展开", en: "Hover to preview · click to read" })}
          desktopOnlyCount
        >
          <ul className="divide-y divide-[#b89666]/20">
            {experience.map((e) => (
              <EntryRow key={e.slug} entry={e} onEnter={handleEnter} onLeave={() => setHovered(null)} />
            ))}
          </ul>
        </Section>

        <Section index="03" title={t({ zh: "教育经历", en: "Education" })}>
          <ul className="space-y-6">
            {education.map((e) => (
              <li key={e.title.en} className="grid grid-cols-[1fr_auto] items-baseline gap-x-4 gap-y-1">
                <span className="font-serif-zh text-[18.5px] font-semibold text-[#1c1814] sm:text-[19.5px]">
                  {t(e.title)}
                </span>
                <span className="font-mono-ui text-[12px] text-[#7c7061]">{t(e.time)}</span>
                <span className="col-span-2 text-[14.5px] text-[#4c453c] sm:text-[15px]">{t(e.role)}</span>
                <span className="col-span-2 text-[14px] leading-relaxed text-[#72685b]">{t(e.sub)}</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section
          index="04"
          title={t({ zh: "自己做的东西", en: "Things I built" })}
          count={t({ zh: `${projects.length} 个项目`, en: `${projects.length} projects` })}
        >
          <ul className="divide-y divide-[#b89666]/20">
            {projects.map((p) => (
              <EntryRow key={p.slug} entry={p} onEnter={handleEnter} onLeave={() => setHovered(null)} />
            ))}
          </ul>
        </Section>

        <Section index="05" title={t({ zh: "技能", en: "Skills" })}>
          <ul className="space-y-2.5 text-[15px] leading-relaxed text-[#3c362e]">
            {skills.map((s) => {
              const [head, rest] = splitSkill(t(s));
              return (
                <li key={s.en} className="flex items-start gap-3">
                  <span aria-hidden className="mt-[0.58em] h-1.5 w-1.5 shrink-0 rounded-[1px] bg-[#c13b2a]/75" />
                  <span>
                    <strong className="font-medium text-[#1c1814]">{head}</strong>
                    {rest && (
                      <>
                        <span className="text-[#998c7a]">{t({ zh: "：", en: ": " })}</span>
                        <span className="text-[#4f463a]">{rest}</span>
                      </>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        </Section>

        <footer className="print-hide mt-20 flex flex-wrap items-center justify-between gap-4 border-t border-[#e4d6be] pt-8 text-[14px] text-[#6d6355]">
          <Link href="/" className="link-draw hover:text-[#1c1814]">
            {t({ zh: "← 回到摊子", en: "← Back to the stall" })}
          </Link>
          {showStory && (
            <Link href="/story" className="link-draw text-[#c13b2a] hover:text-[#9b2c1d]">
              {t({ zh: "读一读我的故事 →", en: "Read my story →" })}
            </Link>
          )}
        </footer>
      </main>

      <AnimatePresence>
        {hovered && <PreviewCard ref={card} key={hovered.slug} entry={hovered} x={x} y={y} />}
      </AnimatePresence>
    </div>
  );
}
