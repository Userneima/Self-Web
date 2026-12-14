"use client";

import { submissionStatus, waitingMessage } from "@/lib/commentStatus";
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from "react";
import { addComment, getComment, updateComment, type GetCommentResponse, type WalineComment } from "@waline/api";
import {
  DOODLE_H,
  DOODLE_INKS,
  DOODLE_W,
  DOODLE_WIDTHS,
  MAX_DOODLE_STROKES,
  MAX_STROKE_POINTS,
  PALETTE_SWATCHES,
  encodeGuestEntry,
  hexToHsv,
  hsvToHex,
  parseGuestEntry,
  simplifyStrokePoints,
  strokeColorHex,
  strokeToSvgPath,
  type DoodleStroke,
} from "@/lib/guestDoodle";
import { useLang } from "@/lib/lang";

const serverURL = process.env.NEXT_PUBLIC_COMMENT_SERVER ?? "https://comment.yuchao.tech";
const path = "/story";

function extractPlainText(html: string) {
  const template = document.createElement("template");
  template.innerHTML = html;
  template.content.querySelectorAll("p,br,li").forEach((node) => node.after("\n"));
  return template.content.textContent?.trim() ?? "";
}

function NotebookLike({ item }: { item: WalineComment }) {
  const { lang, t } = useLang();
  const [count, setCount] = useState(item.like);
  const [liked, setLiked] = useState(false);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function toggle() {
    setPending(true);
    setFailed(false);
    try {
      const result = await updateComment({
        serverURL,
        lang,
        token: "",
        objectId: item.objectId,
        comment: { like: !liked },
      });
      if (result.errno) throw new Error();
      setCount(result.data.like);
      setLiked(!liked);
    } catch {
      setFailed(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      aria-pressed={liked}
      aria-label={t({ zh: "点赞", en: "Like" })}
      className="px-1.5 py-0.5 text-xs font-medium text-[#9a5228] transition-colors hover:text-[#c13b2a]"
    >
      {failed ? t({ zh: "重试", en: "Retry" }) : (liked ? "♥ " : "♡ ") + count}
    </button>
  );
}

function DoodleRender({ strokes, label }: { strokes: DoodleStroke[]; label: string }) {
  if (strokes.length === 0) return null;
  return (
    <svg
      viewBox={`0 0 ${DOODLE_W} ${DOODLE_H}`}
      role="img"
      aria-label={label}
      className="mt-2 block w-full max-w-[290px] rounded-lg border border-[#dfd2bc]/80 bg-[#fffdf7]/80"
    >
      {strokes.map((s, idx) => (
        <path
          key={idx}
          d={strokeToSvgPath(s.pts)}
          fill="none"
          stroke={strokeColorHex(s.c)}
          strokeWidth={DOODLE_WIDTHS[s.w] ?? DOODLE_WIDTHS[0]}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}

function CustomPalette({
  color,
  anchorRef,
  onSelect,
  onClose,
}: {
  color: string;
  anchorRef: RefObject<HTMLButtonElement | null>;
  onSelect: (hex: string) => void;
  onClose: () => void;
}) {
  const { t } = useLang();
  const panelRef = useRef<HTMLDivElement>(null);
  const svRef = useRef<HTMLDivElement>(null);
  const hueRef = useRef<HTMLDivElement>(null);
  const [hsv, setHsv] = useState<[number, number, number]>(() => hexToHsv(color));
  const dragging = useRef<"sv" | "hue" | null>(null);

  useEffect(() => {
    if (dragging.current) return;
    setHsv((prev) => (hsvToHex(prev[0], prev[1], prev[2]) === color.toLowerCase() ? prev : hexToHsv(color)));
  }, [color]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (panelRef.current?.contains(target)) return;
      if (anchorRef.current?.contains(target)) return;
      onClose();
    };
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [anchorRef, onClose]);

  function pickSV(clientX: number, clientY: number) {
    const el = svRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const s = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const v = Math.max(0, Math.min(1, 1 - (clientY - rect.top) / rect.height));
    setHsv(([h]) => {
      const next: [number, number, number] = [h, s, v];
      onSelect(hsvToHex(next[0], next[1], next[2]));
      return next;
    });
  }

  function pickHue(clientX: number) {
    const el = hueRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const h = Math.max(0, Math.min(359, ((clientX - rect.left) / rect.width) * 360));
    setHsv(([, s, v]) => {
      const next: [number, number, number] = [h, s, v];
      onSelect(hsvToHex(next[0], next[1], next[2]));
      return next;
    });
  }

  const pureHueHex = hsvToHex(hsv[0], 1, 1);

  return (
    <div
      ref={panelRef}
      role="region"
      aria-label={t({ zh: "调色板", en: "Color palette" })}
      className="absolute inset-x-0 top-0 z-20 rounded-2xl border border-[#d6c6a8] bg-[#fffdf7] p-2.5 shadow-xl"
    >
      <div className="grid grid-cols-6 gap-1.5">
        {PALETTE_SWATCHES.map((sw) => {
          const active = color.toLowerCase() === sw.hex;
          return (
            <button
              key={sw.hex}
              type="button"
              title={t({ zh: sw.zh, en: sw.en })}
              aria-label={t({ zh: `色板：${sw.zh}`, en: `Swatch: ${sw.en}` })}
              aria-pressed={active}
              onClick={() => onSelect(sw.hex)}
              className={
                "mx-auto h-6 w-6 rounded-full border-2 transition-transform " +
                (active ? "scale-110 border-[#261810] ring-2 ring-[#d9a35b]/70" : "border-[#dfd2bc] hover:scale-105")
              }
              style={{ backgroundColor: sw.hex }}
            />
          );
        })}
      </div>

      <div
        ref={svRef}
        aria-label={t({ zh: "自选明暗与饱和度", en: "Pick saturation and brightness" })}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          dragging.current = "sv";
          pickSV(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (dragging.current === "sv") pickSV(e.clientX, e.clientY);
        }}
        onPointerUp={() => {
          dragging.current = null;
        }}
        onPointerCancel={() => {
          dragging.current = null;
        }}
        className="relative mt-2.5 h-20 w-full cursor-crosshair touch-none overflow-hidden rounded-xl border border-[#dfd2bc]"
        style={{
          backgroundColor: pureHueHex,
          backgroundImage:
            "linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent)",
        }}
      >
        <span
          aria-hidden
          className="pointer-events-none absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow"
          style={{
            left: `${hsv[1] * 100}%`,
            top: `${(1 - hsv[2]) * 100}%`,
            backgroundColor: color,
          }}
        />
      </div>

      <div className="mt-2.5 flex items-center gap-2.5">
        <span
          aria-hidden
          className="h-6 w-6 shrink-0 rounded-full border border-[#cbb99b]"
          style={{ backgroundColor: color }}
        />
        <div
          ref={hueRef}
          aria-label={t({ zh: "色相条", en: "Hue slider" })}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            dragging.current = "hue";
            pickHue(e.clientX);
          }}
          onPointerMove={(e) => {
            if (dragging.current === "hue") pickHue(e.clientX);
          }}
          onPointerUp={() => {
            dragging.current = null;
          }}
          onPointerCancel={() => {
            dragging.current = null;
          }}
          className="relative h-4 flex-1 cursor-pointer touch-none rounded-full border border-[#d6c6a8]"
          style={{
            background:
              "linear-gradient(90deg, #e03c3c 0%, #e0b83c 17%, #45b852 33%, #3cb4c4 50%, #3c65e0 67%, #b845d6 83%, #e03c3c 100%)",
          }}
        >
          <span
            aria-hidden
            className="pointer-events-none absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow"
            style={{
              left: `${(hsv[0] / 360) * 100}%`,
              backgroundColor: pureHueHex,
            }}
          />
        </div>
        <button
          type="button"
          onClick={onClose}
          className="shrink-0 rounded-full bg-[#284359] px-2.5 py-1 text-[11px] font-medium text-[#faf4e6] hover:bg-[#1e3446]"
        >
          {t({ zh: "选好了", en: "Done" })}
        </button>
      </div>
    </div>
  );
}

const RECENT_INKS_KEY = "guestbook_recent_inks";
const DEFAULT_QUICK_INKS: readonly string[] = DOODLE_INKS.map((item) => item.hex);

function loadRecentInks(): string[] {
  if (typeof window === "undefined") return [...DEFAULT_QUICK_INKS];
  try {
    const raw = localStorage.getItem(RECENT_INKS_KEY);
    if (!raw) return [...DEFAULT_QUICK_INKS];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [...DEFAULT_QUICK_INKS];
    const valid: string[] = [];
    for (const item of parsed) {
      if (typeof item === "string" && /^#[0-9a-f]{6}$/i.test(item)) {
        const hex = item.toLowerCase();
        if (!valid.includes(hex)) valid.push(hex);
      }
      if (valid.length >= DEFAULT_QUICK_INKS.length) break;
    }
    for (const fallback of DEFAULT_QUICK_INKS) {
      if (valid.length >= DEFAULT_QUICK_INKS.length) break;
      if (!valid.includes(fallback)) valid.push(fallback);
    }
    return valid;
  } catch {
    return [...DEFAULT_QUICK_INKS];
  }
}

function inkLabel(hex: string): { zh: string; en: string } {
  const norm = hex.toLowerCase();
  const named = PALETTE_SWATCHES.find((s) => s.hex === norm);
  if (named) return { zh: `画笔颜色：${named.zh}`, en: `Ink: ${named.en}` };
  return { zh: `画笔颜色：${norm}`, en: `Ink: ${norm}` };
}

function SketchPad({
  strokes,
  onChange,
  disabled,
}: {
  strokes: DoodleStroke[];
  onChange: (next: DoodleStroke[]) => void;
  disabled?: boolean;
}) {
  const { t } = useLang();
  const svgRef = useRef<SVGSVGElement>(null);
  const paletteBtnRef = useRef<HTMLButtonElement>(null);
  const [recentInks, setRecentInks] = useState<string[]>(() => loadRecentInks());
  const [inkHex, setInkHex] = useState<string>(() => loadRecentInks()[0] ?? DOODLE_INKS[0].hex);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [widthIdx, setWidthIdx] = useState(0);
  const [draft, setDraft] = useState<DoodleStroke | null>(null);
  const activePtr = useRef<number | null>(null);

  function promoteUsedInk(hex: string) {
    const norm = hex.toLowerCase();
    setRecentInks((prev) => {
      if (prev[0] === norm) return prev;
      const next = [norm, ...prev.filter((c) => c !== norm)].slice(0, DEFAULT_QUICK_INKS.length);
      try {
        localStorage.setItem(RECENT_INKS_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }

  function toLocalPoint(e: ReactPointerEvent<SVGSVGElement>): [number, number] | null {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const x = Math.max(0, Math.min(DOODLE_W, Math.round(((e.clientX - rect.left) / rect.width) * DOODLE_W)));
    const y = Math.max(0, Math.min(DOODLE_H, Math.round(((e.clientY - rect.top) / rect.height) * DOODLE_H)));
    return [x, y];
  }

  const atStrokeLimit = strokes.length >= MAX_DOODLE_STROKES;

  function handleDown(e: ReactPointerEvent<SVGSVGElement>) {
    if (disabled || atStrokeLimit || (e.pointerType === "mouse" && e.button !== 0)) return;
    if (paletteOpen) setPaletteOpen(false);
    const pt = toLocalPoint(e);
    if (!pt) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    activePtr.current = e.pointerId;
    promoteUsedInk(inkHex);
    setDraft({ c: inkHex, w: widthIdx, pts: [pt] });
  }

  function handleMove(e: ReactPointerEvent<SVGSVGElement>) {
    if (activePtr.current !== e.pointerId) return;
    const pt = toLocalPoint(e);
    if (!pt) return;
    setDraft((prev) => {
      if (!prev) return prev;
      const last = prev.pts[prev.pts.length - 1];
      if (last && Math.hypot(pt[0] - last[0], pt[1] - last[1]) < 3) return prev;
      const nextPts = [...prev.pts, pt];
      return {
        ...prev,
        pts: nextPts.length > MAX_STROKE_POINTS ? simplifyStrokePoints(nextPts, MAX_STROKE_POINTS) : nextPts,
      };
    });
  }

  function finishStroke(e: ReactPointerEvent<SVGSVGElement>) {
    if (activePtr.current !== e.pointerId) return;
    activePtr.current = null;
    const endPt = toLocalPoint(e);
    setDraft((prev) => {
      if (prev && prev.pts.length > 0 && strokes.length < MAX_DOODLE_STROKES) {
        let pts = prev.pts;
        const last = pts[pts.length - 1];
        if (endPt && (!last || last[0] !== endPt[0] || last[1] !== endPt[1])) {
          pts = simplifyStrokePoints([...pts, endPt], MAX_STROKE_POINTS);
        }
        onChange([...strokes, { ...prev, pts }]);
      }
      return null;
    });
  }

  const allStrokes = draft ? [...strokes, draft] : strokes;
  const isCustomColor = !recentInks.includes(inkHex.toLowerCase());

  return (
    <div className="mt-3">
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[12px] font-medium text-[#7b6a55]">
          {t({ zh: "顺手画两笔", en: "Sketch a doodle" })}
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {recentInks.map((hex) => {
            const active = inkHex.toLowerCase() === hex;
            const label = inkLabel(hex);
            return (
              <button
                key={hex}
                type="button"
                title={t(label)}
                aria-label={t(label)}
                aria-pressed={active}
                onClick={() => {
                  setInkHex(hex);
                  setPaletteOpen(false);
                }}
                className={
                  "h-5 w-5 rounded-full border-2 transition-transform " +
                  (active ? "scale-110 border-[#261810] ring-2 ring-[#d9a35b]/60" : "border-[#dfd2bc]")
                }
                style={{ backgroundColor: hex }}
              />
            );
          })}
          <button
            ref={paletteBtnRef}
            type="button"
            aria-label={t({ zh: "调色板", en: "Color palette" })}
            aria-expanded={paletteOpen}
            onClick={() => setPaletteOpen((o) => !o)}
            className={
              "inline-flex h-6 items-center gap-1 rounded-full border px-2 text-[11px] font-medium transition-colors " +
              (paletteOpen || isCustomColor
                ? "border-[#284359] bg-[#284359] text-[#faf4e6]"
                : "border-[#d6c6a8] bg-[#fffdf7] text-[#5e4d3b] hover:border-[#b59c76]")
            }
          >
            <span
              aria-hidden
              className="inline-block h-3 w-3 rounded-full border border-white/80"
              style={{
                background: isCustomColor
                  ? inkHex
                  : "conic-gradient(#e03c3c, #e0b83c, #45b852, #3c65e0, #b845d6, #e03c3c)",
              }}
            />
            <span>{t({ zh: "调色板", en: "Palette" })}</span>
          </button>
          <span aria-hidden className="mx-0.5 h-3.5 w-px bg-[#dfd2bc]" />
          <button
            type="button"
            aria-label={t({ zh: "细笔", en: "Fine pen" })}
            aria-pressed={widthIdx === 0}
            onClick={() => setWidthIdx(0)}
            className={
              "rounded px-1.5 py-0.5 text-[11px] font-medium transition-colors " +
              (widthIdx === 0 ? "bg-[#284359] text-[#faf4e6]" : "text-[#6d5d4b] hover:bg-[#ede2cc]")
            }
          >
            {t({ zh: "细", en: "Fine" })}
          </button>
          <button
            type="button"
            aria-label={t({ zh: "粗笔", en: "Bold pen" })}
            aria-pressed={widthIdx === 1}
            onClick={() => setWidthIdx(1)}
            className={
              "rounded px-1.5 py-0.5 text-[11px] font-medium transition-colors " +
              (widthIdx === 1 ? "bg-[#284359] text-[#faf4e6]" : "text-[#6d5d4b] hover:bg-[#ede2cc]")
            }
          >
            {t({ zh: "粗", en: "Bold" })}
          </button>
          <span aria-hidden className="mx-0.5 h-3.5 w-px bg-[#dfd2bc]" />
          <button
            type="button"
            disabled={strokes.length === 0 || disabled}
            onClick={() => onChange(strokes.slice(0, -1))}
            className="rounded px-1.5 py-0.5 text-[11px] text-[#6d5d4b] transition-colors hover:bg-[#ede2cc] disabled:opacity-40"
          >
            {t({ zh: "撤销", en: "Undo" })}
          </button>
          <button
            type="button"
            disabled={strokes.length === 0 || disabled}
            onClick={() => onChange([])}
            className="rounded px-1.5 py-0.5 text-[11px] text-[#6d5d4b] transition-colors hover:bg-[#ede2cc] disabled:opacity-40"
          >
            {t({ zh: "清空", en: "Clear" })}
          </button>
        </div>
      </div>

      <div className="relative">
        {paletteOpen && (
          <CustomPalette
            color={inkHex}
            anchorRef={paletteBtnRef}
            onSelect={(hex) => setInkHex(hex)}
            onClose={() => setPaletteOpen(false)}
          />
        )}

        <div
          className="relative overflow-hidden rounded-xl border border-[#d9c9ac] bg-[#fffdf7]"
          style={{
            backgroundImage: "radial-gradient(rgba(122, 96, 66, 0.20) 1px, transparent 1px)",
            backgroundSize: "16px 16px",
          }}
        >
          <svg
            ref={svgRef}
            viewBox={`0 0 ${DOODLE_W} ${DOODLE_H}`}
            aria-label={t({ zh: "涂鸦画板", en: "Doodle pad" })}
            onPointerDown={handleDown}
            onPointerMove={handleMove}
            onPointerUp={finishStroke}
            onPointerCancel={finishStroke}
            className="block aspect-[320/176] w-full cursor-crosshair touch-none select-none"
          >
            {allStrokes.map((s, idx) => (
              <path
                key={idx}
                d={strokeToSvgPath(s.pts)}
                fill="none"
                stroke={strokeColorHex(s.c)}
                strokeWidth={DOODLE_WIDTHS[s.w] ?? DOODLE_WIDTHS[0]}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
          </svg>
          {allStrokes.length === 0 && (
            <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-[#a89882]">
              {t({ zh: "在这里随手涂涂画画…", en: "Draw anything here…" })}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Unfolded Japanese hand-bound Guestbook Notebook modal:
 * - Left page displays all previous visitors' text notes & hand-drawn doodles
 * - Right page lets visitors write a text note and/or sketch directly on paper
 * - Enforces signature + optional private contact on send, sharing `/story` with StoryComments
 */
export function GuestDialog({ close, isDay = false }: { close: () => void; isDay?: boolean }) {
  const { lang, t } = useLang();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const sigDialogRef = useRef<HTMLDialogElement>(null);
  const editorRef = useRef<HTMLTextAreaElement>(null);

  const [mobileTab, setMobileTab] = useState<"read" | "write">("read");
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [list, setList] = useState<GetCommentResponse>();
  const [loadFailed, setLoadFailed] = useState(false);

  const [message, setMessage] = useState("");
  const [strokes, setStrokes] = useState<DoodleStroke[]>([]);
  const [reply, setReply] = useState<{ item: WalineComment; root: string | number }>();

  const [nick, setNick] = useState("");
  const [contact, setContact] = useState("");
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const [sent, setSent] = useState<"approved" | "waiting">();

  useEffect(() => {
    const el = dialogRef.current;
    if (el && !el.open) el.showModal();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setLoadFailed(false);
    getComment({ serverURL, path, lang, page, pageSize: 20, sortBy: "insertedAt_desc", signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setList(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadFailed(true);
      });
    return () => controller.abort();
  }, [lang, page, refresh]);

  const hasContent = Boolean(message.trim() || strokes.length > 0);

  function openSignature() {
    if (!hasContent || sending || sigDialogRef.current?.open) return;
    setFailed(false);
    sigDialogRef.current?.showModal();
  }

  async function send() {
    if (sending || !nick.trim() || !hasContent) return;
    setSending(true);
    setFailed(false);
    try {
      const encoded = encodeGuestEntry(message, strokes);
      const result = await addComment({
        serverURL,
        lang,
        comment: {
          url: path,
          comment: encoded,
          nick: nick.trim(),
          ua: navigator.userAgent,
          // Waline strips mail from public responses. Never put contact details in link or comment.
          mail: contact.trim() || undefined,
          ...(reply && { pid: reply.item.objectId, rid: reply.root, at: reply.item.nick }),
        },
      });
      if (result.errno || !result.data?.objectId) throw new Error();
      sigDialogRef.current?.close();
      const status = submissionStatus(result.data);
      setSent(status);
      setContact("");
      setMessage("");
      setStrokes([]);
      if (!reply) setPage(1);
      setReply(undefined);
      setMobileTab(status === "waiting" ? "write" : "read");
      setRefresh((v) => v + 1);
    } catch {
      setFailed(true);
    } finally {
      setSending(false);
    }
  }

  const listItems = Array.isArray(list?.data) ? list.data : [];
  const totalCount = list?.count ?? listItems.length;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="guest-notebook-title"
      onClose={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) dialogRef.current?.close();
      }}
      className={
        "m-auto max-h-[88dvh] w-[calc(100%-24px)] max-w-[920px] overflow-visible rounded-[22px] bg-transparent p-0 backdrop:backdrop-blur-sm " +
        (isDay ? "backdrop:bg-[#221910]/45" : "backdrop:bg-[#080510]/70")
      }
    >
      {/* Indigo Japanese linen hardcover shell matching the 3D Blender notebook */}
      <div className="relative rounded-[22px] border-2 border-[#1b2f40] bg-[#264056] p-2 shadow-2xl sm:p-3">
        {/* Decorative vermilion ribbon bookmark peeking from top-right edge */}
        <span
          aria-hidden
          className="pointer-events-none absolute -top-2 right-14 hidden h-6 w-3.5 rounded-t-sm bg-[#c43e2b] shadow sm:block"
        />

        {/* Mobile page tabs (大家写的 / 我来写画) */}
        <div className="mb-2 flex items-center justify-between gap-2 px-1 md:hidden">
          <div role="tablist" className="inline-flex rounded-full bg-[#1a2e3f] p-0.5 text-xs">
            <button
              type="button"
              role="tab"
              aria-selected={mobileTab === "read"}
              onClick={() => setMobileTab("read")}
              className={
                "rounded-full px-3.5 py-1.5 font-medium transition-colors " +
                (mobileTab === "read" ? "bg-[#faf4e6] text-[#24160d]" : "text-[#d5e0e8]")
              }
            >
              {t({ zh: "大家写的", en: "Notes" })}
              {totalCount > 0 ? ` (${totalCount})` : ""}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mobileTab === "write"}
              onClick={() => setMobileTab("write")}
              className={
                "rounded-full px-3.5 py-1.5 font-medium transition-colors " +
                (mobileTab === "write" ? "bg-[#faf4e6] text-[#24160d]" : "text-[#d5e0e8]")
              }
            >
              {t({ zh: "写一页 · 涂鸦", en: "Write & Draw" })}
            </button>
          </div>
          <button
            type="button"
            aria-label={t({ zh: "关闭留言本", en: "Close guestbook" })}
            onClick={() => dialogRef.current?.close()}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-xl leading-none text-[#faf4e6] hover:bg-white/20"
          >
            ×
          </button>
        </div>

        {/* Open cream washi two-page spread */}
        <div className="relative grid max-h-[78dvh] overflow-hidden rounded-[14px] border border-[#d6c6a8] bg-[#faf4e6] text-[#261a12] md:grid-cols-2">
          {/* Center stitched spine crease shadow (desktop spread only) */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-0 left-1/2 z-10 hidden w-8 -translate-x-1/2 md:block"
            style={{
              background:
                "linear-gradient(90deg, rgba(84,56,28,0) 0%, rgba(84,56,28,0.11) 46%, rgba(44,28,14,0.18) 50%, rgba(84,56,28,0.09) 55%, rgba(84,56,28,0) 100%)",
            }}
          />

          {/* LEFT PAGE: All visitors' previous notes & sketches */}
          <section
            aria-labelledby="guest-notebook-title"
            className={
              "flex max-h-[76dvh] flex-col overflow-y-auto overscroll-contain px-5 py-5 sm:px-7 sm:py-6 " +
              (mobileTab === "read" ? "block" : "hidden md:flex")
            }
          >
            <div className="flex items-baseline justify-between border-b border-[#dfd2bc] pb-3">
              <div className="flex items-baseline gap-2.5">
                <h2 id="guest-notebook-title" className="font-serif-zh text-[22px] font-semibold text-[#24150c]">
                  {t({ zh: "留言本", en: "Guestbook" })}
                </h2>
                {totalCount > 0 && (
                  <span className="font-mono-ui text-xs text-[#877560]">
                    {t({ zh: `共 ${totalCount} 页`, en: `${totalCount} notes` })}
                  </span>
                )}
              </div>
              <span
                aria-hidden
                className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-[#c13b2a]/70 text-[11px] font-semibold text-[#c13b2a]"
              >
                言
              </span>
            </div>

            {loadFailed && (
              <button
                type="button"
                className="mt-4 self-start text-sm font-medium text-[#b54527] underline"
                onClick={() => setRefresh((x) => x + 1)}
              >
                {t({ zh: "留言加载失败，点击重试", en: "Couldn’t load notes. Retry" })}
              </button>
            )}

            {!list && !loadFailed && (
              <p className="mt-6 text-sm text-[#8a7965]">{t({ zh: "翻开本子中…", en: "Opening pages…" })}</p>
            )}

            {list && listItems.length === 0 && (
              <p className="mt-6 text-sm text-[#8a7965]">
                {t({ zh: "本子还是空的，在右边写下第一页吧。", en: "First blank page—leave the first note on the right." })}
              </p>
            )}

            <div className="divide-y divide-[#e4d7be]">
              {listItems.map((root) => (
                <article key={root.objectId} className="py-4">
                  {[root, ...root.children].map((item) => {
                    const parsed = parseGuestEntry(extractPlainText(item.comment));
                    const mention =
                      "reply_user" in item && item.reply_user && item.pid !== root.objectId
                        ? "@" + item.reply_user.nick + " "
                        : "";
                    return (
                      <div
                        key={item.objectId}
                        className={item === root ? "" : "ml-3.5 mt-3 border-l-2 border-[#d4a36a]/55 pl-3.5"}
                      >
                        <div className="flex flex-wrap items-center gap-x-2.5 text-xs">
                          <strong className="break-all text-[14px] font-semibold text-[#2c1a0e]">{item.nick}</strong>
                          <time className="text-[#8a7965]">
                            {new Date(item.time).toLocaleDateString(lang === "zh" ? "zh-CN" : "en")}
                          </time>
                          <div className="ml-auto flex items-center gap-1">
                            <NotebookLike item={item} />
                            <button
                              type="button"
                              className="px-1.5 py-0.5 text-xs text-[#6f5d4b] hover:text-[#24150c]"
                              onClick={() => {
                                setReply({ item, root: root.objectId });
                                setSent(undefined);
                                setMobileTab("write");
                                window.setTimeout(() => editorRef.current?.focus(), 60);
                              }}
                            >
                              {t({ zh: "回复", en: "Reply" })}
                            </button>
                          </div>
                        </div>
                        {(mention || parsed.text) && (
                          <p className="mt-1.5 whitespace-pre-wrap break-words text-[14.5px] leading-[1.7] text-[#35261b]">
                            {mention}
                            {parsed.text}
                          </p>
                        )}
                        <DoodleRender
                          strokes={parsed.strokes}
                          label={t({ zh: `${item.nick}的涂鸦`, en: `${item.nick}'s sketch` })}
                        />
                      </div>
                    );
                  })}
                </article>
              ))}
            </div>

            {list && list.totalPages > 1 && (
              <div className="mt-auto flex items-center justify-between border-t border-[#dfd2bc] pt-3 text-xs font-medium text-[#7b5834]">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                  className="disabled:opacity-40"
                >
                  {t({ zh: "← 上一页", en: "← Prev" })}
                </button>
                <span className="font-mono-ui">
                  {list.page} / {list.totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= list.totalPages}
                  onClick={() => setPage(page + 1)}
                  className="disabled:opacity-40"
                >
                  {t({ zh: "下一页 →", en: "Next →" })}
                </button>
              </div>
            )}
          </section>

          {/* RIGHT PAGE: Write text & sketch a doodle */}
          <section
            aria-label={t({ zh: "写留言和涂鸦", en: "Write and sketch" })}
            className={
              "flex max-h-[76dvh] flex-col overflow-y-auto overscroll-contain bg-[#f7f0e0]/70 px-5 py-5 sm:px-7 sm:py-6 md:border-l md:border-[#dfd2bc]/70 " +
              (mobileTab === "write" ? "block" : "hidden md:flex")
            }
          >
            <div className="flex items-center justify-between border-b border-[#dfd2bc] pb-3">
              <span className="font-serif-zh text-[17px] font-semibold text-[#2c1a0e]">
                {t({ zh: "写一页新笔记", en: "Add a page" })}
              </span>
              <button
                type="button"
                aria-label={t({ zh: "关闭留言本", en: "Close guestbook" })}
                onClick={() => dialogRef.current?.close()}
                className="hidden h-8 w-8 items-center justify-center rounded-full text-xl leading-none text-[#6e5c49] transition-colors hover:bg-[#e8dcc5] hover:text-[#24150c] md:flex"
              >
                ×
              </button>
            </div>

            {reply && (
              <button
                type="button"
                className="mt-3 self-start rounded-full border border-[#d4a36a]/60 bg-[#fff8ea] px-3 py-1 text-xs font-medium text-[#8a4d1e]"
                onClick={() => setReply(undefined)}
              >
                {t({ zh: "回复", en: "Reply to" })} {reply.item.nick} ×
              </button>
            )}

            <textarea
              ref={editorRef}
              aria-label={t({ zh: "留言内容", en: "Note text" })}
              rows={3}
              maxLength={1000}
              placeholder={t({ zh: "想对我说点什么？（也可以只在下面画画）", en: "Write a note… (or just sketch below)" })}
              className="mt-3 block w-full shrink-0 resize-none rounded-xl border border-[#dfd2bc] bg-[#fffdf7]/85 px-3.5 py-2.5 text-[15px] leading-6 text-[#261a12] placeholder:text-[#9c8c78] focus:border-[#284359] focus:outline-none"
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                setSent(undefined);
              }}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  openSignature();
                }
              }}
            />

            <SketchPad
              strokes={strokes}
              onChange={(next) => {
                setStrokes(next);
                setSent(undefined);
              }}
              disabled={sending}
            />

            <div className="mt-4 flex items-center justify-between gap-3 pt-1">
              <span role="status" className="text-xs text-[#7d6c58]">
                {sent
                  ? sent === "waiting"
                    ? t(waitingMessage)
                    : t({ zh: "已写进本子", en: "Added to guestbook" })
                  : strokes.length >= MAX_DOODLE_STROKES
                    ? t({
                        zh: `已画满 ${MAX_DOODLE_STROKES} 笔（可撤销或清空）`,
                        en: `${MAX_DOODLE_STROKES}-stroke limit reached (undo or clear)`,
                      })
                    : strokes.length > 0
                      ? t({ zh: `${message.length} 字 · ${strokes.length} 笔涂鸦`, en: `${message.length} chars · ${strokes.length} strokes` })
                      : `${message.length} / 1000`}
              </span>
              <button
                type="button"
                disabled={!hasContent || sending}
                onClick={openSignature}
                className="rounded-full bg-[#284359] px-5 py-2 text-sm font-medium text-[#faf4e6] transition-colors hover:bg-[#1e3446] disabled:opacity-45"
              >
                {t({ zh: "发送", en: "Send" })}
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* Signature confirmation modal (required name + optional private contact) */}
      <dialog
        ref={sigDialogRef}
        aria-labelledby="notebook-signature-title"
        onCancel={(e) => {
          if (sending) e.preventDefault();
        }}
        className="m-auto max-h-[90dvh] w-[calc(100%-32px)] max-w-[500px] overflow-y-auto rounded-3xl border border-[#d6c6a8] bg-[#faf4e6] p-6 text-[#261a12] shadow-2xl backdrop:bg-[#080510]/65 backdrop:backdrop-blur-sm sm:p-7"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
        >
          <h3 id="notebook-signature-title" className="font-serif-zh text-[21px] font-semibold text-[#24150c]">
            {t({ zh: "给这一页署个名", en: "Sign your page" })}
          </h3>
          <div className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
            <label className="text-[#4a3a2c]">
              {t({ zh: "你怎么称呼", en: "Your name" })} <span className="text-[#c13b2a]">*</span>
              <input
                className="mt-1.5 w-full rounded-xl border border-[#d6c6a8] bg-[#fffdf7] px-3 py-2.5 text-base text-[#24150c] placeholder:text-[#a2937f] focus:border-[#284359] focus:outline-none"
                required
                pattern=".*\S.*"
                maxLength={50}
                autoComplete="nickname"
                placeholder={t({ zh: "昵称就好", en: "Nickname" })}
                value={nick}
                disabled={sending}
                onChange={(e) => setNick(e.target.value)}
              />
            </label>
            <label className="text-[#4a3a2c]">
              {t({ zh: "联系方式（选填）", en: "Contact (optional)" })}
              <input
                className="mt-1.5 w-full rounded-xl border border-[#d6c6a8] bg-[#fffdf7] px-3 py-2.5 text-base text-[#24150c] placeholder:text-[#a2937f] focus:border-[#284359] focus:outline-none"
                maxLength={150}
                autoComplete="off"
                placeholder={t({ zh: "微信号或邮箱", en: "WeChat ID or email" })}
                value={contact}
                disabled={sending}
                onChange={(e) => setContact(e.target.value)}
              />
            </label>
          </div>
          <p className="mt-3.5 text-[13px] leading-6 text-[#786855]">
            {t({
              zh: "署名和留言会公开，联系方式只有我能看到。",
              en: "Your name and note will be public. Only I can see your contact details.",
            })}
          </p>
          {failed && (
            <p role="alert" className="mt-2.5 text-sm text-[#c13b2a]">
              {t({ zh: "发送失败，内容已保留，请稍后重试。", en: "Couldn’t send. Your draft is still here. Try again later." })}
            </p>
          )}
          <div className="mt-5 flex justify-end gap-3">
            <button
              type="button"
              className="px-3 py-2 text-sm text-[#6b5a47] hover:text-[#24150c]"
              disabled={sending}
              onClick={() => sigDialogRef.current?.close()}
            >
              {t({ zh: "取消", en: "Cancel" })}
            </button>
            <button
              type="submit"
              disabled={sending || !nick.trim()}
              className="rounded-full bg-[#284359] px-5 py-2 text-sm font-medium text-[#faf4e6] hover:bg-[#1e3446] disabled:opacity-45"
            >
              {sending ? t({ zh: "发送中…", en: "Sending…" }) : t({ zh: "确认发送", en: "Confirm and send" })}
            </button>
          </div>
        </form>
      </dialog>
    </dialog>
  );
}
