"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { GuestDialog } from "./GuestCord";
import ContactCardModal from "@/components/ContactCardModal";
import { CONTACT_ACTION, StallHeader } from "@/components/stall-shared";
import { allEntries } from "@/content/resume";
import { assetPath } from "@/lib/asset";
import { useAudio } from "@/lib/audio";
import { useLang, usePageTitle } from "@/lib/lang";

/** Static Linear/Apple-Notes fallback when WebGL is unavailable or fails. */
export default function StallFallback() {
  const { t } = useLang();
  const { playWoodTap } = useAudio();
  const [guestOpen, setGuestOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);

  usePageTitle({ zh: "王愉超", en: "Wang Yuchao" });

  useEffect(() => {
    const syncHash = () => setContactOpen(window.location.hash === CONTACT_ACTION);
    syncHash();
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, []);

  const openContact = useCallback(() => {
    playWoodTap();
    setContactOpen(true);
    try {
      if (window.location.hash !== CONTACT_ACTION) window.history.replaceState(null, "", CONTACT_ACTION);
    } catch {}
  }, [playWoodTap]);

  const closeContact = useCallback(() => {
    setContactOpen(false);
    try {
      if (window.location.hash === CONTACT_ACTION) {
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
      }
    } catch {}
  }, []);

  return (
    <div className="min-h-screen bg-[#faf6ee] text-[#1c1814]">
      <StallHeader isDay />

      <main className="mx-auto max-w-[680px] px-5 pb-24 pt-6 sm:px-6 sm:pt-10">
        <div className="flex items-center gap-3.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={assetPath("/images/logo.png")}
            alt=""
            width={44}
            height={44}
            className="h-11 w-11 shrink-0 object-contain"
          />
          <div>
            <h1 className="font-serif-zh text-[28px] font-semibold leading-tight text-[#1c1814]">
              {t({ zh: "王愉超", en: "Wang Yuchao" })}
            </h1>
            <p className="mt-0.5 text-[14px] text-[#665b4e]">
              {t({ zh: "AI 产品经理 · 杭州", en: "AI Product Manager · Hangzhou" })}
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            href="/resume"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#dfd2bc] bg-[#fffdf8] px-4 py-1.5 text-[13.5px] font-medium text-[#1c1814] transition-colors hover:border-[#c13b2a]/50 hover:text-[#c13b2a]"
          >
            <span>{t({ zh: "简历", en: "Resume" })}</span>
            <span aria-hidden>→</span>
          </Link>
          <Link
            href="/story"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#dfd2bc] bg-[#fffdf8] px-4 py-1.5 text-[13.5px] font-medium text-[#1c1814] transition-colors hover:border-[#c13b2a]/50 hover:text-[#c13b2a]"
          >
            <span>{t({ zh: "我的故事", en: "My story" })}</span>
            <span aria-hidden>→</span>
          </Link>
          <button
            type="button"
            onClick={openContact}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#dfd2bc] bg-[#fffdf8] px-4 py-1.5 text-[13.5px] font-medium text-[#1c1814] transition-colors hover:border-[#c13b2a]/50 hover:text-[#c13b2a]"
          >
            {t({ zh: "联系我", en: "Contact" })}
          </button>
          <button
            type="button"
            onClick={() => setGuestOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#dfd2bc] bg-[#fffdf8] px-4 py-1.5 text-[13.5px] font-medium text-[#1c1814] transition-colors hover:border-[#c13b2a]/50 hover:text-[#c13b2a]"
          >
            {t({ zh: "留言本", en: "Guestbook" })}
          </button>
        </div>

        <ul className="mt-10 divide-y divide-[#e4d8c4] border-t border-[#e4d8c4]">
          {allEntries.map((entry) => (
            <li key={entry.slug}>
              <Link
                href={`/p/${entry.slug}`}
                className="group -mx-3 block rounded-xl px-3 py-4 transition-colors hover:bg-[#f3ecde]/75 sm:-mx-4 sm:px-4"
              >
                <div className="flex items-baseline justify-between gap-4">
                  <span className="font-serif-zh text-[18.5px] font-semibold text-[#1c1814] group-hover:text-[#c13b2a]">
                    {entry.title}
                    <span aria-hidden className="ml-1.5 text-[13.5px] text-[#c13b2a]/70 group-hover:text-[#c13b2a]">
                      ↗
                    </span>
                  </span>
                  <span className="font-mono-ui text-[12px] text-[#7c7061]">{t(entry.time)}</span>
                </div>
                <p className="mt-0.5 text-[14px] text-[#665b4e]">{t(entry.role)}</p>
                <p className="mt-1.5 text-[14px] leading-[1.65] text-[#4c443b]">{t(entry.preview)}</p>
              </Link>
            </li>
          ))}
        </ul>
      </main>

      {guestOpen && <GuestDialog close={() => setGuestOpen(false)} isDay />}
      <ContactCardModal open={contactOpen} onClose={closeContact} isDay />
    </div>
  );
}
