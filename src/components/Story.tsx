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
import { chapters, type Chapter, type Line } from "@/content/story";
import { LangToggle, useLang } from "@/lib/lang";

type Item = Line & { chapter: Chapter; first: boolean };

const items: Item[] = chapters.flatMap((chapter) =>
  chapter.lines.map((line, i) => ({ ...line, chapter, first: i === 0 })),
);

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
  const inView = useInView(ref, { amount: 0.6 });
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  // Fade in as the line reaches the middle of the screen, hold, fade out as it leaves.
  const opacity = useTransform(scrollYProgress, [0.28, 0.45, 0.55, 0.72], [0, 1, 1, 0]);
  const y = useTransform(scrollYProgress, [0.28, 0.5, 0.72], [36, 0, -36]);
  const blur = useTransform(scrollYProgress, [0.6, 0.75], ["blur(0px)", "blur(8px)"]);

  useEffect(() => {
    if (inView) onActive(index);
  }, [inView, index, onActive]);

  const isEnd = item.chapter.id === "end";
  const isFirst = index === 0;

  return (
    <div ref={ref} className="relative flex h-[100svh] items-center">
      <div className="mx-auto w-full max-w-5xl px-6 md:px-12">
        <motion.p
          lang={lang === "zh" ? "zh-CN" : "en"}
          style={reduce ? undefined : { opacity, y, filter: blur }}
          className={
            "font-serif-zh text-balance text-[clamp(26px,4vw,52px)] leading-[1.45] tracking-[0.01em] text-[#f2ede4] " +
            (isEnd ? "mx-auto max-w-[16em] text-center" : "max-w-[18em]")
          }
        >
          {lang === "zh" ? item.zh : item.en}
        </motion.p>
        {/* Without motion, the subtitle bar is hidden, so show the other language inline. */}
        {reduce && <p className="mt-4 max-w-[36em] text-base text-[#a8a196]">{lang === "zh" ? item.en : item.zh}</p>}
      </div>
      {isFirst && !reduce && (
        <motion.div
          style={{ opacity }}
          className="pointer-events-none absolute bottom-[18vh] left-0 right-0 flex justify-center"
        >
          <span className="flex flex-col items-center gap-2 text-xs tracking-[0.2em] text-[#a8a196]">
            {lang === "zh" ? "向下滚动" : "Scroll down"}
            <motion.span
              animate={{ y: [0, 6, 0] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
              aria-hidden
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
  const { lang } = useLang();
  const current = items[active];

  // Hide the film bars once the story has scrolled away.
  useEffect(() => {
    const el = storyRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInStory(e.isIntersecting), {
      rootMargin: "-60% 0px 0px 0px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const showBars = inStory && !reduce;

  return (
    <section aria-label="关于我" ref={storyRef} className="relative">
      {/* Background colour follows the chapter on screen. */}
      <motion.div
        aria-hidden
        className="fixed inset-0 -z-10"
        animate={{ backgroundColor: current.chapter.bg }}
        transition={{ duration: 1.2, ease: "easeInOut" }}
      />
      <div aria-hidden className="grain pointer-events-none fixed inset-0 -z-10" />

      {reduce && (
        <div className="sticky top-0 z-40 flex items-center justify-between bg-black/85 px-6 py-4">
          <Link href="/" className="link-draw text-sm text-[#f2ede4]">
            {lang === "zh" ? "← 回到摊子" : "← Back to the stall"}
          </Link>
          <LangToggle className="border-white/15 text-[#cfc8bc]" />
        </div>
      )}
      <AnimatePresence>
        {showBars && (
          <>
            <motion.header
              key="top"
              initial={{ y: "-100%" }}
              animate={{ y: 0 }}
              exit={{ y: "-100%" }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="fixed left-0 right-0 top-0 z-40 flex h-[min(11vh,88px)] items-center justify-between bg-black px-6 md:px-12"
            >
              <Link href="/" className="link-draw font-serif-zh text-sm tracking-[0.1em] text-[#f2ede4]">
                {lang === "zh" ? "← 回到摊子" : "← Back to the stall"}
              </Link>
              <div className="flex items-center gap-4">
              <AnimatePresence mode="wait">
                {current.chapter.label && (
                  <motion.span
                    key={current.chapter.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.4 }}
                    className="flex items-baseline gap-3 text-sm"
                  >
                    <span className="font-serif-zh text-[#d9a35b]">{current.chapter.label}</span>
                    <span className="text-xs uppercase tracking-[0.2em] text-[#8a847a]">
                      {current.chapter.labelEn}
                    </span>
                  </motion.span>
                )}
              </AnimatePresence>
              <LangToggle className="border-white/15 text-[#cfc8bc] hover:border-white/40" />
              </div>
            </motion.header>
            <motion.div
              key="bottom"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="fixed bottom-0 left-0 right-0 z-40 flex h-[min(11vh,88px)] items-center justify-center bg-black px-6"
            >
              <AnimatePresence mode="wait">
                <motion.p
                  key={active}
                  lang={lang === "zh" ? "en" : "zh-CN"}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.35 }}
                  className="max-w-3xl text-center text-[15px] leading-snug text-[#cfc8bc] md:text-base"
                >
                  {lang === "zh" ? current.en : current.zh}
                </motion.p>
              </AnimatePresence>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {items.map((item, i) => (
        <StoryLine key={i} item={item} index={i} onActive={setActive} />
      ))}
    </section>
  );
}
