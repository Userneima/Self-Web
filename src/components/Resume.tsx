"use client";

import Link from "next/link";
import { forwardRef, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, type MotionValue } from "framer-motion";
import { education, experience, info, projects, skills, type Entry } from "@/content/resume";
import { contacts, showStory } from "@/content/story";
import { SoundToggle } from "@/lib/audio";
import { copyText } from "@/lib/clipboard";
import { LangToggle, useLang, usePageTitle } from "@/lib/lang";

// Editorial layout inspired by lawted.tech/resume: centred serif name, warm
// paper surface, hairline section cadence, title + role on the left, tabular
// dates on the right, and a smooth cursor-tracking preview card on desktop.

const socialContacts = contacts.filter((c) => !c.href.startsWith("mailto:"));

function Section({
  title,
  count,
  desktopOnlyCount = false,
  children,
}: {
  title: string;
  count?: string;
  desktopOnlyCount?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-14 border-t border-[#ebe3d5] pt-8 sm:mt-16 sm:pt-9">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="font-serif-zh text-[23px] font-medium tracking-[0.01em] text-[#171512] sm:text-[26px]">
          {title}
        </h2>
        {count && (
          <span
            className={
              "font-mono-ui text-[11px] text-[#a09483] " +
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
        className="group -mx-3.5 block rounded-xl border border-transparent px-3.5 py-3.5 transition-all duration-200 hover:border-[#eadfcb] hover:bg-[#f6f0e4]/85 focus-visible:border-[#d9a35b] focus-visible:bg-[#f6f0e4]/85 sm:-mx-4 sm:px-4"
      >
        <div className="grid grid-cols-[1fr_auto] items-baseline gap-x-4 gap-y-1">
          <span className="text-[18px] font-medium tracking-[-0.01em] text-[#171512] sm:text-[19px]">
            {entry.title}
            <span
              aria-hidden
              className="ml-2 inline-block translate-x-[-3px] text-[#b86d24] opacity-40 transition-all duration-200 group-hover:translate-x-0.5 group-hover:opacity-100"
            >
              →
            </span>
          </span>
          <span className="font-mono-ui text-[12.5px] text-[#7c7264]">{t(entry.time)}</span>
          <span className="col-span-2 text-[14.5px] text-[#5c5449] sm:text-[15px]">{t(entry.role)}</span>
        </div>

        {/* Subtle inline tech tags give scannable signal without cluttering the row. */}
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {entry.tags.map((tag) => (
            <span
              key={tag}
              className="font-mono-ui rounded-full bg-[#f1eadc] px-2.5 py-0.5 text-[11px] text-[#7c582b] transition-colors group-hover:bg-[#eadec8]"
            >
              {tag}
            </span>
          ))}
        </div>

        {/* Touch screens have no hover card, so show preview copy & thumbnail inline. */}
        <div className="mt-3 space-y-2.5 [@media(hover:hover)]:hidden">
          <p className="text-[13.5px] leading-relaxed text-[#6b6256]">{t(entry.preview)}</p>
          {entry.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={entry.image.src}
              alt={t(entry.image.caption)}
              loading="lazy"
              className="aspect-[16/10] w-full rounded-lg border border-[#e7dfd0] object-cover object-left-top"
            />
          )}
          <span className="inline-block text-xs font-medium text-[#b86d24]">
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
        className="pointer-events-none fixed z-50 hidden w-[312px] rounded-2xl border border-[#e5dac6] bg-[#fffdf9]/[0.98] p-4 shadow-[0_24px_52px_-16px_rgba(45,30,10,0.28)] backdrop-blur-md [@media(hover:hover)]:block"
      >
        {entry.image && (
          <div className="mb-3.5 overflow-hidden rounded-xl border border-[#ece4d5] bg-[#f7f2e8]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={entry.image.src}
              alt=""
              className="aspect-[16/10] w-full object-cover object-left-top"
            />
          </div>
        )}
        <div className="flex items-baseline justify-between gap-2">
          <p className="font-serif-zh text-[18px] font-medium text-[#171512]">{entry.title}</p>
          <span className="font-mono-ui text-[11px] text-[#8d8170]">{t(entry.time)}</span>
        </div>
        <p className="mt-1.5 text-[13px] leading-[1.65] text-[#564e43]">{t(entry.preview)}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {entry.tags.map((tag) => (
            <span key={tag} className="font-mono-ui rounded-full bg-[#f3ecdf] px-2.5 py-0.5 text-[10.5px] text-[#7c5323]">
              {tag}
            </span>
          ))}
        </div>
        <p className="mt-3.5 text-[11.5px] font-medium text-[#b86d24]">
          {t({ zh: "点一下看完整介绍 →", en: "Click for full write-up →" })}
        </p>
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
  const reduce = useReducedMotion();
  const [hovered, setHovered] = useState<Entry | null>(null);
  const [copied, setCopied] = useState(false);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const x = useSpring(mx, { stiffness: 460, damping: 38 });
  const y = useSpring(my, { stiffness: 460, damping: 38 });
  const card = useRef<HTMLDivElement>(null);

  usePageTitle({ zh: "简历 · 王愉超", en: "Resume · Wang Yuchao" });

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
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    });
  }

  return (
    <div className="paper-surface min-h-screen text-[#171512]" onMouseMove={onMove}>
      <header className="print-hide sticky top-0 z-30 border-b border-[#ece4d5]/70 bg-[#fcfaf5]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-[960px] items-center justify-between px-5 py-3.5 sm:px-6 md:px-10">
          <Link href="/" className="link-draw text-[13.5px] text-[#5e5548] hover:text-[#171512]">
            {t({ zh: "← 回到摊子", en: "← Back to the stall" })}
          </Link>
          <div className="flex items-center gap-3 sm:gap-4">
            {showStory && (
              <Link href="/story" className="link-draw text-[13.5px] text-[#5e5548] hover:text-[#171512]">
                {t({ zh: "我的故事", en: "My story" })}
              </Link>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="link-draw hidden text-[13.5px] text-[#5e5548] hover:text-[#171512] sm:inline-block"
            >
              {t({ zh: "打印", en: "Print" })}
            </button>
            <SoundToggle variant="light" />
            <LangToggle variant="light" />
          </div>
        </div>
      </header>

      <motion.main
        initial={reduce ? undefined : { opacity: 0, y: 12 }}
        animate={reduce ? undefined : { opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto max-w-[740px] px-5 pb-28 pt-10 sm:px-6 md:pt-14"
      >
        <div className="text-center">
          <h1
            className={
              "font-serif-zh text-[36px] font-medium leading-tight text-[#171512] sm:text-[44px] " +
              (lang === "zh" ? "tracking-[0.12em]" : "tracking-[-0.02em]")
            }
          >
            {t({ zh: "王愉超", en: "Wang Yuchao" })}
          </h1>
          <p className="mt-2.5 text-[14px] text-[#7c7163]">
            {t({ zh: "也可以叫我章鱼烧", en: "Or just call me Takoyaki" })}
          </p>
        </div>

        <Section title={t({ zh: "个人信息", en: "About" })}>
          <dl className="grid gap-x-10 gap-y-2.5 text-[15px] sm:grid-cols-2">
            {info.map((item) => {
              const val = t(item.value);
              const isEmail = Boolean(item.copyable || item.href?.startsWith("mailto:"));
              return (
                <div
                  key={item.label.en}
                  className={"flex flex-wrap items-baseline gap-x-2 gap-y-1 " + (isEmail ? "sm:col-span-2" : "")}
                >
                  <dt className="text-[#786d5f]">
                    {t(item.label)}
                    {t({ zh: "：", en: ":" })}
                  </dt>
                  <dd className="flex flex-wrap items-center gap-2 text-[#171512]">
                    {isEmail ? (
                      <button
                        type="button"
                        onClick={() => copyEmail(val)}
                        title={t({ zh: "点击复制邮箱", en: "Click to copy email" })}
                        className="link-draw font-mono-ui text-left text-[14px]"
                      >
                        {val}
                      </button>
                    ) : item.href ? (
                      <a href={item.href} className="link-draw font-mono-ui text-[14px]">
                        {val}
                      </a>
                    ) : (
                      <span>{val}</span>
                    )}
                    {isEmail && (
                      <button
                        type="button"
                        onClick={() => copyEmail(val)}
                        className="print-hide rounded-full border border-[#dfd5c4] bg-[#faf5eb] px-2.5 py-0.5 text-[11px] text-[#6d5f4c] transition-colors hover:border-[#c3ab86] hover:text-[#171512]"
                      >
                        {copied ? t({ zh: "已复制 ✓", en: "Copied ✓" }) : t({ zh: "复制", en: "Copy" })}
                      </button>
                    )}
                  </dd>
                </div>
              );
            })}
          </dl>
          <div className="print-hide mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13.5px] text-[#756a5b]">
            {socialContacts.map((c) => (
              <a
                key={c.href}
                href={c.href}
                target="_blank"
                rel="noreferrer"
                className="link-draw inline-flex items-center gap-1 hover:text-[#171512]"
              >
                <span>{lang === "zh" ? c.label : (c.labelEn ?? c.label)}</span>
                <span aria-hidden className="text-[11px] text-[#b86d24]">
                  ↗
                </span>
              </a>
            ))}
          </div>
        </Section>

        <Section
          title={t({ zh: "实习经历", en: "Experience" })}
          count={t({ zh: "悬停预览 · 点击展开", en: "Hover to preview · click to read" })}
          desktopOnlyCount
        >
          <ul className="space-y-1">
            {experience.map((e) => (
              <EntryRow key={e.slug} entry={e} onEnter={handleEnter} onLeave={() => setHovered(null)} />
            ))}
          </ul>
        </Section>

        <Section title={t({ zh: "教育经历", en: "Education" })}>
          <ul className="space-y-6">
            {education.map((e) => (
              <li key={e.title.en} className="grid grid-cols-[1fr_auto] items-baseline gap-x-4 gap-y-1">
                <span className="text-[18px] font-medium text-[#171512] sm:text-[19px]">{t(e.title)}</span>
                <span className="font-mono-ui text-[12.5px] text-[#7c7264]">{t(e.time)}</span>
                <span className="col-span-2 text-[14.5px] text-[#4c453c] sm:text-[15px]">{t(e.role)}</span>
                <span className="col-span-2 text-[14px] leading-relaxed text-[#72685b]">{t(e.sub)}</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section
          title={t({ zh: "自己做的东西", en: "Things I built" })}
          count={t({ zh: `${projects.length} 个项目`, en: `${projects.length} projects` })}
        >
          <ul className="space-y-1.5">
            {projects.map((p) => (
              <EntryRow key={p.slug} entry={p} onEnter={handleEnter} onLeave={() => setHovered(null)} />
            ))}
          </ul>
        </Section>

        <Section title={t({ zh: "技能", en: "Skills" })}>
          <ul className="space-y-2.5 text-[15px] leading-relaxed text-[#3c362e]">
            {skills.map((s) => {
              const [head, rest] = splitSkill(t(s));
              return (
                <li key={s.en} className="flex items-baseline gap-3">
                  <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#c98a42]" />
                  <span>
                    <strong className="font-medium text-[#171512]">{head}</strong>
                    {rest && (
                      <>
                        <span className="text-[#998c7a]">{t({ zh: "：", en: ": " })}</span>
                        <span className="text-[#4a4238]">{rest}</span>
                      </>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        </Section>

        <footer className="print-hide mt-20 flex flex-wrap items-center justify-between gap-4 border-t border-[#ebe3d5] pt-8 text-[14px] text-[#6d6355]">
          <Link href="/" className="link-draw hover:text-[#171512]">
            {t({ zh: "← 回到摊子", en: "← Back to the stall" })}
          </Link>
          {showStory && (
            <Link href="/story" className="link-draw text-[#a8621d] hover:text-[#7e4610]">
              {t({ zh: "读一读我的故事 →", en: "Read my story →" })}
            </Link>
          )}
        </footer>
      </motion.main>

      <AnimatePresence>
        {hovered && <PreviewCard ref={card} key={hovered.slug} entry={hovered} x={x} y={y} />}
      </AnimatePresence>
    </div>
  );
}
