"use client";

import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import Link from "next/link";
import { chapters, type Chapter, type Line } from "@/content/chapters";
import { LangToggle, useLang, usePageTitle } from "@/lib/lang";
import { SoundToggle } from "@/lib/audio";

type Item = Line & { chapter: Chapter; chapterIndex: number; first: boolean };

const items: Item[] = chapters.flatMap((chapter, chapterIndex) =>
  chapter.lines.map((line, i) => ({ ...line, chapter, chapterIndex, first: i === 0 })),
);

const namedChapters = chapters.filter((c) => c.label);

function StoryLine({
  item,
  index,
  onActive,
}: {
  item: Item;
  index: number;
  onActive: (i: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { lang } = useLang();
  const inView = useInView(ref, { amount: 0.55 });
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });

  const opacity = useTransform(scrollYProgress, [0.24, 0.42, 0.58, 0.76], [0, 1, 1, 0]);
  const y = useTransform(scrollYProgress, [0.24, 0.5, 0.76], [28, 0, -28]);
  const blur = useTransform(scrollYProgress, [0.62, 0.78], ["blur(0px)", "blur(6px)"]);

  useEffect(() => {
    if (inView) onActive(index);
  }, [inView, index, onActive]);

  const isEnd = item.chapter.id === "end";
  const isFirst = index === 0;
  const showChapterTitle = item.first && Boolean(item.chapter.label);

  return (
    <div
      id={item.first ? `chapter-${item.chapter.id}` : undefined}
      ref={ref}
      className="relative flex h-[100svh] items-center"
    >
      <div className="mx-auto w-full max-w-5xl px-6 md:px-14 lg:pr-28">
        <motion.div style={reduce ? undefined : { opacity, y, filter: blur }}>
          {showChapterTitle && (
            <p className="mb-4 flex items-baseline gap-2.5 text-xs tracking-[0.18em] text-[#d9a35b]/85">
              <span className="font-mono-ui text-[11px] opacity-75">
                {String(item.chapterIndex + 1).padStart(2, "0")}
              </span>
              <span className="font-serif-zh text-[13px] tracking-[0.12em]">
                {lang === "zh" ? item.chapter.label : item.chapter.labelEn}
              </span>
              <span className="text-[11px] uppercase tracking-[0.2em] text-[#9b9387]/75">
                {lang === "zh" ? item.chapter.labelEn : item.chapter.label}
              </span>
            </p>
          )}
          <p
            lang={lang === "zh" ? "zh-CN" : "en"}
            className={
              "font-serif-zh text-balance text-[clamp(25px,4.1vw,52px)] leading-[1.45] text-[#f4efe6] " +
              (lang === "zh" ? "tracking-[0.015em] " : "tracking-[-0.015em] ") +
              (isEnd ? "mx-auto max-w-[16em] text-center" : "max-w-[18.5em]")
            }
          >
            {lang === "zh" ? item.zh : item.en}
          </p>
          {/* Without motion, the cinema subtitle bar is hidden, so show the companion language inline. */}
          {reduce && (
            <p className="mt-4 max-w-[38em] text-[15px] leading-relaxed text-[#a8a196]">
              {lang === "zh" ? item.en : item.zh}
            </p>
          )}
        </motion.div>
      </div>

      {isFirst && !reduce && (
        <motion.div
          style={{ opacity }}
          className="pointer-events-none absolute bottom-[14vh] left-0 right-0 flex justify-center sm:bottom-[16vh]"
        >
          <span className="flex flex-col items-center gap-1.5 text-[11px] tracking-[0.22em] text-[#a8a093]">
            {lang === "zh" ? "向下滚动" : "SCROLL DOWN"}
            <motion.span
              animate={{ y: [0, 5, 0] }}
              transition={{ duration: 1.9, repeat: Infinity, ease: "easeInOut" }}
              aria-hidden
              className="text-sm text-[#d9a35b]"
            >
              ↓
            </motion.span>
          </span>
        </motion.div>
      )}
    </div>
  );
}

