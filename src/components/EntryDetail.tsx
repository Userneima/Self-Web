"use client";

import Link from "next/link";
import { allEntries } from "@/content/resume";
import { LangToggle, useLang } from "@/lib/lang";

export default function EntryDetail({ slug }: { slug: string }) {
  const { t } = useLang();
  const entry = allEntries.find((e) => e.slug === slug)!;

  return (
    <div className="min-h-screen bg-[#fdfcf9] text-[#111]">
      <header className="flex items-center justify-between px-6 py-5 md:px-10">
        <Link href="/resume" className="link-draw text-sm text-[#666] hover:text-[#111]">
          {t({ zh: "← 回到简历", en: "← Back to resume" })}
        </Link>
        <LangToggle className="border-[#ddd5c6] text-[#666] hover:border-[#999]" />
      </header>
      <main className="mx-auto max-w-[680px] px-6 pb-28 pt-6 md:pt-10">
        <p className="text-sm text-[#888]">
          {t(entry.role)} · {t(entry.time)}
        </p>
        <h1 className="mt-2 font-serif-zh text-[38px] leading-tight">{entry.title}</h1>
        <p className="mt-5 text-[17px] leading-relaxed text-[#444]">{t(entry.preview)}</p>
        <div className="mt-5 flex flex-wrap gap-1.5">
          {entry.tags.map((tag) => (
            <span key={tag} className="rounded-full bg-[#f4efe6] px-2.5 py-0.5 text-xs text-[#8a5a22]">
              {tag}
            </span>
          ))}
        </div>
        {entry.links.length > 0 && (
          <div className="mt-6 flex gap-6">
            {entry.links.map((l) => (
              <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className="link-draw text-[15px] text-[#c0782e]">
                {t(l.label)} ↗
              </a>
            ))}
          </div>
        )}
        {entry.image && (
          <figure className="mt-10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={entry.image.src}
              alt={t(entry.image.caption)}
              className="w-full rounded-lg border border-[#eee6d8] shadow-[0_18px_40px_-20px_rgba(60,40,10,0.3)]"
            />
            <figcaption className="mt-3 text-center text-sm text-[#888]">{t(entry.image.caption)}</figcaption>
          </figure>
        )}
        {entry.detail.map((d) => (
          <section key={d.heading.en} className="mt-14">
            <h2 className="font-serif-zh text-[24px]">{t(d.heading)}</h2>
            {d.body.map((p, i) => (
              <p key={i} className="mt-4 text-[16px] leading-[1.85] text-[#333]">
                {t(p)}
              </p>
            ))}
          </section>
        ))}
      </main>
    </div>
  );
}
