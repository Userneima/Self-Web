"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion, useMotionValue, useSpring, type MotionValue } from "framer-motion";
import { education, experience, info, projects, skills, type Entry } from "@/content/resume";

// Layout follows lawted.tech/resume: centred serif name, serif section titles,
// title + role on the left, dates on the right. Hovering an entry that has a
// detail page shows a preview card next to the cursor; clicking opens it.

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-16">
      <h2 className="font-serif-zh text-[26px] text-[#111]">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function EntryRow({
  entry,
  onHover,
}: {
  entry: Entry;
  onHover: (e: Entry | null) => void;
}) {
  return (
    <li>
      <Link
        href={`/p/${entry.slug}`}
        onMouseEnter={() => onHover(entry)}
        onMouseLeave={() => onHover(null)}
        onFocus={() => onHover(entry)}
        onBlur={() => onHover(null)}
        className="group -mx-4 grid grid-cols-[1fr_auto] gap-x-6 rounded-lg px-4 py-3 transition-colors hover:bg-[#f4efe6] focus-visible:bg-[#f4efe6]"
      >
        <span className="text-[19px] text-[#111]">
          {entry.title}
          <span
            aria-hidden
            className="ml-2 inline-block translate-x-[-4px] text-[#c0782e] opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100"
          >
            →
          </span>
        </span>
        <span className="pt-1 text-sm text-[#777]">{entry.time}</span>
        <span className="col-span-2 mt-0.5 text-[15px] text-[#666]">{entry.role}</span>
        {/* Touch screens have no hover, so the preview text sits inline there. */}
        <span className="col-span-2 mt-1 text-sm leading-relaxed text-[#888] [@media(hover:hover)]:hidden">
          {entry.preview}
        </span>
      </Link>
    </li>
  );
}

function PreviewCard({ entry, x, y }: { entry: Entry; x: MotionValue<number>; y: MotionValue<number> }) {
  return (
    <motion.div
      style={{ left: x, top: y }}
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.18 }}
      className="pointer-events-none fixed z-50 hidden w-[300px] rounded-xl border border-[#e8e1d4] bg-white p-5 shadow-[0_18px_40px_-12px_rgba(60,40,10,0.25)] [@media(hover:hover)]:block"
    >
      <p className="font-serif-zh text-lg text-[#111]">{entry.title}</p>
      <p className="mt-2 text-sm leading-relaxed text-[#555]">{entry.preview}</p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {entry.tags.map((t) => (
          <span key={t} className="rounded-full bg-[#f4efe6] px-2.5 py-0.5 text-xs text-[#8a5a22]">
            {t}
          </span>
        ))}
      </div>
      <p className="mt-4 text-xs text-[#c0782e]">点一下看详细 →</p>
    </motion.div>
  );
}

export default function Resume() {
  const [hovered, setHovered] = useState<Entry | null>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const x = useSpring(mx, { stiffness: 500, damping: 40 });
  const y = useSpring(my, { stiffness: 500, damping: 40 });

  function onMove(e: React.MouseEvent) {
    // Keep the card inside the window.
    const w = 300;
    const nx = e.clientX + 24 + w > window.innerWidth ? e.clientX - w - 24 : e.clientX + 24;
    const ny = Math.min(e.clientY + 16, window.innerHeight - 220);
    mx.set(nx);
    my.set(ny);
  }

  return (
    <div className="min-h-screen bg-[#fdfcf9] text-[#111]" onMouseMove={onMove}>
      <header className="flex items-center justify-between px-6 py-5 md:px-10">
        <Link href="/" className="link-draw text-sm text-[#666] hover:text-[#111]">
          ← 回到摊子
        </Link>
        <Link href="/story" className="link-draw text-sm text-[#666] hover:text-[#111]">
          我的故事
        </Link>
      </header>

      <main className="mx-auto max-w-[724px] px-6 pb-28 pt-6 md:pt-10">
        <h1 className="text-center font-serif-zh text-[38px] tracking-[0.08em]">王愉超</h1>
        <p className="mt-2 text-center text-sm text-[#888]">也可以叫我章鱼烧</p>

        <Section title="个人信息">
          <dl className="grid gap-x-10 gap-y-2 text-[15px] sm:grid-cols-2">
            {info.map((i) => (
              <div key={i.label} className="flex gap-1.5">
                <dt className="text-[#555]">{i.label}：</dt>
                <dd>
                  {i.href ? (
                    <a href={i.href} className="link-draw">
                      {i.value}
                    </a>
                  ) : (
                    i.value
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section title="实习经历">
          <ul>
            {experience.map((e) => (
              <EntryRow key={e.slug} entry={e} onHover={setHovered} />
            ))}
          </ul>
        </Section>

        <Section title="教育经历">
          <ul className="space-y-5">
            {education.map((e) => (
              <li key={e.title} className="grid grid-cols-[1fr_auto] gap-x-6">
                <span className="text-[19px]">{e.title}</span>
                <span className="pt-1 text-sm text-[#777]">{e.time}</span>
                <span className="col-span-2 mt-0.5 text-[15px] text-[#666]">{e.role}</span>
                <span className="col-span-2 text-[15px] text-[#666]">{e.sub}</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="自己做的东西">
          <ul>
            {projects.map((p) => (
              <EntryRow key={p.slug} entry={p} onHover={setHovered} />
            ))}
          </ul>
        </Section>

        <Section title="技能">
          <ul className="space-y-2 text-[15px] text-[#444]">
            {skills.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </Section>
      </main>

      <AnimatePresence>{hovered && <PreviewCard key={hovered.slug} entry={hovered} x={x} y={y} />}</AnimatePresence>
    </div>
  );
}
