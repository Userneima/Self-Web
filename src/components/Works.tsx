"use client";

import Link from "next/link";
import { contacts, works } from "@/content/story";
import { copyText } from "@/lib/clipboard";
import { useLang } from "@/lib/lang";
import { useState } from "react";

export default function Works() {
  const { lang, t } = useLang();
  const [copiedEmail, setCopiedEmail] = useState(false);
  const zh = lang === "zh";

  async function handleCopyEmail(email: string) {
    if (await copyText(email)) {
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 1800);
    }
  }

  return (
    <>
      <section
        id="works"
        aria-labelledby="works-title"
        className="relative border-t border-white/[0.06] bg-[#0c0c0d] py-24 md:py-32"
      >
        <div className="mx-auto max-w-5xl px-6 md:px-12">
          <div className="mb-12 flex flex-wrap items-center gap-6 text-[13.5px]">
            <Link href="/" className="link-draw text-[#e0aa60] hover:text-[#f8cf8e]">
              {t({ zh: "← 回到摊子", en: "← Back to the stall" })}
            </Link>
            <Link href="/resume" className="link-draw text-[#cfc8bc] hover:text-[#f2ede4]">
              {t({ zh: "查看简历", en: "View resume" })}
            </Link>
          </div>

          <h2
            id="works-title"
            className="font-serif-zh text-[28px] font-medium text-[#f4efe6] sm:text-3xl md:text-4xl"
          >
            {t({ zh: "我自己做、自己在用的东西", en: "Things I built and still use" })}
          </h2>

          <ul className="mt-12 divide-y divide-white/[0.08] border-y border-white/[0.08]">
            {works.map((w) => (
              <li
                key={w.name}
                className="group grid gap-4 py-7 transition-colors md:grid-cols-[210px_1fr_auto] md:items-baseline md:gap-8"
              >
                <h3 className="font-serif-zh text-[21px] font-medium text-[#f4efe6]">
                  <Link href={`/p/${w.slug}`} className="link-draw transition-colors hover:text-[#f2c47d]">
                    {w.name}
                  </Link>
                </h3>
                <p className="text-[15px] leading-[1.75] text-[#cfc7ba]">{zh ? w.zh : w.en}</p>
                <div className="flex flex-wrap items-center gap-5 text-[13.5px]">
                  <Link href={`/p/${w.slug}`} className="link-draw text-[#e0aa60] hover:text-[#ffe0ad]">
                    {t({ zh: "查看详情 →", en: "Details →" })}
                  </Link>
                  {w.links.map((l) => (
                    <a
                      key={l.href}
                      href={l.href}
                      target="_blank"
                      rel="noreferrer"
                      className="link-draw text-[#b9b0a3] hover:text-[#f2ede4]"
                    >
                      {zh ? l.label : (l.labelEn ?? l.label)} ↗
                    </a>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <footer className="border-t border-white/[0.05] bg-[#0c0c0d] pb-20 pt-12">
        <div className="mx-auto flex max-w-5xl flex-col gap-6 px-6 md:flex-row md:items-center md:justify-between md:px-12">
          <p className="font-serif-zh text-lg text-[#f4efe6]">
            {t({ zh: "想聊聊的话，可以在这些地方找到我。", en: "Want to talk? You can find me here." })}
          </p>
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {contacts.map((c) => {
              const isEmail = c.href.startsWith("mailto:");
              return (
                <li key={c.href}>
                  {isEmail ? (
                    <button
                      type="button"
                      onClick={() => void handleCopyEmail(c.href.replace(/^mailto:/, ""))}
                      className="link-draw inline-flex items-center gap-1 py-2 text-[14px] text-[#cfc8bc] hover:text-[#fff6e8]"
                    >
                      <span>
                        {copiedEmail
                          ? t({ zh: "已复制邮箱 ✓", en: "Email copied ✓" })
                          : zh
                            ? c.label
                            : (c.labelEn ?? c.label)}
                      </span>
                    </button>
                  ) : (
                    <a
                      href={c.href}
                      target="_blank"
                      rel="noreferrer"
                      className="link-draw inline-flex items-center gap-1 py-2 text-[14px] text-[#cfc8bc] hover:text-[#fff6e8]"
                    >
                      <span>{zh ? c.label : (c.labelEn ?? c.label)}</span>
                      <span aria-hidden className="text-[11px] text-[#d9a35b]">
                        ↗
                      </span>
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </footer>
    </>
  );
}
