"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import ReadingShell from "@/components/ReadingShell";
import { socialLinks } from "@/content/contact";
import { education, experience, info, projects, skills, type Entry } from "@/content/resume";
import { assetPath } from "@/lib/asset";
import { useAudio } from "@/lib/audio";
import { copyText } from "@/lib/clipboard";
import { useLang, usePageTitle } from "@/lib/lang";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-10 border-t border-[#e4d8c4] pt-7 sm:mt-12 sm:pt-8">
      <h2 className="font-serif-zh text-[20px] font-semibold tracking-[0.01em] text-[#1c1814] sm:text-[22px]">
        {title}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function EntryRow({ entry }: { entry: Entry }) {
  const { t } = useLang();
  return (
    <li>
      <Link
        href={`/p/${entry.slug}`}
        className="group -mx-3 block rounded-xl px-3 py-3.5 transition-colors duration-150 hover:bg-[#f3ecde]/75 sm:-mx-4 sm:px-4"
      >
        <div className="flex items-baseline justify-between gap-4">
          <span className="font-serif-zh text-[18px] font-semibold tracking-[-0.01em] text-[#1c1814] sm:text-[19px]">
            {entry.title}
            <span className="ml-2 inline-flex items-baseline gap-0.5 whitespace-nowrap font-sans text-[12px] font-normal tracking-normal text-[#c13b2a]/70 transition-colors duration-150 group-hover:text-[#c13b2a]">
              {t({ zh: "查看详情", en: "Details" })}
              <span
                aria-hidden
                className="inline-block transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              >
                ↗
              </span>
            </span>
          </span>
          <span className="font-mono-ui shrink-0 text-[12px] text-[#7c7061]">{t(entry.time)}</span>
        </div>
        <p className="mt-0.5 text-[14px] text-[#665b4e]">{t(entry.role)}</p>
        <p className="mt-1.5 text-[14.5px] leading-[1.7] text-[#443c33]">{t(entry.preview)}</p>
      </Link>
    </li>
  );
}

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
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<number | null>(null);

  usePageTitle({ zh: "简历 · 王愉超", en: "Resume · Wang Yuchao" });

  useEffect(
    () => () => {
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    },
    [],
  );

  function copyEmail(email: string) {
    void copyText(email).then((ok) => {
      if (!ok) return;
      playStampThud();
      setCopied(true);
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <ReadingShell
      nav={
        <nav
          aria-label={t({ zh: "页面导航", en: "Breadcrumb" })}
          className="flex items-center gap-2 text-[13.5px] text-[#5e5548]"
        >
          <Link href="/" className="link-draw hover:text-[#1c1814]">
            {t({ zh: "← 回到摊子", en: "← Stall" })}
          </Link>
          <span aria-hidden className="text-[#c5baa8]">/</span>
          <Link href="/story" className="link-draw hover:text-[#1c1814]">
            {t({ zh: "我的故事", en: "My story" })}
          </Link>
        </nav>
      }
      actions={
        <button
          type="button"
          onClick={() => window.print()}
          className="link-draw hidden text-[13.5px] text-[#5e5548] hover:text-[#1c1814] sm:inline-block"
        >
          {t({ zh: "打印", en: "Print" })}
        </button>
      }
    >
      <main className="mx-auto max-w-[700px] px-5 pb-24 pt-10 motion-safe:animate-[entry-appear_400ms_cubic-bezier(0.22,1,0.36,1)] sm:px-6 md:pt-14">
        <div className="flex items-center gap-3.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={assetPath("/images/logo.png")}
            alt=""
            width={44}
            height={44}
            className="h-11 w-11 shrink-0 object-contain"
          />
          <h1
            className={
              "font-serif-zh text-[32px] font-semibold leading-tight text-[#1c1814] sm:text-[36px] " +
              (lang === "zh" ? "tracking-[0.04em]" : "tracking-[-0.02em]")
            }
          >
            {t({ zh: "王愉超", en: "Wang Yuchao" })}
          </h1>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={assetPath("/images/portrait.webp")}
            alt=""
            width={100}
            height={100}
            className="ml-auto size-16 shrink-0 rounded-xl sm:size-[100px]"
          />
        </div>

        <dl className="mt-6 grid grid-cols-1 gap-x-10 gap-y-2 border-t border-[#e4d8c4] pt-5 text-[14.5px] sm:grid-cols-2">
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
                <dd className="text-[#1c1814]">
                  {isEmail ? (
                    <button
                      type="button"
                      onClick={() => copyEmail(val)}
                      aria-label={t({ zh: `点击复制邮箱 ${val}`, en: `Click to copy email ${val}` })}
                      className="group inline-flex flex-wrap items-center gap-2 text-left"
                    >
                      <span className="link-draw font-mono-ui text-[13.5px] text-[#1c1814]">{val}</span>
                      <span className="print-hide rounded-md border border-[#dfd2bc] bg-[#f5eee0] px-2 py-0.5 text-[12px] font-medium text-[#6f4b21] transition-colors group-hover:border-[#c13b2a]/50 group-hover:text-[#c13b2a]">
                        {copied ? t({ zh: "已复制 ✓", en: "Copied ✓" }) : t({ zh: "复制", en: "Copy" })}
                      </span>
                    </button>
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

        <div className="print-hide mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[13.5px] text-[#6d6254]">
          {socialLinks.map((c) => (
            <a
              key={c.href}
              href={c.href}
              target="_blank"
              rel="noreferrer"
              className="link-draw inline-flex items-center gap-0.5 hover:text-[#1c1814]"
            >
              <span>{t(c.label)}</span>
              <span aria-hidden className="text-[12px] text-[#c13b2a]">↗</span>
            </a>
          ))}
        </div>

        <Section title={t({ zh: "实习经历", en: "Experience" })}>
          <ul className="divide-y divide-[#ece2d0]">
            {experience.map((e) => (
              <EntryRow key={e.slug} entry={e} />
            ))}
          </ul>
        </Section>

        <Section title={t({ zh: "教育经历", en: "Education" })}>
          <ul className="space-y-5">
            {education.map((e) => (
              <li key={e.title.en} className="grid grid-cols-[1fr_auto] items-baseline gap-x-4 gap-y-1">
                <span className="font-serif-zh text-[18px] font-semibold text-[#1c1814] sm:text-[19px]">
                  {t(e.title)}
                </span>
                <span className="font-mono-ui text-[12px] text-[#7c7061]">{t(e.time)}</span>
                <span className="col-span-2 text-[14.5px] text-[#4c453c]">{t(e.role)}</span>
                <span className="col-span-2 text-[14px] leading-relaxed text-[#72685b]">{t(e.sub)}</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section title={t({ zh: "自己做的东西", en: "Things I built" })}>
          <ul className="divide-y divide-[#ece2d0]">
            {projects.map((p) => (
              <EntryRow key={p.slug} entry={p} />
            ))}
          </ul>
        </Section>

        <Section title={t({ zh: "技能", en: "Skills" })}>
          <ul className="space-y-2 text-[14.5px] leading-relaxed text-[#443c33]">
            {skills.map((s) => {
              const [head, rest] = splitSkill(t(s));
              return (
                <li key={s.en}>
                  <strong className="font-medium text-[#1c1814]">{head}</strong>
                  {rest && (
                    <>
                      <span className="text-[#857765]">{t({ zh: "：", en: ": " })}</span>
                      <span>{rest}</span>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        </Section>
      </main>
    </ReadingShell>
  );
}
