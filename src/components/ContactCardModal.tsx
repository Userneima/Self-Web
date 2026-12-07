"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { AnimatePresence, motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { buildVCard, contactProfile, socialLinks } from "@/content/contact";
import { stampThud, woodTap } from "@/components/stall-shared";
import { useLang } from "@/lib/lang";

type StampState = { id: number; kind: "copied" | "saved" } | null;

async function copyText(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below handles restricted contexts or older browsers.
    }
  }
  if (typeof document === "undefined") return false;
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.left = "-9999px";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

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

/** Vermilion hanko ink seal that stamps the upper-right corner on copy/save. */
function HankoStamp({ stamp, reduce }: { stamp: StampState; reduce: boolean }) {
  const { t } = useLang();
  return (
    <AnimatePresence>
      {stamp && (
        <motion.div
          key={stamp.id}
          aria-live="polite"
          initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 1.55, rotate: -14 }}
          animate={reduce ? { opacity: 1 } : { opacity: 1, scale: 1, rotate: -7 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.92, transition: { duration: 0.08 } }}
          transition={reduce ? { duration: 0.12 } : { type: "spring", stiffness: 460, damping: 24 }}
          className="pointer-events-none absolute right-5 top-5 z-20 select-none rounded-[6px] border-2 border-[#c13b2a]/90 bg-[#fffaf3]/90 p-[2px] shadow-[0_2px_10px_rgba(193,59,42,0.16)]"
        >
          <div className="border border-[#c13b2a]/45 px-2 py-0.5 text-center">
            <span className="font-serif-zh block text-[12px] font-semibold leading-tight tracking-[0.12em] text-[#c13b2a]">
              {stamp.kind === "copied" ? t({ zh: "已复制", en: "COPIED" }) : t({ zh: "已收下", en: "SAVED" })}
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Interactive Japanese shop-card style business card modal. */
export default function ContactCardModal({
  open,
  onClose,
  isDay = false,
  sound = false,
  audioRef,
}: {
  open: boolean;
  onClose: () => void;
  isDay?: boolean;
  sound?: boolean;
  audioRef?: RefObject<AudioContext | null>;
}) {
  const { t } = useLang();
  const reduce = Boolean(useReducedMotion());
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  const xiaohongshuHref = socialLinks.find((s) => s.id === "xiaohongshu")?.href;

  const [flipped, setFlipped] = useState(false);
  const [stamp, setStamp] = useState<StampState>(null);
  const [copiedTarget, setCopiedTarget] = useState<string | null>(null);
  const [copyError, setCopyError] = useState(false);
  const [hovering, setHovering] = useState(false);

  const stampTimer = useRef<number | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);
  const canHoverRef = useRef(false);

  // Motion values for desktop 3D cursor tilt & specular paper sheen.
  const rawTiltX = useMotionValue(0);
  const rawTiltY = useMotionValue(0);
  const rawGlareX = useMotionValue(50);
  const rawGlareY = useMotionValue(35);
  const tiltX = useSpring(rawTiltX, { stiffness: 220, damping: 24 });
  const tiltY = useSpring(rawTiltY, { stiffness: 220, damping: 24 });
  const glareX = useSpring(rawGlareX, { stiffness: 200, damping: 26 });
  const glareY = useSpring(rawGlareY, { stiffness: 200, damping: 26 });
  const backGlareX = useTransform(glareX, (v) => 100 - v);
  const glareBg = useMotionTemplate`radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255, 250, 236, 0.46) 0%, rgba(255, 248, 232, 0) 62%)`;
  const backGlareBg = useMotionTemplate`radial-gradient(circle at ${backGlareX}% ${glareY}%, rgba(255, 250, 236, 0.46) 0%, rgba(255, 248, 232, 0) 62%)`;

  const clearTimers = useCallback(() => {
    if (stampTimer.current !== null) {
      window.clearTimeout(stampTimer.current);
      stampTimer.current = null;
    }
  }, []);

  const resetTilt = useCallback(() => {
    rawTiltX.set(0);
    rawTiltY.set(0);
    setHovering(false);
  }, [rawTiltX, rawTiltY]);

  // Reset transient card state on close/open and manage focus restoration.
  useEffect(() => {
    if (open) {
      canHoverRef.current = typeof window !== "undefined" && window.matchMedia("(hover: hover)").matches;
      prevFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setFlipped(false);
      setStamp(null);
      setCopiedTarget(null);
      setCopyError(false);
      resetTilt();
      const id = window.requestAnimationFrame(() => dialogRef.current?.focus());
      return () => window.cancelAnimationFrame(id);
    } else {
      clearTimers();
      setFlipped(false);
      setStamp(null);
      setCopiedTarget(null);
      setCopyError(false);
      resetTilt();
      if (prevFocusRef.current && prevFocusRef.current.isConnected) {
        prevFocusRef.current.focus();
      }
      prevFocusRef.current = null;
    }
  }, [open, clearTimers, resetTilt]);

  useEffect(() => () => clearTimers(), [clearTimers]);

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

  const showStamp = useCallback(
    (kind: "copied" | "saved", target?: string) => {
      clearTimers();
      setStamp({ id: Date.now(), kind });
      setCopiedTarget(target ?? null);
      if (sound && audioRef?.current) stampThud(audioRef.current);
      stampTimer.current = window.setTimeout(() => {
        setStamp(null);
        setCopiedTarget(null);
        stampTimer.current = null;
      }, 2200);
    },
    [audioRef, clearTimers, sound],
  );

  async function handleCopy(value: string, target: string) {
    const ok = await copyText(value);
    if (ok) {
      setCopyError(false);
      showStamp("copied", target);
    } else {
      setCopyError(true);
    }
  }

  function handleSaveVCard() {
    triggerVCardDownload();
    showStamp("saved");
  }

  function handleFlip() {
    if (sound && audioRef?.current) woodTap(audioRef.current);
    clearTimers();
    setStamp(null);
    setCopiedTarget(null);
    resetTilt();
    setFlipped((prev) => !prev);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (reduce || !canHoverRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    rawTiltY.set(nx * 15);
    rawTiltX.set(-ny * 12);
    rawGlareX.set((nx + 0.5) * 100);
    rawGlareY.set((ny + 0.5) * 100);
    if (!hovering) setHovering(true);
  }

  const cardSurfaceClass =
    "relative overflow-hidden rounded-[20px] border border-[#dfc9a4] bg-gradient-to-br from-[#fffdf8] via-[#fbf5e8] to-[#f3e7d2] p-5 text-[#1d1711] shadow-[0_28px_70px_-18px_rgba(8,4,14,0.68),0_2px_6px_rgba(80,50,20,0.12)] sm:p-7";
  const pillBtnClass =
    "rounded-full border border-[#dcc9a8] bg-[#faf2e3] px-2.5 py-1 text-[11.5px] font-medium text-[#6e4a1f] transition-colors hover:border-[#b87f3b] hover:bg-[#f5e7cf] hover:text-[#3d260c]";

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="contact-card-title"
          tabIndex={-1}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduce ? 0.08 : 0.22 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className={
            "fixed inset-0 z-50 flex overflow-y-auto p-4 focus:outline-none focus-visible:outline-none sm:p-6 " +
            (isDay ? "bg-[#221910]/45 backdrop-blur-[5px]" : "bg-[#0d0814]/72 backdrop-blur-[6px]")
          }
        >
          <motion.div
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: reduce ? 0.1 : 0.28, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => {
              if (e.target === e.currentTarget) onClose();
            }}
            className="m-auto w-full max-w-[460px]"
          >
            {/* Fixed close control outside the flipping cardstock so it stays in one spot. */}
            <div className="pointer-events-none mb-2.5 flex justify-end">
              <button
                type="button"
                onClick={onClose}
                aria-label={t({ zh: "关闭名片", en: "Close card" })}
                className={
                  "pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d9a35b] " +
                  (isDay
                    ? "border-[#5a4834]/25 bg-[#fffaf0]/90 text-[#3e2f20] hover:border-[#5a4834]/50 hover:bg-[#fffaf0] hover:text-[#1c140e]"
                    : "border-white/20 bg-[#1a1322]/80 text-[#efe8dc] hover:border-white/40 hover:bg-[#241b2f] hover:text-white")
                }
              >
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <div className="card-scene">
              <motion.div
                className="card-3d"
                style={reduce ? undefined : { rotateX: tiltX, rotateY: tiltY }}
                onPointerMove={handlePointerMove}
                onPointerLeave={resetTilt}
              >
                <motion.div
                  className="card-3d grid w-full"
                  animate={{ rotateY: flipped ? 180 : 0 }}
                  transition={reduce ? { duration: 0.01 } : { duration: 0.62, ease: [0.22, 1, 0.36, 1] }}
                >
                  {/* ---- FRONT FACE ---- */}
                  <div
                    aria-hidden={flipped}
                    className={`card-face col-start-1 row-start-1 ${cardSurfaceClass} ${flipped ? "pointer-events-none" : ""}`}
                  >
                    <div aria-hidden className="pointer-events-none absolute inset-2.5 rounded-[13px] border border-[#dfcfa8]/70" />
                    <div aria-hidden className="card-paper-grain absolute inset-0" />
                    {!reduce && (
                      <motion.div
                        aria-hidden
                        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
                        style={{ background: glareBg, opacity: hovering && !flipped ? 1 : 0 }}
                      />
                    )}

                    <HankoStamp stamp={!flipped ? stamp : null} reduce={reduce} />

                    <div className="relative z-10 flex h-full flex-col justify-between">
                      <div>
                        {/* Header */}
                        <div className="flex items-center gap-3.5 pr-16">
                          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#e3d2b4] bg-[#fffaf0] p-1.5 shadow-inner">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={`${basePath}/images/logo.png`} alt="" width={36} height={36} className="h-9 w-9 object-contain" />
                          </span>
                          <div className="min-w-0">
                            <h2 id="contact-card-title" className="font-serif-zh text-[21px] font-semibold leading-tight tracking-[0.01em] text-[#1a140f] sm:text-[23px]">
                              {t(contactProfile.name)}
                            </h2>
                            <p className="mt-1 text-[12.5px] tracking-[0.02em] text-[#756756]">{t(contactProfile.role)}</p>
                          </div>
                        </div>

                        <div className="my-4 border-t border-[#e5d6bc]" />

                        {/* Contact rows */}
                        <div className="space-y-2.5">
                          <div className="rounded-xl border border-[#e8dcc6] bg-[#fffcf6]/75 px-3.5 py-2.5">
                            <p className="text-[11px] font-medium tracking-[0.06em] text-[#8a7a66]">
                              {t({ zh: "邮箱", en: "Email" })}
                            </p>
                            <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                              <span className="font-mono-ui min-w-0 break-all text-[12.5px] text-[#241c15] sm:text-[13.5px]">
                                {contactProfile.email}
                              </span>
                              <div className="flex shrink-0 items-center gap-1.5">
                                <button
                                  type="button"
                                  tabIndex={flipped ? -1 : undefined}
                                  onClick={() => void handleCopy(contactProfile.email, "email")}
                                  className={pillBtnClass}
                                >
                                  {copiedTarget === "email"
                                    ? t({ zh: "已复制 ✓", en: "Copied ✓" })
                                    : t({ zh: "复制", en: "Copy" })}
                                </button>
                                <a
                                  href={`mailto:${contactProfile.email}`}
                                  tabIndex={flipped ? -1 : undefined}
                                  aria-label={t({ zh: "打开邮件客户端发送邮件", en: "Open email app" })}
                                  title={t({ zh: "发邮件", en: "Send email" })}
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#e3d4b8] bg-[#fffaf0] text-[#785e42] transition-colors hover:border-[#b87f3b] hover:text-[#3d260c]"
                                >
                                  <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                                    <rect x="3" y="5" width="18" height="14" rx="2" />
                                    <path d="m3 7 9 6 9-6" />
                                  </svg>
                                </a>
                              </div>
                            </div>
                            {copyError && (
                              <p className="mt-1.5 text-[11px] text-[#b4432f]">
                                {t({ zh: "自动复制失败，请长按或手动选中上方邮箱", en: "Couldn't copy automatically — please select the address above" })}
                              </p>
                            )}
                          </div>

                          <div className="rounded-xl border border-[#e8dcc6] bg-[#fffcf6]/75 px-3.5 py-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-[11px] font-medium tracking-[0.06em] text-[#8a7a66]">
                                  {t({ zh: "微信", en: "WeChat" })}
                                </p>
                                <p className="mt-0.5 text-[13px] text-[#3a2f24]">
                                  {contactProfile.wechatId ? (
                                    <span className="font-mono-ui break-all text-[12.5px] sm:text-[13px]">{contactProfile.wechatId}</span>
                                  ) : (
                                    t({ zh: "扫码添加", en: "QR code on back" })
                                  )}
                                </p>
                              </div>
                              <div className="flex shrink-0 items-center gap-1.5">
                                {contactProfile.wechatId && (
                                  <button
                                    type="button"
                                    tabIndex={flipped ? -1 : undefined}
                                    onClick={() => void handleCopy(contactProfile.wechatId!, "wechat")}
                                    className={pillBtnClass}
                                  >
                                    {copiedTarget === "wechat"
                                      ? t({ zh: "已复制 ✓", en: "Copied ✓" })
                                      : t({ zh: "复制", en: "Copy" })}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  tabIndex={flipped ? -1 : undefined}
                                  onClick={handleFlip}
                                  className={pillBtnClass}
                                >
                                  {t({ zh: "看二维码 ↻", en: "Show QR ↻" })}
                                </button>
                              </div>
                            </div>
                          </div>

                          {contactProfile.phone && (
                            <div className="rounded-xl border border-[#e8dcc6] bg-[#fffcf6]/75 px-3.5 py-2.5">
                              <p className="text-[11px] font-medium tracking-[0.06em] text-[#8a7a66]">
                                {t({ zh: "电话", en: "Phone" })}
                              </p>
                              <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                                <a href={`tel:${contactProfile.phone}`} tabIndex={flipped ? -1 : undefined} className="font-mono-ui text-[13px] text-[#241c15]">
                                  {contactProfile.phone}
                                </a>
                                <button
                                  type="button"
                                  tabIndex={flipped ? -1 : undefined}
                                  onClick={() => void handleCopy(contactProfile.phone!, "phone")}
                                  className={pillBtnClass}
                                >
                                  {copiedTarget === "phone"
                                    ? t({ zh: "已复制 ✓", en: "Copied ✓" })
                                    : t({ zh: "复制", en: "Copy" })}
                                </button>
                              </div>
                            </div>
                          )}

                          {/* Social channels */}
                          <div className="flex flex-wrap items-center gap-2 pt-0.5">
                            {socialLinks.map((s) => (
                              <a
                                key={s.id}
                                href={s.href}
                                target="_blank"
                                rel="noreferrer"
                                tabIndex={flipped ? -1 : undefined}
                                className="inline-flex items-center gap-1 rounded-full border border-[#e3d4b8] bg-[#fffbf2]/85 px-3 py-1.5 text-[12.5px] text-[#4c3e2f] transition-colors hover:border-[#b98344] hover:bg-[#faf0dc] hover:text-[#1f160e]"
                              >
                                <span>{t(s.label)}</span>
                                <span aria-hidden className="text-[11px] text-[#b5671e]">
                                  ↗
                                </span>
                              </a>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Bottom action bar */}
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#e5d6bc] pt-3.5">
                        <button
                          type="button"
                          tabIndex={flipped ? -1 : undefined}
                          onClick={handleSaveVCard}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#c98b44]/55 bg-[#f7e7cb]/85 px-3.5 py-1.5 text-[12.5px] font-medium text-[#613911] transition-colors hover:border-[#a86924] hover:bg-[#f2dbb4] hover:text-[#3b2007]"
                        >
                          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                            <path d="M12 3v12" />
                            <path d="m7 10 5 5 5-5" />
                            <path d="M5 19h14" />
                          </svg>
                          <span>{t({ zh: "存进通讯录", en: "Save contact" })}</span>
                        </button>
                        <button
                          type="button"
                          tabIndex={flipped ? -1 : undefined}
                          onClick={handleFlip}
                          className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[12.5px] font-medium text-[#6d5c48] transition-colors hover:bg-[#efe3cd]/65 hover:text-[#241b12]"
                        >
                          <span>{t({ zh: "翻到背面 ↻", en: "Flip card ↻" })}</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* ---- BACK FACE ---- */}
                  <div
                    aria-hidden={!flipped}
                    className={`card-face-back col-start-1 row-start-1 ${cardSurfaceClass} ${!flipped ? "pointer-events-none" : ""}`}
                  >
                    <div aria-hidden className="pointer-events-none absolute inset-2.5 rounded-[13px] border border-[#dfcfa8]/70" />
                    <div aria-hidden className="card-paper-grain absolute inset-0" />
                    {!reduce && (
                      <motion.div
                        aria-hidden
                        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
                        style={{ background: backGlareBg, opacity: hovering && flipped ? 1 : 0 }}
                      />
                    )}

                    <HankoStamp stamp={flipped ? stamp : null} reduce={reduce} />

                    <div className="relative z-10 flex h-full flex-col justify-between">
                      <div>
                        <div className="pr-16">
                          <h3 className="font-serif-zh text-[19px] font-semibold text-[#1a140f]">
                            {t({ zh: "扫码联系", en: "Scan to connect" })}
                          </h3>
                          <p className="mt-1 text-[12.5px] leading-relaxed text-[#6b5d4e]">{t(contactProfile.backNote)}</p>
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4">
                          <div className="flex flex-col items-center text-center">
                            <div className="mx-auto aspect-square w-full max-w-[144px] rounded-xl border border-[#decba9] bg-white p-2 shadow-sm">
                              {contactProfile.wechatQr ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={`${basePath}${contactProfile.wechatQr}`}
                                  alt={t({ zh: "王愉超的微信二维码", en: "Wang Yuchao's WeChat QR code" })}
                                  className="h-full w-full rounded-[4px] object-contain"
                                />
                              ) : (
                                <div className="flex h-full w-full flex-col items-center justify-center rounded-lg border border-dashed border-[#d7c4a2] bg-[#fcf8ef] px-2 text-center">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img src={`${basePath}/images/logo.png`} alt="" width={28} height={28} className="h-7 w-7 object-contain opacity-30" />
                                  <span className="mt-1.5 text-[11px] font-medium leading-snug text-[#736350]">
                                    {t({ zh: "微信二维码待上传", en: "QR coming soon" })}
                                  </span>
                                </div>
                              )}
                            </div>
                            <p className="mt-2 text-[12.5px] font-medium text-[#241c15]">{t({ zh: "微信", en: "WeChat" })}</p>
                            {contactProfile.wechatId && (
                              <button
                                type="button"
                                tabIndex={!flipped ? -1 : undefined}
                                onClick={() => void handleCopy(contactProfile.wechatId!, "wechat")}
                                className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-[#e3d4b8] bg-[#fffcf6]/85 px-2.5 py-0.5 text-[11px] transition-colors hover:border-[#b87f3b] hover:bg-[#f5e7cf]"
                              >
                                <span className="font-mono-ui text-[#3a2f24]">{contactProfile.wechatId}</span>
                                <span className="font-medium text-[#b5671e]">
                                  {copiedTarget === "wechat" ? t({ zh: "已复制 ✓", en: "Copied ✓" }) : t({ zh: "复制", en: "Copy" })}
                                </span>
                              </button>
                            )}
                          </div>

                          <div className="flex flex-col items-center text-center">
                            <div className="mx-auto aspect-square w-full max-w-[144px] rounded-xl border border-[#decba9] bg-white p-2 shadow-sm">
                              {contactProfile.xiaohongshuQr ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={`${basePath}${contactProfile.xiaohongshuQr}`}
                                  alt={t({ zh: "王愉超的小红书二维码", en: "Wang Yuchao's Xiaohongshu QR code" })}
                                  className="h-full w-full rounded-[4px] object-contain"
                                />
                              ) : (
                                <div className="flex h-full w-full flex-col items-center justify-center rounded-lg border border-dashed border-[#d7c4a2] bg-[#fcf8ef] px-2 text-center">
                                  <span className="text-[11px] font-medium leading-snug text-[#736350]">
                                    {t({ zh: "小红书二维码待上传", en: "QR coming soon" })}
                                  </span>
                                </div>
                              )}
                            </div>
                            <p className="mt-2 text-[12.5px] font-medium text-[#241c15]">{t({ zh: "小红书", en: "Xiaohongshu" })}</p>
                            {xiaohongshuHref && (
                              <a
                                href={xiaohongshuHref}
                                target="_blank"
                                rel="noreferrer"
                                tabIndex={!flipped ? -1 : undefined}
                                className="mt-1 inline-flex items-center gap-1 rounded-full border border-[#e3d4b8] bg-[#fffcf6]/85 px-2.5 py-0.5 text-[11px] font-medium text-[#6e4a1f] transition-colors hover:border-[#b87f3b] hover:bg-[#f5e7cf]"
                              >
                                <span>{t({ zh: "打开主页 ↗", en: "Profile ↗" })}</span>
                              </a>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#e5d6bc] pt-3.5">
                        <span className="font-mono-ui text-[10px] tracking-[0.14em] text-[#9b8c79]">HANGZHOU · CHINA</span>
                        <button
                          type="button"
                          tabIndex={!flipped ? -1 : undefined}
                          onClick={handleFlip}
                          className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[12.5px] font-medium text-[#6d5c48] transition-colors hover:bg-[#efe3cd]/65 hover:text-[#241b12]"
                        >
                          <span>{t({ zh: "翻回正面 ↻", en: "Back to front ↻" })}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
