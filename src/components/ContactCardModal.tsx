"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { buildVCard, contactProfile, socialLinks } from "@/content/contact";
import { assetPath } from "@/lib/asset";
import { useAudio } from "@/lib/audio";
import { copyText } from "@/lib/clipboard";
import { useLang } from "@/lib/lang";

type Feedback = "email" | "wechat" | "saved" | null;

function triggerVCardDownload() {
  const blob = new Blob([buildVCard()], { type: "text/vcard;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "Wang-Yuchao.vcf";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Single-face contact card dialog showing direct copy actions and QR codes at once. */
export default function ContactCardModal({
  open,
  onClose,
  isDay = false,
}: {
  open: boolean;
  onClose: () => void;
  isDay?: boolean;
}) {
  const { t } = useLang();
  const { playStampThud } = useAudio();

  const [feedback, setFeedback] = useState<Feedback>(null);
  const [copyError, setCopyError] = useState(false);

  const timerRef = useRef<number | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (open) {
      prevFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setFeedback(null);
      setCopyError(false);
      const id = window.requestAnimationFrame(() => dialogRef.current?.focus());
      return () => window.cancelAnimationFrame(id);
    }
    clearTimer();
    setFeedback(null);
    setCopyError(false);
    if (prevFocusRef.current && prevFocusRef.current.isConnected) {
      prevFocusRef.current.focus();
    }
    prevFocusRef.current = null;
  }, [open, clearTimer]);

  useEffect(() => () => clearTimer(), [clearTimer]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const showFeedback = useCallback(
    (next: Exclude<Feedback, null>) => {
      clearTimer();
      setFeedback(next);
      playStampThud();
      timerRef.current = window.setTimeout(() => {
        setFeedback(null);
        timerRef.current = null;
      }, 2000);
    },
    [clearTimer, playStampThud],
  );

  async function handleCopy(value: string, target: "email" | "wechat") {
    const ok = await copyText(value);
    if (ok) {
      setCopyError(false);
      showFeedback(target);
    } else {
      setCopyError(true);
    }
  }

  function handleSaveVCard() {
    triggerVCardDownload();
    showFeedback("saved");
  }

  if (!open) return null;

  const actionBtnClass =
    "shrink-0 rounded-md border border-[#dfd2bc] bg-[#faf4e8] px-2.5 py-1 text-[12px] font-medium text-[#5c4832] transition-colors hover:border-[#c13b2a]/50 hover:text-[#c13b2a]";

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-card-title"
      tabIndex={-1}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={
        "fixed inset-0 z-50 flex overflow-y-auto p-4 focus:outline-none sm:p-6 " +
        (isDay ? "bg-[#221910]/40 backdrop-blur-[4px]" : "bg-[#0d0814]/70 backdrop-blur-[5px]")
      }
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="m-auto w-full max-w-[440px] rounded-2xl border border-[#dfd2bc] bg-[#fffdf8] p-5 text-[#1c1814] shadow-[0_24px_60px_-18px_rgba(12,6,18,0.55)] motion-safe:animate-[modal-appear_180ms_cubic-bezier(0.22,1,0.36,1)] sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={assetPath("/images/logo.png")}
              alt=""
              width={40}
              height={40}
              className="h-10 w-10 shrink-0 rounded-full border border-[#e4d8c4] bg-[#faf6ee] p-1 object-contain"
            />
            <div>
              <h2 id="contact-card-title" className="font-serif-zh text-[20px] font-semibold leading-tight text-[#1c1814]">
                {t(contactProfile.name)}
              </h2>
              <p className="mt-0.5 text-[13px] text-[#6d6254]">{t(contactProfile.role)}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t({ zh: "关闭名片", en: "Close card" })}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#7c7061] transition-colors hover:bg-[#f2eadb] hover:text-[#1c1814]"
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="mt-5 divide-y divide-[#ece2d0] border-y border-[#ece2d0]">
          <div className="flex flex-wrap items-center justify-between gap-2 py-3">
            <div className="min-w-0">
              <p className="text-[11.5px] text-[#857765]">{t({ zh: "邮箱", en: "Email" })}</p>
              <p className="font-mono-ui mt-0.5 break-all text-[13px] text-[#1c1814]">{contactProfile.email}</p>
            </div>
            <button
              type="button"
              onClick={() => void handleCopy(contactProfile.email, "email")}
              className={actionBtnClass}
            >
              {feedback === "email" ? t({ zh: "已复制 ✓", en: "Copied ✓" }) : t({ zh: "复制", en: "Copy" })}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 py-3">
            <div className="min-w-0">
              <p className="text-[11.5px] text-[#857765]">{t({ zh: "微信", en: "WeChat" })}</p>
              <p className="font-mono-ui mt-0.5 text-[13px] text-[#1c1814]">{contactProfile.wechatId}</p>
            </div>
            <button
              type="button"
              onClick={() => void handleCopy(contactProfile.wechatId, "wechat")}
              className={actionBtnClass}
            >
              {feedback === "wechat" ? t({ zh: "已复制 ✓", en: "Copied ✓" }) : t({ zh: "复制", en: "Copy" })}
            </button>
          </div>
        </div>

        {copyError && (
          <p className="mt-2 text-[11.5px] text-[#b4432f]">
            {t({ zh: "自动复制失败，请手动选中上方文字", en: "Couldn't copy automatically — please select the text above" })}
          </p>
        )}

        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="flex flex-col items-center rounded-xl border border-[#ece2d0] bg-[#faf6ee]/70 p-3 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={assetPath(contactProfile.wechatQr)}
              alt={t({ zh: "王愉超的微信二维码", en: "Wang Yuchao's WeChat QR code" })}
              className="aspect-square w-full max-w-[128px] rounded-lg bg-white p-1.5 object-contain"
            />
            <span className="mt-2 text-[12px] font-medium text-[#3d342a]">{t({ zh: "微信", en: "WeChat" })}</span>
          </div>

          <div className="flex flex-col items-center rounded-xl border border-[#ece2d0] bg-[#faf6ee]/70 p-3 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={assetPath(contactProfile.xiaohongshuQr)}
              alt={t({ zh: "王愉超的小红书二维码", en: "Wang Yuchao's Xiaohongshu QR code" })}
              className="aspect-square w-full max-w-[128px] rounded-lg bg-white p-1.5 object-contain"
            />
            <span className="mt-2 text-[12px] font-medium text-[#3d342a]">{t({ zh: "小红书", en: "Xiaohongshu" })}</span>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#ece2d0] pt-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-[#6d6254]">
            {socialLinks.map((s) => (
              <a
                key={s.id}
                href={s.href}
                target="_blank"
                rel="noreferrer"
                className="link-draw inline-flex items-center gap-0.5 hover:text-[#1c1814]"
              >
                <span>{t(s.label)}</span>
                <span aria-hidden className="text-[11px] text-[#c13b2a]">↗</span>
              </a>
            ))}
          </div>
          <button
            type="button"
            onClick={handleSaveVCard}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#d6be96] bg-[#faf2e2] px-3.5 py-1.5 text-[12.5px] font-medium text-[#5c3914] transition-colors hover:border-[#c13b2a]/60 hover:text-[#c13b2a]"
          >
            <span>
              {feedback === "saved"
                ? t({ zh: "已保存 ✓", en: "Saved ✓" })
                : t({ zh: "存进通讯录", en: "Save contact" })}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