export default function Story() {
  const [active, setActive] = useState(0);
  const [inStory, setInStory] = useState(true);
  const storyRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { lang, t } = useLang();
  const current = items[active];

  usePageTitle({ zh: "我的故事 · 王愉超", en: "My story · Wang Yuchao" });

  const { scrollYProgress } = useScroll({
    target: storyRef,
    offset: ["start start", "end end"],
  });

  // Hide the cinema letterbox bars once the story scrolls into Works.
  useEffect(() => {
    const el = storyRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInStory(e.isIntersecting), {
      rootMargin: "-55% 0px 0px 0px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  function jumpTo(id: string) {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
  }

  const showBars = inStory && !reduce;

  return (
    <>
      <section aria-label={t({ zh: "关于我", en: "About me" })} ref={storyRef} className="relative isolate">
        {/* Chapter background colour transition (isolated above root html background) */}
        <motion.div
          aria-hidden
          className="fixed inset-0 -z-20"
          initial={{ backgroundColor: current.chapter.bg }}
          animate={{ backgroundColor: current.chapter.bg }}
          transition={{ duration: 1.2, ease: "easeInOut" }}
        />
        {/* Subtle chapter-tinted atmospheric radial glow */}
        <motion.div
          aria-hidden
          className="pointer-events-none fixed inset-0 -z-10"
          initial={{
            background: `radial-gradient(ellipse 68% 58% at 50% 48%, ${current.chapter.glow}, transparent 74%)`,
          }}
          animate={{
            background: `radial-gradient(ellipse 68% 58% at 50% 48%, ${current.chapter.glow}, transparent 74%)`,
          }}
          transition={{ duration: 1.2, ease: "easeInOut" }}
        />
        <div aria-hidden className="grain pointer-events-none fixed inset-0 -z-10" />

        {items.map((item, i) => (
          <StoryLine key={i} item={item} index={i} onActive={setActive} />
        ))}
      </section>

      {/* Fixed UI bars sit outside the isolated story section so they stay cleanly above Works too. */}
      {(reduce || !inStory) && (
        <header className="fixed left-0 right-0 top-0 z-40 border-b border-white/10 bg-[#0c0c0d]/[0.88] backdrop-blur-md">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-3.5 sm:px-6 md:px-12">
            <Link href="/" className="link-draw text-[13.5px] text-[#f2ede4]">
              {t({ zh: "← 回到摊子", en: "← Back to the stall" })}
            </Link>
            <div className="flex items-center gap-4">
              <Link href="/resume" className="link-draw text-[13.5px] text-[#cfc8bc] hover:text-[#f2ede4]">
                {t({ zh: "简历", en: "Resume" })}
              </Link>
              {!reduce && (
                <button
                  type="button"
                  onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                  className="link-draw hidden text-[13px] text-[#a8a093] hover:text-[#f2ede4] sm:inline-block"
                >
                  {t({ zh: "回到开头 ↑", en: "Top ↑" })}
                </button>
              )}
              <LangToggle variant="dark" />
            </div>
          </div>
        </header>
      )}

      {/* Cinema letterbox top & bottom bars during the story */}
      <AnimatePresence initial={false}>
        {showBars && (
          <>
            <motion.header
              key="top"
              initial={{ y: "-100%" }}
              animate={{ y: 0 }}
              exit={{ y: "-100%" }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="fixed left-0 right-0 top-0 z-40 flex h-[min(9.5vh,76px)] items-center justify-between bg-[#080809]/95 px-5 backdrop-blur-sm sm:px-6 md:px-12"
            >
              <Link href="/" className="link-draw font-serif-zh text-[13.5px] tracking-[0.06em] text-[#f2ede4] sm:text-sm">
                {t({ zh: "← 回到摊子", en: "← Back to the stall" })}
              </Link>

              <div className="flex items-center gap-3 sm:gap-5">
                <AnimatePresence mode="wait">
                  {current.chapter.label && (
                    <motion.span
                      key={current.chapter.id}
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -5 }}
                      transition={{ duration: 0.35 }}
                      className="flex items-baseline gap-2 text-sm"
                    >
                      <span className="font-serif-zh text-[13.5px] text-[#e0aa60] sm:text-sm">
                        {lang === "zh" ? current.chapter.label : current.chapter.labelEn}
                      </span>
                      <span className="hidden text-[11px] uppercase tracking-[0.18em] text-[#8a847a] sm:inline">
                        {lang === "zh" ? current.chapter.labelEn : current.chapter.label}
                      </span>
                    </motion.span>
                  )}
                </AnimatePresence>

                <button
                  type="button"
                  onClick={() => jumpTo("works")}
                  className="link-draw hidden text-xs text-[#9b9387] hover:text-[#f2ede4] md:inline-block"
                >
                  {t({ zh: "跳到作品 ↓", en: "Works ↓" })}
                </button>

                <SoundToggle variant="dark" />
                <LangToggle variant="dark" />
              </div>

              {/* Thin warm-amber reading progress hairline along bottom edge of top bar */}
              <motion.div
                aria-hidden
                style={{ scaleX: scrollYProgress }}
                className="absolute bottom-0 left-0 right-0 h-[1.5px] origin-left bg-gradient-to-r from-[#b57a34] via-[#e6b36c] to-[#f2d099]"
              />
            </motion.header>

            <motion.div
              key="bottom"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="fixed bottom-0 left-0 right-0 z-40 flex h-[min(10.5vh,84px)] items-center justify-center bg-[#080809]/95 px-5 backdrop-blur-sm sm:px-6 md:px-12"
            >
              <AnimatePresence mode="wait">
                <motion.p
                  key={active}
                  lang={lang === "zh" ? "en" : "zh-CN"}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.3 }}
                  className="max-w-3xl text-center text-[13.5px] leading-snug text-[#cfc8bc] sm:text-[15px] md:text-[16px]"
                >
                  {lang === "zh" ? current.en : current.zh}
                </motion.p>
              </AnimatePresence>
              <span
                aria-hidden
                className="font-mono-ui pointer-events-none absolute right-6 hidden text-[11px] text-[#7a7368] md:block lg:right-12"
              >
                {String(active + 1).padStart(2, "0")} / {items.length}
              </span>
            </motion.div>

            {/* Discreet desktop right-edge chapter jump rail */}
            <motion.nav
              key="rail"
              aria-label={t({ zh: "章节导航", en: "Chapters" })}
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 12 }}
              transition={{ duration: 0.45 }}
              className="fixed right-6 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-end gap-3 lg:flex"
            >
              {namedChapters.map((c) => {
                const isCurrent = current.chapter.id === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => jumpTo(`chapter-${c.id}`)}
                    aria-current={isCurrent ? "step" : undefined}
                    className="group flex items-center gap-2.5 py-0.5 text-right"
                  >
                    <span
                      className={
                        "text-[11.5px] transition-all duration-200 " +
                        (isCurrent
                          ? "text-[#e5b168] opacity-100"
                          : "text-[#9c9487] opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100")
                      }
                    >
                      {lang === "zh" ? c.label : c.labelEn}
                    </span>
                    <span
                      className={
                        "block rounded-full transition-all duration-250 " +
                        (isCurrent
                          ? "h-2 w-5 bg-[#e5b168]"
                          : "h-1.5 w-1.5 bg-white/25 group-hover:bg-white/60")
                      }
                    />
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => jumpTo("works")}
                className="group mt-1 flex items-center gap-2.5 py-0.5 text-right"
              >
                <span className="text-[11.5px] text-[#9c9487] opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
                  {t({ zh: "作品", en: "Works" })}
                </span>
                <span className="block h-1.5 w-1.5 rounded-full border border-[#e5b168]/60 transition-colors group-hover:bg-[#e5b168]" />
              </button>
            </motion.nav>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
