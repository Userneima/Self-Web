"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import StoryComments from "@/components/StoryComments";
import {
  Component,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ACCESSORY_SCENES,
  FLOATING_MEMORIES,
  PROLOGUE_RANGE,
  CHAPTER_ACTS,
  STORY_CUTS,
  actIndexAt,
  scenePFromScroll,
  scrollFromSceneP,
  TRACK_CAPTIONS,
  TRACK_SVH,
} from "@/components/story3d/config";
import { useSceneFocus } from "@/components/story3d/useSceneFocus";
import {
  applyPlainTextToRuns,
  clearLocalDraft,
  countDraftChanges,
  extractFootnotes,
  loadLocalDraft,
  runsToPlainText,
  saveLocalDraft,
  type AccessoryDraftItem,
  type ChapterDraft,
  type FloatingMemoryDraft,
  type StoryCopyDraft,
  type StoryLangDraft,
} from "@/components/story3d/storyEditor";
import {
  storyMeta,
  storySections,
  type StoryAccessory,
  type StoryRun,
  type StorySceneId,
  type StorySection,
} from "@/content/story";
import { SoundToggle } from "@/lib/audio";
import { copyText } from "@/lib/clipboard";
import { LangToggle, useLang, usePageTitle } from "@/lib/lang";
import { useReducedMotion } from "@/lib/reducedMotion";

const StreetScene = dynamic(() => import("@/components/story3d/StreetScene"), { ssr: false });

type FootnotePos = { left: number; top: number };

type ReaderTarget =
  | { kind: "chapter"; sectionId: StorySceneId }
  | { kind: "accessory"; sectionId: StorySceneId; accessoryId: string }
  | null;

type SaveStatus =
  | { state: "idle"; message: string }
  | { state: "saving"; message: string }
  | { state: "saved"; message: string }
  | { state: "error"; message: string };

class StorySceneBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

function isHoverDevice() {
  return typeof window !== "undefined" && window.matchMedia("(hover: hover)").matches;
}

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(t: number) {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

type CaptionWindow = {
  fadeIn: [number, number];
  dwell: [number, number];
  fadeOut: [number, number];
};

function computeCaptionVisual(win: CaptionWindow, p: number) {
  const [inStart, inEnd] = win.fadeIn;
  const [dwellStart, dwellEnd] = win.dwell;
  const [outStart, outEnd] = win.fadeOut;

  if (p < inStart || p > outEnd) {
    return { opacity: 0, y: p < inStart ? 14 : -10, blur: 6 };
  }
  if (p >= dwellStart && p <= dwellEnd) {
    return { opacity: 1, y: 0, blur: 0 };
  }
  if (p < dwellStart) {
    const e = smoothstep((p - inStart) / Math.max(0.0001, inEnd - inStart));
    return {
      opacity: e,
      y: lerp(14, 0, e),
      blur: lerp(6, 0, e),
    };
  }
  const e = smoothstep((p - outStart) / Math.max(0.0001, outEnd - outStart));
  return {
    opacity: 1 - e,
    y: lerp(0, -10, e),
    blur: lerp(0, 8, e),
  };
}

const CHARM_TILTS = ["-rotate-[1.4deg]", "rotate-[1.2deg]", "rotate-[0.9deg]", "-rotate-[1.2deg]"];

function baseAccessoryToDraft(acc: StoryAccessory, lang: "zh" | "en"): AccessoryDraftItem {
  const notes: Record<string, string> = {};
  for (const p of acc.paragraphs) {
    for (const fn of extractFootnotes(p[lang])) {
      notes[fn.text] = fn.note;
    }
  }
  return {
    id: acc.id,
    tag: acc.tag[lang],
    label: acc.label[lang],
    title: acc.title[lang],
    paragraphs: acc.paragraphs.map((p) => runsToPlainText(p[lang])),
    notes: Object.keys(notes).length > 0 ? notes : undefined,
  };
}

function buildResolvedAccessoryParagraphs(
  baseAcc: StoryAccessory | undefined,
  draftItem: AccessoryDraftItem,
  lang: "zh" | "en",
): StoryRun[][] {
  return draftItem.paragraphs.map((text, idx) => {
    const origRuns = baseAcc?.paragraphs[idx]?.[lang] ?? [];
    return applyPlainTextToRuns(origRuns, text, draftItem.notes);
  });
}

export default function Story() {
  const { lang, t } = useLang();
  const reduce = useReducedMotion();

  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [sceneFailed, setSceneFailed] = useState(false);

  const [hoverId, setHoverId] = useState<string | null>(null);
  const [pinnedId, setPinnedId] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [pos, setPos] = useState<FootnotePos | null>(null);

  const [activeChapter, setActiveChapter] = useState<StorySceneId>("childhood");
  const [readerTarget, setReaderTarget] = useState<ReaderTarget>(null);
  const readerPanelRef = useRef<HTMLDivElement | null>(null);

  // Localhost-only in-page copy editing state
  const [isLocalhost, setIsLocalhost] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [draft, setDraft] = useState<StoryCopyDraft>({});
  const [saveStatus, setSaveStatus] = useState<SaveStatus>({ state: "idle", message: "" });
  const [copiedDraft, setCopiedDraft] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const closeTimer = useRef<number | null>(null);
  const wasPointerDown = useRef(false);
  const triggerRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const tooltipRef = useRef<HTMLDivElement | null>(null);

  // Refs for cinema scroll track & inertial 60fps interpolation without React re-renders
  const trackRef = useRef<HTMLDivElement | null>(null);
  const timelineRef = useRef<HTMLElement | null>(null);
  const sectionRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const targetProgressRef = useRef(0);
  const smoothProgressRef = useRef(0);
  const progressRef = useRef(0);
  const timelineTargetRef = useRef(0);
  const timelineSmoothRef = useRef(0);
  const timelineProgressRef = useRef(0);

  const introRef = useRef<HTMLDivElement | null>(null);
  const cueRef = useRef<HTMLDivElement | null>(null);
  const curtainRef = useRef<HTMLDivElement | null>(null);
  const scrimRef = useRef<HTMLDivElement | null>(null);
  const captionRefs = useRef<(HTMLDivElement | null)[]>([]);
  const floatingRefs = useRef<(HTMLDivElement | null)[]>([]);
  const dotRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Act 01 side stories open on demand from the childhood charm cards
  const focusActiveRef = useRef(false);
  const resyncRef = useRef<(() => void) | null>(null);
  const focusCurtainRef = useRef<HTMLDivElement | null>(null);
  const sceneFocus = useSceneFocus({
    progressRef,
    focusActiveRef,
    resyncRef,
    curtainRef: focusCurtainRef,
  });

  usePageTitle({ zh: "我的故事 · 王愉超", en: "My story · Wang Yuchao" });

  useEffect(() => {
    setWebgl(hasWebGL());

    const host = window.location.hostname;
    const local = host === "127.0.0.1" || host === "localhost";
    setIsLocalhost(local);
    if (local) {
      if (new URLSearchParams(window.location.search).get("edit") === "1") {
        setEditMode(true);
      }
      void loadLocalDraft().then((loaded) => {
        if (loaded) setDraft(loaded);
      });
    }
  }, []);

  const is3D = webgl === true && !reduce && !sceneFailed;
  const { focus: sceneFocusState, reset: resetSceneFocus } = sceneFocus;
  useEffect(() => {
    if (!is3D && sceneFocusState) resetSceneFocus();
  }, [is3D, sceneFocusState, resetSceneFocus]);
  const openId = pinnedId ?? hoverId ?? focusId;
  const activeEditMode = isLocalhost && editMode;
  const langDraft = draft[lang];

  const updateLangDraft = useCallback(
    (updater: (prev: StoryLangDraft) => StoryLangDraft) => {
      setDraft((cur) => {
        const nextLang = updater(cur[lang] ?? {});
        return { ...cur, [lang]: nextLang };
      });
      setConfirmReset(false);
    },
    [lang],
  );

  // Resolved localized content combining static TS copy and any local draft edits
  const resolvedMeta = useMemo(() => {
    const baseTitle = storyMeta.title[lang];
    const baseLead = storyMeta.lead[lang];
    return {
      title: langDraft?.meta?.title ?? baseTitle,
      leadPlain: langDraft?.meta?.lead ?? runsToPlainText(baseLead),
      leadRuns:
        langDraft?.meta?.lead !== undefined || langDraft?.meta?.notes
          ? applyPlainTextToRuns(
              baseLead,
              langDraft?.meta?.lead ?? runsToPlainText(baseLead),
              langDraft?.meta?.notes,
            )
          : baseLead,
    };
  }, [lang, langDraft]);

  const resolvedMemories = useMemo(() => {
    return FLOATING_MEMORIES.map((mem) => {
      const ov: FloatingMemoryDraft | undefined = langDraft?.floatingMemories?.[mem.id];
      const baseBodyRuns = mem.body[lang];
      const bodyPlain = ov?.body ?? runsToPlainText(baseBodyRuns);
      return {
        ...mem,
        stampText: ov?.stamp ?? mem.stamp[lang],
        titleText: ov?.title ?? mem.title[lang],
        bodyPlain,
        bodyRuns:
          ov?.body !== undefined || ov?.notes
            ? applyPlainTextToRuns(baseBodyRuns, bodyPlain, ov?.notes)
            : baseBodyRuns,
      };
    });
  }, [lang, langDraft]);

  const resolvedSections = useMemo(() => {
    return storySections.map((sec: StorySection) => {
      const ov: ChapterDraft | undefined = langDraft?.chapters?.[sec.id];
      const yearText = ov?.year ?? sec.year[lang];
      const titleText = ov?.title ?? sec.title[lang];
      const baseParagraphs = sec.paragraphs.map((p) => p[lang]);
      const editedParagraphStrings =
        ov?.paragraphs ?? baseParagraphs.map((runs) => runsToPlainText(runs));
      const paragraphsRuns = editedParagraphStrings.map((text, idx) =>
        applyPlainTextToRuns(baseParagraphs[idx] ?? [], text, ov?.notes),
      );

      const baseAccs = sec.accessories ?? [];
      const draftAccList = langDraft?.accessories?.[sec.id];
      const baseById = new Map(baseAccs.map((a) => [a.id, a]));
      const resolvedAccessories: {
        id: string;
        tagText: string;
        labelText: string;
        titleText: string;
        paragraphsPlain: string[];
        paragraphsRuns: StoryRun[][];
        notes?: Record<string, string>;
        isCustom?: boolean;
      }[] = [];

      if (draftAccList && draftAccList.length > 0) {
        const seen = new Set<string>();
        for (const item of draftAccList) {
          seen.add(item.id);
          if (item.deleted) continue;
          const baseMatch = baseById.get(item.id);
          resolvedAccessories.push({
            id: item.id,
            tagText: item.tag,
            labelText: item.label,
            titleText: item.title,
            paragraphsPlain: item.paragraphs,
            paragraphsRuns: buildResolvedAccessoryParagraphs(baseMatch, item, lang),
            notes: item.notes,
            isCustom: item.isCustom,
          });
        }
        for (const baseAcc of baseAccs) {
          if (seen.has(baseAcc.id)) continue;
          const d = baseAccessoryToDraft(baseAcc, lang);
          resolvedAccessories.push({
            id: d.id,
            tagText: d.tag,
            labelText: d.label,
            titleText: d.title,
            paragraphsPlain: d.paragraphs,
            paragraphsRuns: baseAcc.paragraphs.map((p) => p[lang]),
            notes: d.notes,
          });
        }
      } else {
        for (const baseAcc of baseAccs) {
          const d = baseAccessoryToDraft(baseAcc, lang);
          resolvedAccessories.push({
            id: d.id,
            tagText: d.tag,
            labelText: d.label,
            titleText: d.title,
            paragraphsPlain: d.paragraphs,
            paragraphsRuns: baseAcc.paragraphs.map((p) => p[lang]),
            notes: d.notes,
          });
        }
      }

      return {
        id: sec.id,
        shortLabel: sec.shortLabel[lang],
        yearText,
        titleText,
        paragraphsPlain: editedParagraphStrings,
        paragraphsRuns,
        baseParagraphs,
        notes: ov?.notes,
        accessories: resolvedAccessories,
        baseAccessories: baseAccs,
      };
    });
  }, [lang, langDraft]);

  const sectionById = useMemo(() => {
    const m = new Map<StorySceneId, (typeof resolvedSections)[number]>();
    for (const s of resolvedSections) m.set(s.id, s);
    return m;
  }, [resolvedSections]);

  // Build lookup map from currently resolved runs so hover/tap footnotes stay live during editing
  const noteById = useMemo(() => {
    const map = new Map<string, string>();
    resolvedMeta.leadRuns.forEach((run, i) => {
      if (typeof run !== "string" && "note" in run) {
        map.set(`lead-${i}`, run.note);
      }
    });
    resolvedMemories.forEach((mem) => {
      mem.bodyRuns.forEach((run, rIdx) => {
        if (typeof run !== "string" && "note" in run) {
          map.set(`float-${mem.id}-${rIdx}`, run.note);
        }
      });
    });
    resolvedSections.forEach((sec) => {
      sec.paragraphsRuns.forEach((runs, pIdx) => {
        runs.forEach((run, rIdx) => {
          if (typeof run !== "string" && "note" in run) {
            map.set(`${sec.id}-${pIdx}-${rIdx}`, run.note);
          }
        });
      });
      sec.accessories.forEach((acc) => {
        acc.paragraphsRuns.forEach((runs, pIdx) => {
          runs.forEach((run, rIdx) => {
            if (typeof run !== "string" && "note" in run) {
              map.set(`acc-${sec.id}-${acc.id}-${pIdx}-${rIdx}`, run.note);
            }
          });
        });
      });
    });
    return map;
  }, [resolvedMeta, resolvedMemories, resolvedSections]);

  const activeNote = openId ? noteById.get(openId) ?? null : null;

  const clearTimer = useCallback(() => {
    if (closeTimer.current !== null) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  }, []);

  const closeAll = useCallback(() => {
    clearTimer();
    setHoverId(null);
    setPinnedId(null);
    setFocusId(null);
  }, [clearTimer]);

  const scheduleHoverClose = useCallback(() => {
    clearTimer();
    closeTimer.current = window.setTimeout(() => {
      setHoverId(null);
    }, 120);
  }, [clearTimer]);

  useEffect(() => () => clearTimer(), [clearTimer]);

  useEffect(() => {
    closeAll();
  }, [lang, readerTarget, activeEditMode, closeAll]);

  useEffect(() => {
    if (!openId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeAll();
    };
    const onPointerDownDoc = (e: PointerEvent) => {
      const target = e.target as Element | null;
      if (
        target?.closest("[data-footnote-trigger]") ||
        target?.closest("[data-footnote-tooltip]")
      ) {
        return;
      }
      closeAll();
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDownDoc);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDownDoc);
    };
  }, [openId, closeAll]);

  // Moving to another chapter or story inside the open reader starts it from the top.
  useEffect(() => {
    if (readerPanelRef.current) readerPanelRef.current.scrollTop = 0;
  }, [readerTarget]);

  // Lock background scroll & close Floating Reader Modal on Escape
  useEffect(() => {
    if (!readerTarget) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !pinnedId) {
        setReaderTarget(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [readerTarget, pinnedId]);

  const { focus: activeSceneFocus, close: closeSceneFocus } = sceneFocus;
  useEffect(() => {
    if (!activeSceneFocus || readerTarget) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") void closeSceneFocus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeSceneFocus, readerTarget, closeSceneFocus]);

  const handleSaveDraft = useCallback(async () => {
    setSaveStatus({
      state: "saving",
      message: t({ zh: "保存中…", en: "Saving…" }),
    });
    try {
      const res = await saveLocalDraft(draft);
      setSaveStatus({
        state: "saved",
        message: res.savedToDisk
          ? t({ zh: "已保存到本地草稿", en: "Saved to local draft" })
          : t({ zh: "已暂存到浏览器本地", en: "Saved to browser storage" }),
      });
    } catch {
      setSaveStatus({
        state: "error",
        message: t({ zh: "保存失败，请重试", en: "Save failed, retry" }),
      });
    }
  }, [draft, t]);

  const handleResetDraft = useCallback(async () => {
    await clearLocalDraft();
    setDraft({});
    setConfirmReset(false);
    setSaveStatus({
      state: "saved",
      message: t({ zh: "已还原默认文案", en: "Restored default copy" }),
    });
  }, [t]);

  // Cmd/Ctrl + S shortcut when editing on localhost
  useEffect(() => {
    if (!activeEditMode) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void handleSaveDraft();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeEditMode, handleSaveDraft]);

  const updatePosition = useCallback(() => {
    if (!openId) {
      setPos(null);
      return;
    }
    const triggerEl = triggerRefs.current[openId];
    const tipEl = tooltipRef.current;
    if (!triggerEl || !tipEl) return;

    const rect = triggerEl.getBoundingClientRect();
    if (rect.bottom < 56 || rect.top > window.innerHeight - 16) {
      closeAll();
      return;
    }

    const tipRect = tipEl.getBoundingClientRect();
    const minLeft = 16;
    const maxLeft = Math.max(minLeft, window.innerWidth - tipRect.width - 16);
    const centeredLeft = rect.left + rect.width / 2 - tipRect.width / 2;
    const left = Math.min(maxLeft, Math.max(minLeft, centeredLeft));

    let top = rect.top - tipRect.height - 10;
    if (top < 68) {
      top = Math.min(window.innerHeight - tipRect.height - 12, rect.bottom + 10);
    }

    setPos({ left, top });
  }, [openId, closeAll]);

  useLayoutEffect(() => {
    if (!openId || !activeNote) {
      setPos(null);
      return;
    }
    updatePosition();
    window.addEventListener("scroll", updatePosition, { passive: true });
    window.addEventListener("resize", updatePosition, { passive: true });
    return () => {
      window.removeEventListener("scroll", updatePosition);
      window.removeEventListener("resize", updatePosition);
    };
  }, [openId, activeNote, updatePosition]);

  const applyCinemaOverlays = useCallback((p: number) => {
    const tlTop = timelineRef.current?.getBoundingClientRect().top ?? 9999;

    // Prologue title & lead dissolve cleanly with soft blur
    if (introRef.current) {
      const introFade = smoothstep(
        1 - (p - PROLOGUE_RANGE.fadeOutStart) / (PROLOGUE_RANGE.fadeOutEnd - PROLOGUE_RANGE.fadeOutStart),
      );
      const introOpacity =
        p <= PROLOGUE_RANGE.fadeOutStart ? 1 : p >= PROLOGUE_RANGE.fadeOutEnd ? 0 : introFade;
      const introBlur = (1 - introOpacity) * 8;
      introRef.current.style.opacity = introOpacity.toFixed(3);
      introRef.current.style.transform = `translate3d(0, ${(-p * 140).toFixed(1)}px, 0)`;
      introRef.current.style.filter = introBlur > 0.1 ? `blur(${introBlur.toFixed(2)}px)` : "none";
      introRef.current.style.pointerEvents = introOpacity > 0.25 ? "auto" : "none";
    }

    // Subtle bottom bar cue fades out once user begins scrolling
    if (cueRef.current) {
      const cueOpacity = clamp(1 - p / PROLOGUE_RANGE.fadeOutEnd, 0, 1);
      cueRef.current.style.opacity = cueOpacity.toFixed(3);
      cueRef.current.style.visibility = cueOpacity > 0.1 ? "visible" : "hidden";
    }

    // Smooth dark cinema cut curtain between independent rooms
    if (curtainRef.current) {
      let maxCut = 0;
      let cutColor = "#090812";
      for (const cut of STORY_CUTS) {
        const dist = Math.abs(p - cut.center);
        if (dist < cut.halfWidth) {
          const bell = smoothstep(1 - dist / cut.halfWidth) * 0.96;
          if (bell > maxCut) {
            maxCut = bell;
            cutColor = cut.color;
          }
        }
      }
      curtainRef.current.style.backgroundColor = cutColor;
      curtainRef.current.style.opacity = maxCut.toFixed(3);
    }

    // Lower-left cinema captions, Act 01 floating memory stories & borderless scrim
    let maxCapOpacity = 0;
    CHAPTER_ACTS.forEach((act, idx) => {
      const el = captionRefs.current[idx];
      if (!el) return;
      const { opacity, ...vis } = computeCaptionVisual(act, p);
      if (opacity > maxCapOpacity) maxCapOpacity = opacity;
      el.style.opacity = opacity.toFixed(3);
      el.style.transform = `translate3d(0, ${vis.y.toFixed(1)}px, 0)`;
      el.style.filter = vis.blur > 0.1 ? `blur(${vis.blur.toFixed(2)}px)` : "none";
      el.style.pointerEvents = opacity > 0.35 ? "auto" : "none";
      // Hidden captions must not take keyboard focus.
      el.style.visibility = opacity > 0.02 ? "visible" : "hidden";
    });

    FLOATING_MEMORIES.forEach((mem, idx) => {
      const el = floatingRefs.current[idx];
      if (!el) return;
      const vis = computeCaptionVisual(mem, p);
      if (vis.opacity > maxCapOpacity) maxCapOpacity = vis.opacity;
      el.style.opacity = vis.opacity.toFixed(3);
      el.style.transform = `translate3d(0, ${vis.y.toFixed(1)}px, 0)`;
      el.style.filter = vis.blur > 0.1 ? `blur(${vis.blur.toFixed(2)}px)` : "none";
      el.style.pointerEvents = vis.opacity > 0.35 ? "auto" : "none";
      el.style.visibility = vis.opacity > 0.02 ? "visible" : "hidden";
    });

    if (scrimRef.current) {
      scrimRef.current.style.opacity = (maxCapOpacity * 0.92).toFixed(3);
    }

    // Right-edge cinema progress dots
    const activeActIdx = actIndexAt(p);
    dotRefs.current.forEach((btn, idx) => {
      if (!btn) return;
      const inTimeline = tlTop < window.innerHeight * 0.65;
      const active = inTimeline ? idx === CHAPTER_ACTS.length : idx === activeActIdx;
      btn.dataset.active = active ? "true" : "false";
    });
  }, []);

  const updateReadingHighlight = useCallback(() => {
    const probeY = window.innerHeight * 0.45;
    let currentId: StorySceneId = storySections[0].id;
    for (const sec of storySections) {
      const el = sectionRefs.current[sec.id];
      if (!el) continue;
      if (el.getBoundingClientRect().top <= probeY) {
        currentId = sec.id;
      }
    }
    setActiveChapter(currentId);
  }, []);

  // Inertial scroll loop: runs only while catching up to scroll target, then idles cleanly
  useEffect(() => {
    if (!is3D) {
      const onScrollFallback = () => updateReadingHighlight();
      updateReadingHighlight();
      window.addEventListener("scroll", onScrollFallback, { passive: true });
      return () => window.removeEventListener("scroll", onScrollFallback);
    }

    let rafId = 0;
    let lastTime = performance.now();

    const sampleScrollTarget = () => {
      const track = trackRef.current;
      if (!track) return 0;
      const rect = track.getBoundingClientRect();
      const maxScroll = Math.max(1, track.offsetHeight - window.innerHeight);
      const scrolled = clamp(-rect.top, 0, maxScroll);
      return clamp(scrolled / maxScroll, 0, 1);
    };

    const sampleTimelineTarget = () => {
      const tl = timelineRef.current;
      if (!tl) return 0;
      const rect = tl.getBoundingClientRect();
      return clamp(
        (window.innerHeight - rect.top) / Math.max(1, tl.offsetHeight + window.innerHeight * 0.25),
        0,
        1,
      );
    };

    const tick = (now: number) => {
      rafId = 0;
      if (focusActiveRef.current) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const target = sampleScrollTarget();
      const tlTarget = sampleTimelineTarget();
      targetProgressRef.current = target;
      timelineTargetRef.current = tlTarget;

      const diff = target - smoothProgressRef.current;
      const tlDiff = tlTarget - timelineSmoothRef.current;
      if (reduce || Math.abs(diff) < 0.0002) {
        smoothProgressRef.current = target;
      } else {
        smoothProgressRef.current += diff * (1 - Math.exp(-5.8 * dt));
      }
      if (reduce || Math.abs(tlDiff) < 0.0002) {
        timelineSmoothRef.current = tlTarget;
      } else {
        timelineSmoothRef.current += tlDiff * (1 - Math.exp(-5.8 * dt));
      }

      progressRef.current = scenePFromScroll(smoothProgressRef.current);
      timelineProgressRef.current = timelineSmoothRef.current;
      applyCinemaOverlays(progressRef.current);
      updateReadingHighlight();

      if (
        !reduce &&
        (Math.abs(targetProgressRef.current - smoothProgressRef.current) >= 0.0002 ||
          Math.abs(timelineTargetRef.current - timelineSmoothRef.current) >= 0.0002)
      ) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const scheduleTick = () => {
      if (!rafId) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const syncNow = () => {
      const initTarget = sampleScrollTarget();
      const initTlTarget = sampleTimelineTarget();
      targetProgressRef.current = initTarget;
      smoothProgressRef.current = initTarget;
      progressRef.current = scenePFromScroll(initTarget);
      timelineTargetRef.current = initTlTarget;
      timelineSmoothRef.current = initTlTarget;
      timelineProgressRef.current = initTlTarget;
      applyCinemaOverlays(progressRef.current);
      updateReadingHighlight();
    };
    syncNow();
    resyncRef.current = syncNow;

    window.addEventListener("scroll", scheduleTick, { passive: true });
    window.addEventListener("resize", scheduleTick, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      resyncRef.current = null;
      window.removeEventListener("scroll", scheduleTick);
      window.removeEventListener("resize", scheduleTick);
    };
  }, [is3D, reduce, applyCinemaOverlays, updateReadingHighlight]);

  // Stop-by-stop track (his call 2026-12-11): free scrolling left readers either between two
  // captions or flicked past a scene change in one frame. Inside the track, one wheel gesture,
  // swipe or arrow key moves exactly one stop (the prologue, every caption's fully shown span,
  // the track end), and the camera travels there in a fixed time whatever the input speed.
  // A scrollbar drag that stops between stops glides to the nearest one.
  const goToStopRef = useRef<((p: number) => void) | null>(null);
  const goToEndRef = useRef<(() => void) | null>(null);
  const overlayOpenRef = useRef(false);
  useEffect(() => {
    overlayOpenRef.current = readerTarget !== null || editMode;
  }, [readerTarget, editMode]);
  useEffect(() => {
    if (!is3D) return;
    const STEP_MS = 1400;
    const GESTURE_GAP_MS = 220;
    const SETTLE_MS = 200;
    const SWIPE_PX = 36;
    // The last chapter leads straight into the reading timeline below the track (its top is the
    // final stop), so the empty backdrop at the track's end is only passed through.
    const stopsP = [0, ...TRACK_CAPTIONS.map((c) => (c.dwell[0] + c.dwell[1]) / 2)].sort((a, b) => a - b);

    let anim = 0;
    let animating = false;
    let queued = 0; // A swipe or key that came during a glide runs once the glide lands.
    let atIdx: number | null = null; // The stop the last glide landed on, re-applied on resize.
    let wheelLock = false;
    let lastWheel = 0;
    let settleTimer = 0;
    let resizeTimer = 0;
    let lastScrolled = Number.NaN;
    let enteredFromBelow = false;
    let touch: { x: number; y: number; axis: "x" | "y" | null } | null = null;

    const geometry = () => {
      const track = trackRef.current;
      if (!track) return null;
      const maxScroll = Math.max(1, track.offsetHeight - window.innerHeight);
      const top = track.getBoundingClientRect().top + window.scrollY;
      const tl = timelineRef.current;
      const end = tl ? tl.getBoundingClientRect().top + window.scrollY - 24 - top : maxScroll;
      return { maxScroll, top, end: Math.max(maxScroll, end), scrolled: window.scrollY - top };
    };
    const stopTops = (g: { maxScroll: number; top: number; end: number }) => [
      ...stopsP.map((p) => g.top + scrollFromSceneP(p) * g.maxScroll),
      g.top + g.end,
    ];
    const nearestIdx = (tops: number[], y: number) => {
      let best = 0;
      tops.forEach((t, i) => {
        if (Math.abs(t - y) < Math.abs(tops[best] - y)) best = i;
      });
      return best;
    };
    const blocked = () => overlayOpenRef.current || focusActiveRef.current;
    // In the track and not at an edge the reader is leaving through (top going up, end going down).
    const owns = (dir: number) => {
      const g = geometry();
      if (!g || blocked()) return false;
      if (g.scrolled < -1 || g.scrolled > g.end + 1) return false;
      if (dir < 0 && g.scrolled <= 1) return false;
      if (dir > 0 && g.scrolled >= g.end - 1) return false;
      return true;
    };

    const glideToIdx = (idx: number, instant = false) => {
      const g = geometry();
      if (!g) return;
      const tops = stopTops(g);
      const target = Math.max(0, Math.min(tops.length - 1, idx));
      const y = tops[target];
      window.cancelAnimationFrame(anim);
      queued = 0;
      atIdx = target;
      const from = window.scrollY;
      if (reduce || instant || Math.abs(y - from) < 1) {
        window.scrollTo(0, y);
        animating = false;
        return;
      }
      animating = true;
      const t0 = performance.now();
      const frame = (now: number) => {
        // A reading overlay opened mid-glide keeps the scene where the reader opened it.
        if (blocked()) {
          animating = false;
          atIdx = null;
          return;
        }
        const t = Math.min(1, (now - t0) / STEP_MS);
        const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        window.scrollTo(0, from + (y - from) * e);
        if (t < 1) {
          anim = window.requestAnimationFrame(frame);
          return;
        }
        animating = false;
        const next = queued;
        queued = 0;
        if (next && owns(next)) step(next);
      };
      anim = window.requestAnimationFrame(frame);
    };

    const step = (dir: number) => {
      if (animating) {
        queued = dir;
        return;
      }
      const g = geometry();
      if (!g) return;
      const tops = stopTops(g);
      const y = window.scrollY;
      // From between two stops, the next stop in that direction; from a stop, its neighbour.
      let idx = nearestIdx(tops, y);
      if (Math.abs(tops[idx] - y) > 2 && Math.sign(tops[idx] - y) === dir) idx -= dir;
      glideToIdx(idx + dir);
    };

    // Chapter dots and the timeline links land on the same stops the stepper uses.
    goToStopRef.current = (p: number) => {
      let best = 0;
      stopsP.forEach((s, i) => {
        if (Math.abs(s - p) < Math.abs(stopsP[best] - p)) best = i;
      });
      glideToIdx(best);
    };
    goToEndRef.current = () => {
      // Skip both the document glide and the camera smoothing, so jumping to
      // text does not mount and download every room along the way.
      smoothProgressRef.current = 1;
      progressRef.current = scenePFromScroll(1);
      glideToIdx(stopsP.length, true);
    };

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX) || blocked()) return;
      const dir = Math.sign(e.deltaY);
      if (!dir) return;
      const now = performance.now();
      const newGesture = now - lastWheel > GESTURE_GAP_MS;
      lastWheel = now;
      if (newGesture) wheelLock = false;
      // Scrolling up out of the reading timeline: a big flick must not fly past the last chapter,
      // so the wheel stops at the timeline's start and the next gesture steps into the track.
      const g = geometry();
      if (g && dir < 0 && g.scrolled > g.end + 1) {
        const px = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * window.innerHeight : e.deltaY;
        if (g.scrolled + px >= g.end || wheelLock) return;
        e.preventDefault();
        wheelLock = true;
        glideToIdx(stopsP.length);
        return;
      }
      // The tail of the gesture that just moved a stop must not carry on past the track's edge.
      if (!owns(dir) && !(wheelLock && !newGesture)) return;
      e.preventDefault();
      // One gesture (a trackpad flick with its momentum tail, or a burst of wheel clicks) = one stop.
      if (wheelLock) return;
      wheelLock = true;
      step(dir);
    };
    const onTouchStart = (e: TouchEvent) => {
      touch = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, axis: null } : null;
      window.clearTimeout(settleTimer);
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!touch) return;
      const dx = e.touches[0].clientX - touch.x;
      const dy = touch.y - e.touches[0].clientY;
      // A mostly sideways swipe is not a page turn, even with some vertical drift.
      if (!touch.axis && Math.hypot(dx, dy) > 8) touch.axis = Math.abs(dy) >= Math.abs(dx) ? "y" : "x";
      if (touch.axis === "x") return;
      const dir = Math.sign(dy);
      if (dir && owns(dir)) e.preventDefault();
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (!touch) return;
      const t = touch;
      touch = null;
      if (e.type === "touchcancel" || t.axis !== "y") return;
      const dy = t.y - (e.changedTouches[0]?.clientY ?? t.y);
      const dir = Math.sign(dy);
      if (Math.abs(dy) < SWIPE_PX || !owns(dir)) return;
      step(dir);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.metaKey || e.ctrlKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      // Space on a focused button or link presses it; arrows still turn the page.
      const onControl = !!el && /^(BUTTON|A)$/.test(el.tagName);
      const space = e.key === " " && !onControl;
      const down = e.key === "ArrowDown" || e.key === "PageDown" || (space && !e.shiftKey);
      const up = e.key === "ArrowUp" || e.key === "PageUp" || (space && e.shiftKey);
      const dir = down ? 1 : up ? -1 : 0;
      if (!dir || !owns(dir)) return;
      e.preventDefault();
      // Holding a key down is one step, not a run through every chapter.
      if (!e.repeat) step(dir);
    };
    // Scrollbar drags and anything else that leaves the page between two stops.
    const onScroll = () => {
      const g = geometry();
      if (g && !animating) {
        // Native scrolling (a touch fling) that came up out of the reading timeline.
        if (lastScrolled > g.end - 1 && g.scrolled <= g.end - 1) enteredFromBelow = true;
        // Moved off the stop by something else (a resize alone does not count).
        if (atIdx !== null && g.scrolled !== lastScrolled && Math.abs(window.scrollY - stopTops(g)[atIdx]) > 2) atIdx = null;
      }
      if (g) lastScrolled = g.scrolled;
      window.clearTimeout(settleTimer);
      if (animating || touch) return;
      settleTimer = window.setTimeout(() => {
        const g = geometry();
        const fromBelow = enteredFromBelow;
        enteredFromBelow = false;
        if (!g || animating || blocked()) return;
        if (g.scrolled <= 1 || g.scrolled >= g.end - 1) return;
        const tops = stopTops(g);
        let idx = nearestIdx(tops, window.scrollY);
        // Coming back from the reading timeline lands on the last chapter, however far it flew.
        if (fromBelow) idx = Math.max(idx, tops.length - 2);
        glideToIdx(idx);
      }, SETTLE_MS);
    };
    // A reader parked on a stop stays on it when the viewport height changes.
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        const g = geometry();
        if (!g || animating || atIdx === null || blocked()) return;
        window.scrollTo(0, stopTops(g)[atIdx]);
      }, 120);
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("touchcancel", onTouchEnd, { passive: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      window.cancelAnimationFrame(anim);
      window.clearTimeout(settleTimer);
      window.clearTimeout(resizeTimer);
      goToStopRef.current = null;
      goToEndRef.current = null;
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, [is3D, reduce]);

  const scrollToTrackProgress = useCallback((pTarget: number) => {
    if (goToStopRef.current) return goToStopRef.current(pTarget);
    const track = trackRef.current;
    if (!track) return;
    const maxScroll = Math.max(1, track.offsetHeight - window.innerHeight);
    const trackTopDoc = track.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({
      top: trackTopDoc + scrollFromSceneP(pTarget) * maxScroll,
      behavior: "smooth",
    });
  }, []);

  const scrollToTimelineStart = useCallback(() => {
    if (goToEndRef.current) return goToEndRef.current();
    const el = timelineRef.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - 24;
    window.scrollTo({ top, behavior: "smooth" });
  }, []);

  // Draft mutators for chapter & accessory items
  const ensureSectionAccessoryDraftList = (
    prevLangDraft: StoryLangDraft,
    sec: (typeof resolvedSections)[number],
  ): AccessoryDraftItem[] => {
    const existing = prevLangDraft.accessories?.[sec.id];
    if (existing && existing.length > 0) return [...existing];
    return sec.baseAccessories.map((a) => baseAccessoryToDraft(a, lang));
  };

  const setChapterField = (
    sec: (typeof resolvedSections)[number],
    patch: Partial<ChapterDraft>,
  ) => {
    updateLangDraft((prev) => ({
      ...prev,
      chapters: {
        ...(prev.chapters ?? {}),
        [sec.id]: {
          ...(prev.chapters?.[sec.id] ?? {}),
          ...patch,
        },
      },
    }));
  };

  const setAccessoryField = (
    sec: (typeof resolvedSections)[number],
    accId: string,
    updater: (item: AccessoryDraftItem) => AccessoryDraftItem,
  ) => {
    updateLangDraft((prev) => {
      const list = ensureSectionAccessoryDraftList(prev, sec);
      const idx = list.findIndex((a) => a.id === accId);
      if (idx >= 0) {
        list[idx] = updater(list[idx]);
      }
      return {
        ...prev,
        accessories: {
          ...(prev.accessories ?? {}),
          [sec.id]: list,
        },
      };
    });
  };

  const addCustomAccessory = (sec: (typeof resolvedSections)[number]) => {
    const newId = `story-${Date.now().toString(36)}`;
    const newItem: AccessoryDraftItem = {
      id: newId,
      tag: lang === "zh" ? "童年配饰" : "Childhood note",
      label: lang === "zh" ? "新的童年小故事" : "New childhood story",
      title: lang === "zh" ? "新的童年小故事" : "New childhood story",
      paragraphs: [lang === "zh" ? "在这里写下这段小故事……" : "Write this story here..."],
      isCustom: true,
    };
    updateLangDraft((prev) => {
      const list = ensureSectionAccessoryDraftList(prev, sec);
      list.push(newItem);
      return {
        ...prev,
        accessories: {
          ...(prev.accessories ?? {}),
          [sec.id]: list,
        },
      };
    });
    setReaderTarget({ kind: "accessory", sectionId: sec.id, accessoryId: newId });
  };

  const renderRuns = (runs: StoryRun[], prefix: string) =>
    runs.map((run, idx) => {
      if (typeof run === "string") {
        return <span key={`${prefix}-t-${idx}`}>{run}</span>;
      }
      if ("href" in run) {
        return (
          <Link
            key={`${prefix}-l-${idx}`}
            href={run.href}
            className="inline text-[#f0c588] underline decoration-[#e7b97c]/55 decoration-[1.5px] underline-offset-[4px] transition-colors hover:text-[#faf6ee] hover:decoration-[#f0c588]"
          >
            {run.text}
            <span aria-hidden className="ml-0.5 text-[0.82em] text-[#e7b97c]/85">
              ↗
            </span>
          </Link>
        );
      }
      const id = `${prefix}-${idx}`;
      const isOpen = openId === id;
      return (
        <button
          key={id}
          ref={(el) => {
            triggerRefs.current[id] = el;
          }}
          type="button"
          data-footnote-trigger
          aria-expanded={isOpen}
          aria-describedby={isOpen ? "story-footnote-tooltip" : undefined}
          onPointerDown={() => {
            wasPointerDown.current = true;
          }}
          onMouseEnter={() => {
            if (!isHoverDevice()) return;
            clearTimer();
            setHoverId(id);
          }}
          onMouseLeave={() => {
            if (!isHoverDevice()) return;
            scheduleHoverClose();
          }}
          onFocus={() => {
            if (wasPointerDown.current) {
              wasPointerDown.current = false;
              return;
            }
            setFocusId(id);
          }}
          onBlur={() => {
            wasPointerDown.current = false;
            setFocusId((cur) => (cur === id ? null : cur));
          }}
          onClick={(e) => {
            e.stopPropagation();
            clearTimer();
            wasPointerDown.current = false;
            if (pinnedId === id) {
              setPinnedId(null);
              setHoverId(null);
              setFocusId(null);
            } else {
              setPinnedId(id);
            }
          }}
          className={
            "inline rounded-[3px] px-0.5 text-left underline decoration-dotted decoration-[#e7b97c]/85 decoration-[1.5px] underline-offset-[4px] transition-colors " +
            (isOpen ? "bg-[#e7b97c]/20 text-[#faf6ee] decoration-[#f0c588]" : "hover:text-[#faf6ee]")
          }
        >
          {run.text}
        </button>
      );
    });

  // Resolve current Floating Reader Modal content
  const activeModalSection = readerTarget ? sectionById.get(readerTarget.sectionId) ?? null : null;
  const activeModalAccessory =
    readerTarget?.kind === "accessory" && activeModalSection
      ? activeModalSection.accessories.find((a) => a.id === readerTarget.accessoryId) ?? null
      : null;

  const activeChapterIdx = activeModalSection
    ? resolvedSections.findIndex((s) => s.id === activeModalSection.id)
    : -1;
  const prevChapter = activeChapterIdx > 0 ? resolvedSections[activeChapterIdx - 1] : null;
  const nextChapter =
    activeChapterIdx >= 0 && activeChapterIdx < resolvedSections.length - 1
      ? resolvedSections[activeChapterIdx + 1]
      : null;

  const accList = activeModalSection?.accessories ?? [];
  const activeAccIdx = activeModalAccessory
    ? accList.findIndex((a) => a.id === activeModalAccessory.id)
    : -1;
  const prevAcc = activeAccIdx > 0 ? accList[activeAccIdx - 1] : null;
  const nextAcc = activeAccIdx >= 0 && activeAccIdx < accList.length - 1 ? accList[activeAccIdx + 1] : null;

  const totalDraftChanges = useMemo(() => countDraftChanges(draft), [draft]);

  // Solid opaque floating chapter cards & hanging Childhood accessory charms over live 3D midnight alley
  const floatingTimelineSection = (
    <section
      id="story-timeline"
      ref={timelineRef}
      style={{
        background: is3D
          ? "linear-gradient(to bottom, rgba(10,8,18,0.08) 0%, rgba(10,8,18,0.24) 100%)"
          : "radial-gradient(ellipse at 50% 18%, rgba(217,163,91,0.18) 0%, rgba(110,92,180,0.14) 38%, rgba(16,12,28,0) 70%), linear-gradient(to bottom, #1b1430 0%, #141026 50%, #110d20 100%)",
      }}
      className={
        "relative z-10 overflow-hidden text-[#f2ede4] transition-opacity duration-300 " +
        (sceneFocus.focus ? "pointer-events-none opacity-0 " : "") +
        (is3D ? "bg-transparent pt-12 " : "pt-24 ") +
        (activeEditMode ? "pb-40" : "pb-28")
      }
    >
      {!is3D && (
        <>
          <div
            aria-hidden
            className="pointer-events-none absolute -left-24 top-28 h-[420px] w-[420px] rounded-full"
            style={{
              background:
                "radial-gradient(circle, rgba(217,163,91,0.14) 0%, rgba(217,163,91,0) 70%)",
            }}
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -right-24 bottom-32 h-[420px] w-[420px] rounded-full"
            style={{
              background:
                "radial-gradient(circle, rgba(96,122,196,0.13) 0%, rgba(96,122,196,0) 70%)",
            }}
          />
        </>
      )}

      <div className="relative mx-auto max-w-[1040px] px-5 sm:px-6 md:px-10">
        {!is3D && (
          <header className="mb-12 border-b border-white/10 pb-8 text-left">
            {activeEditMode ? (
              <div className="space-y-3 rounded-2xl border border-[#e7b97c]/35 bg-[#161124] p-5">
                <input
                  type="text"
                  aria-label={t({ zh: "页面标题", en: "Page title" })}
                  value={resolvedMeta.title}
                  onChange={(e) =>
                    updateLangDraft((prev) => ({
                      ...prev,
                      meta: { ...(prev.meta ?? {}), title: e.target.value },
                    }))
                  }
                  className={
                    "font-serif-zh w-full rounded-lg border border-white/15 bg-[#100c1b] px-3 py-2 text-[28px] font-semibold leading-[1.2] text-[#faf6ee] outline-none focus:border-[#e7b97c] sm:text-[34px] " +
                    (lang === "zh" ? "tracking-[0.02em]" : "tracking-[-0.025em]")
                  }
                />
                <input
                  type="text"
                  aria-label={t({ zh: "开场导语", en: "Opening line" })}
                  value={resolvedMeta.leadPlain}
                  onChange={(e) =>
                    updateLangDraft((prev) => ({
                      ...prev,
                      meta: { ...(prev.meta ?? {}), lead: e.target.value },
                    }))
                  }
                  className="w-full rounded-lg border border-white/15 bg-[#100c1b] px-3 py-2 text-[16px] leading-[1.8] text-[#e5dccb] outline-none focus:border-[#e7b97c]"
                />
              </div>
            ) : (
              <>
                <h1
                  className={
                    "font-serif-zh text-[34px] font-semibold leading-[1.15] text-[#faf6ee] sm:text-[42px] " +
                    (lang === "zh" ? "tracking-[0.02em]" : "tracking-[-0.025em]")
                  }
                >
                  {resolvedMeta.title}
                </h1>
                <p className="mt-3.5 text-[17px] leading-[1.8] text-[#e5dccb]/92">
                  {renderRuns(resolvedMeta.leadRuns, "lead")}
                </p>
              </>
            )}
          </header>
        )}
        {is3D && (
          <p className="mb-10 text-center font-serif-zh text-[18px] text-[#e7d9c2] sm:text-[20px]">
            {t({ zh: "以下是完整的文字故事", en: "Below is the full story, in words" })}
          </p>
        )}

        {/* Luminous orbital timeline axis with solid opaque staggered cards */}
        <div className="relative space-y-10 pl-7 md:space-y-14 md:pl-0">
          <div
            aria-hidden
            className="absolute bottom-8 left-[6px] top-6 w-px bg-gradient-to-b from-transparent via-[#e7b97c]/35 to-transparent md:left-1/2 md:-translate-x-1/2"
          />

          {resolvedSections.map((sec, idx) => {
            const active = activeChapter === sec.id;
            const hasAccessories = sec.id === "childhood";

            const cardClass =
              "story-card-float relative w-full rounded-2xl border border-[#f2d8b2]/24 bg-[#161124] p-6 transition-all duration-300 group-hover:-translate-y-1.5 group-hover:border-[#e7b97c]/65 group-hover:bg-[#1e1732] " +
              "shadow-[0_24px_56px_-14px_rgba(0,0,0,0.88),inset_0_1px_0_rgba(255,235,205,0.12)]";

            const chapterCardNode = activeEditMode ? (
              <div
                data-floating-chapter={sec.id}
                className="group block w-full rounded-2xl text-left"
              >
                <div
                  style={reduce ? undefined : { animationDelay: `${idx * 0.55}s` }}
                  className={cardClass}
                >
                  <input
                    type="text"
                    aria-label={t({ zh: "年份", en: "Year" })}
                    value={sec.yearText}
                    onChange={(e) => setChapterField(sec, { year: e.target.value })}
                    className="font-mono-ui w-36 rounded-md border border-white/15 bg-[#100c1b] px-2.5 py-1 text-[12px] leading-none text-[#e7b97c] outline-none focus:border-[#e7b97c]"
                  />
                  <input
                    type="text"
                    aria-label={t({ zh: "章节标题", en: "Chapter title" })}
                    value={sec.titleText}
                    onChange={(e) => setChapterField(sec, { title: e.target.value })}
                    className={
                      "font-serif-zh mt-2.5 w-full rounded-lg border border-white/15 bg-[#100c1b] px-3 py-1.5 text-[19px] font-semibold leading-[1.35] text-[#faf6ee] outline-none focus:border-[#e7b97c] sm:text-[21px] " +
                      (lang === "zh" ? "tracking-[0.01em]" : "tracking-[-0.01em]")
                    }
                  />
                  <div className="mt-4">
                    <button
                      type="button"
                      onClick={() => setReaderTarget({ kind: "chapter", sectionId: sec.id })}
                      className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#f0c588] transition-colors hover:text-[#faf6ee]"
                    >
                      <span>{t({ zh: "编辑正文", en: "Edit text" })}</span>
                      <span aria-hidden>→</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <button
                type="button"
                data-floating-chapter={sec.id}
                onClick={() => setReaderTarget({ kind: "chapter", sectionId: sec.id })}
                className="group block w-full rounded-2xl text-left focus-visible:outline-none"
              >
                <div
                  style={reduce ? undefined : { animationDelay: `${idx * 0.55}s` }}
                  className={cardClass}
                >
                  <div className="font-mono-ui text-[12px] leading-none text-[#e7b97c]">
                    {sec.yearText}
                  </div>
                  <h2
                    className={
                      "font-serif-zh mt-2.5 text-[19px] font-semibold leading-[1.35] text-[#faf6ee] sm:text-[21px] " +
                      (lang === "zh" ? "tracking-[0.01em]" : "tracking-[-0.01em]")
                    }
                  >
                    {sec.titleText}
                  </h2>
                  <div className="mt-4 inline-flex items-center gap-1.5 text-[13.5px] text-[#f0c588] transition-colors group-hover:text-[#faf6ee]">
                    <span>{t({ zh: "读这一章", en: "Read chapter" })}</span>
                    <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
                      →
                    </span>
                  </div>
                </div>
              </button>
            );

            const isRightSide = idx % 2 === 1;

            return (
              <div
                key={sec.id}
                id={`story-${sec.id}`}
                ref={(el) => {
                  sectionRefs.current[sec.id] = el;
                }}
                data-scene={sec.id}
                className="relative"
              >
                {/* Mobile timeline node */}
                <span
                  aria-hidden
                  className={
                    "absolute -left-[25px] top-8 z-10 h-3 w-3 rounded-full border-2 transition-all md:hidden " +
                    (active
                      ? "scale-110 border-[#faf6ee] bg-[#e7b97c] shadow-[0_0_16px_rgba(231,185,124,0.8)]"
                      : "border-[#e7b97c]/60 bg-[#141020]")
                  }
                />

                {hasAccessories ? (
                  <div className="md:grid md:grid-cols-[minmax(0,1fr)_56px_minmax(0,1fr)] md:items-center">
                    <div className="w-full md:ml-auto md:max-w-[420px]">{chapterCardNode}</div>

                    {/* Desktop central orbital node with clean hairline connectors to both sides */}
                    <div aria-hidden className="relative hidden h-12 items-center justify-center md:flex">
                      <span className="h-px w-full bg-gradient-to-r from-[#e7b97c]/45 via-[#e7b97c]/20 to-[#e7b97c]/45" />
                      <span
                        className={
                          "absolute h-3 w-3 rounded-full border-2 transition-all " +
                          (active
                            ? "scale-110 border-[#faf6ee] bg-[#e7b97c] shadow-[0_0_16px_rgba(231,185,124,0.85)]"
                            : "border-[#e7b97c]/60 bg-[#141020]")
                        }
                      />
                    </div>

                    {/* Solid opaque hanging Childhood side-story accessory mini-cards */}
                    <div className="mt-4 border-l border-[#e7b97c]/25 pl-3 md:mt-0 md:border-l-0 md:pl-0">
                      <div className="grid grid-cols-2 gap-3.5">
                        {sec.accessories.map((acc, aIdx) => {
                          const charmCardClass =
                            `story-charm-float relative rounded-xl border border-[#e7b97c]/28 bg-[#1b152c] p-3.5 transition-all duration-300 group-hover:z-10 group-hover:-translate-y-1 group-hover:rotate-0 group-hover:border-[#f0c588]/65 group-hover:bg-[#241c3b] ` +
                            "shadow-[0_14px_34px_-10px_rgba(0,0,0,0.82)] " +
                            CHARM_TILTS[aIdx % CHARM_TILTS.length];

                          if (activeEditMode) {
                            return (
                              <div
                                key={acc.id}
                                data-accessory-card={acc.id}
                                className="group relative block rounded-xl text-left"
                              >
                                <div
                                  style={reduce ? undefined : { animationDelay: `${aIdx * 0.42}s` }}
                                  className={charmCardClass}
                                >
                                  <input
                                    type="text"
                                    aria-label={t({ zh: "标签", en: "Tag" })}
                                    value={acc.tagText}
                                    onChange={(e) =>
                                      setAccessoryField(sec, acc.id, (item) => ({
                                        ...item,
                                        tag: e.target.value,
                                      }))
                                    }
                                    className="w-full rounded border border-white/15 bg-[#100c1b] px-2 py-0.5 text-[12px] font-medium text-[#e7b97c] outline-none focus:border-[#e7b97c]"
                                  />
                                  <input
                                    type="text"
                                    aria-label={t({ zh: "配饰标题", en: "Side story label" })}
                                    value={acc.labelText}
                                    onChange={(e) =>
                                      setAccessoryField(sec, acc.id, (item) => ({
                                        ...item,
                                        label: e.target.value,
                                      }))
                                    }
                                    className="font-serif-zh mt-1.5 w-full rounded border border-white/15 bg-[#100c1b] px-2 py-1 text-[15px] font-semibold leading-[1.4] text-[#f5efe4] outline-none focus:border-[#e7b97c]"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setReaderTarget({
                                        kind: "accessory",
                                        sectionId: sec.id,
                                        accessoryId: acc.id,
                                      })
                                    }
                                    className="mt-2 inline-flex items-center gap-1 text-[12.5px] font-medium text-[#f0c588] hover:text-[#faf6ee]"
                                  >
                                    <span>{t({ zh: "编辑内容", en: "Edit story" })}</span>
                                    <span aria-hidden>↗</span>
                                  </button>
                                </div>
                              </div>
                            );
                          }

                          return (
                            <button
                              key={acc.id}
                              type="button"
                              data-accessory-card={acc.id}
                              onClick={() => {
                                const scenes = ACCESSORY_SCENES[acc.id];
                                if (is3D && scenes) {
                                  void sceneFocus.open(acc.id, scenes);
                                } else {
                                  setReaderTarget({
                                    kind: "accessory",
                                    sectionId: sec.id,
                                    accessoryId: acc.id,
                                  });
                                }
                              }}
                              className="group relative block rounded-xl text-left focus-visible:outline-none"
                            >
                              <div
                                style={reduce ? undefined : { animationDelay: `${aIdx * 0.42}s` }}
                                className={charmCardClass}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#e7b97c]">
                                    <span
                                      aria-hidden
                                      className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#e7b97c]"
                                    />
                                    {acc.tagText}
                                  </span>
                                  <span
                                    aria-hidden
                                    className="text-[12px] text-[#e7b97c]/70 transition-colors group-hover:text-[#faf6ee]"
                                  >
                                    ↗
                                  </span>
                                </div>
                                <div className="font-serif-zh mt-1.5 text-[15px] font-semibold leading-[1.4] text-[#f5efe4]">
                                  {acc.labelText}
                                </div>
                              </div>
                            </button>
                          );
                        })}

                        {activeEditMode && (
                          <button
                            type="button"
                            data-add-accessory
                            onClick={() => addCustomAccessory(sec)}
                            className="flex min-h-[86px] items-center justify-center rounded-xl border border-dashed border-[#e7b97c]/45 bg-[#161124] px-3 py-3 text-[13.5px] font-medium text-[#f0c588] transition-colors hover:border-[#e7b97c] hover:bg-[#1e1732] hover:text-[#faf6ee]"
                          >
                            {t({ zh: "+ 添加童年小故事", en: "+ Add side story" })}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="md:grid md:grid-cols-[minmax(0,1fr)_56px_minmax(0,1fr)] md:items-center">
                    <div className="w-full md:ml-auto md:max-w-[420px]">
                      {!isRightSide ? chapterCardNode : null}
                    </div>

                    <div aria-hidden className="relative hidden h-12 items-center justify-center md:flex">
                      <span
                        className={
                          "h-px w-1/2 " +
                          (isRightSide
                            ? "ml-auto bg-gradient-to-l from-[#e7b97c]/45 to-transparent"
                            : "mr-auto bg-gradient-to-r from-[#e7b97c]/45 to-transparent")
                        }
                      />
                      <span
                        className={
                          "absolute h-3 w-3 rounded-full border-2 transition-all " +
                          (active
                            ? "scale-110 border-[#faf6ee] bg-[#e7b97c] shadow-[0_0_16px_rgba(231,185,124,0.85)]"
                            : "border-[#e7b97c]/60 bg-[#141020]")
                        }
                      />
                    </div>

                    <div className="w-full md:mr-auto md:max-w-[420px]">
                      {isRightSide ? chapterCardNode : null}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {!activeEditMode && <StoryComments />}

        {/* Seamless footer navigation */}
        <nav
          aria-label={t({ zh: "继续浏览", en: "Continue reading" })}
          className="print-hide mt-20 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-8 text-[13.5px] text-[#d5c8b5]"
        >
          <Link href="/" prefetch={false} className="link-draw hover:text-[#faf6ee]">
            {t({ zh: "← 回到摊子", en: "← Stall" })}
          </Link>
          {is3D && (
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="link-draw hover:text-[#faf6ee]"
            >
              {t({ zh: "↑ 重看一遍短片", en: "↑ Watch film again" })}
            </button>
          )}
          <Link href="/resume" className="link-draw hover:text-[#faf6ee]">
            {t({ zh: "简历 →", en: "Resume →" })}
          </Link>
        </nav>
      </div>
    </section>
  );

  // Solid opaque Floating Reader Modal for reading & editing chapters or Childhood charms
  // On-demand Act 01 side story: caption, next scene and return over the live courtyard
  const focusSection = sceneFocus.focus ? sectionById.get("childhood") ?? null : null;
  const focusAccessory =
    focusSection && sceneFocus.focus
      ? focusSection.accessories.find((a) => a.id === sceneFocus.focus!.accessoryId) ?? null
      : null;
  const sceneFocusLayer = (
    <>
      <div
        ref={focusCurtainRef}
        aria-hidden
        style={{
          opacity: 0,
          backgroundColor: "rgba(9,8,18,0.38)",
          backdropFilter: "blur(18px)",
          WebkitBackdropFilter: "blur(18px)",
        }}
        className="pointer-events-none fixed inset-0 z-[35]"
      />
      {sceneFocus.focus && focusSection && focusAccessory && (
        <div
          role="dialog"
          aria-label={focusAccessory.titleText}
          data-scene-focus={sceneFocus.focus.memoryIds[sceneFocus.focus.idx]}
          className="print-hide pointer-events-none fixed inset-0 z-[36]"
        >
          <div
            aria-hidden
            style={{
              background:
                "linear-gradient(24deg, rgba(8,7,14,0.84) 0%, rgba(8,7,14,0.46) 44%, rgba(8,7,14,0) 76%)",
            }}
            className="absolute inset-0 opacity-[0.92]"
          />
          <button
            type="button"
            onClick={() => void sceneFocus.close()}
            className="pointer-events-auto absolute left-[clamp(28px,6vw,88px)] top-[76px] inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#120e1d] px-3.5 py-1.5 text-[13px] text-[#f0e5d3] transition-colors hover:border-[#f0c588]/60 hover:text-[#faf6ee]"
          >
            <span aria-hidden>←</span>
            <span>{t({ zh: "回到故事卡", en: "Back to the cards" })}</span>
          </button>
          <div
            key={focusAccessory.id}
            className="pointer-events-auto absolute bottom-[9vh] left-[clamp(28px,6vw,88px)] max-w-[520px] pr-6"
          >
            <div className="border-l-2 border-[#e7b97c] pl-4">
              <div className="text-[12px] font-medium text-[#e7b97c]">
                {focusSection.shortLabel} · {focusAccessory.tagText}
              </div>
              <h2
                className={
                  "font-serif-zh mt-1.5 text-[22px] font-semibold leading-[1.3] text-[#faf6ee] drop-shadow-[0_2px_12px_rgba(4,4,10,0.85)] sm:text-[24px] " +
                  (lang === "zh" ? "tracking-[0.01em]" : "tracking-[-0.015em]")
                }
              >
                {focusAccessory.titleText}
              </h2>
              {focusAccessory.paragraphsRuns.map((runs, pIdx) => (
                <p
                  key={`focus-${focusAccessory.id}-${pIdx}`}
                  className="mt-2.5 text-[15px] leading-[1.8] text-[#ebe3d4]/94 drop-shadow-[0_2px_10px_rgba(4,4,10,0.9)]"
                >
                  {renderRuns(runs, `acc-${focusSection.id}-${focusAccessory.id}-${pIdx}`)}
                </p>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );

  const readerModal =
    readerTarget && activeModalSection ? (
      <div
        role="dialog"
        aria-modal="true"
        data-story-reader-modal
        aria-labelledby="story-reader-title"
        onClick={() => setReaderTarget(null)}
        className="print-hide fixed inset-0 z-50 flex items-center justify-center bg-[#06040b]/76 p-4 backdrop-blur-md sm:p-6"
      >
        <div
          ref={readerPanelRef}
          onClick={(e) => e.stopPropagation()}
          style={{ animation: reduce ? undefined : "modal-appear 0.24s cubic-bezier(0.22,1,0.36,1)" }}
          className="relative max-h-[82vh] w-full max-w-[680px] overflow-y-auto rounded-2xl border border-[#f2d8b2]/24 bg-[#161124] p-6 text-[#f2ede4] shadow-[0_32px_90px_-16px_rgba(0,0,0,0.9)] sm:p-9"
        >
          <button
            type="button"
            onClick={() => setReaderTarget(null)}
            aria-label={t({ zh: "关闭", en: "Close" })}
            className="sticky float-right top-0 z-10 ml-3 flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-[#221a32] text-[14px] text-[#e5dccb] transition-colors hover:border-[#e7b97c]/60 hover:text-[#faf6ee]"
          >
            ✕
          </button>

          {activeModalAccessory ? (
            activeEditMode ? (
              <>
                <div className="flex flex-wrap items-center gap-2 pr-10">
                  <span className="text-[12px] font-medium text-[#e5dccb]">
                    {activeModalSection.shortLabel}
                  </span>
                  <span aria-hidden className="text-[#e7b97c]/60">
                    ·
                  </span>
                  <input
                    type="text"
                    aria-label={t({ zh: "配饰标签", en: "Tag" })}
                    value={activeModalAccessory.tagText}
                    onChange={(e) =>
                      setAccessoryField(activeModalSection, activeModalAccessory.id, (item) => ({
                        ...item,
                        tag: e.target.value,
                      }))
                    }
                    className="rounded border border-white/15 bg-[#100c1b] px-2.5 py-1 text-[12px] font-medium text-[#e7b97c] outline-none focus:border-[#e7b97c]"
                  />
                </div>
                <input
                  id="story-reader-title"
                  type="text"
                  aria-label={t({ zh: "小故事标题", en: "Side story title" })}
                  value={activeModalAccessory.titleText}
                  onChange={(e) =>
                    setAccessoryField(activeModalSection, activeModalAccessory.id, (item) => ({
                      ...item,
                      title: e.target.value,
                    }))
                  }
                  className={
                    "font-serif-zh mt-3 w-full rounded-lg border border-white/15 bg-[#100c1b] px-3 py-2 text-[22px] font-semibold leading-[1.3] text-[#faf6ee] outline-none focus:border-[#e7b97c] sm:text-[24px] " +
                    (lang === "zh" ? "tracking-[0.01em]" : "tracking-[-0.015em]")
                  }
                />

                <div className="mt-5 space-y-4 border-t border-white/10 pt-5">
                  {activeModalAccessory.paragraphsPlain.map((pText, pIdx) => {
                    const baseOrigRuns =
                      activeModalSection.baseAccessories.find(
                        (a) => a.id === activeModalAccessory.id,
                      )?.paragraphs[pIdx]?.[lang] ?? [];
                    const fns = extractFootnotes(baseOrigRuns);
                    return (
                      <div key={`edit-acc-${activeModalAccessory.id}-${pIdx}`} className="space-y-2">
                        <textarea
                          rows={Math.max(3, Math.ceil(pText.length / 36))}
                          aria-label={t({ zh: `第 ${pIdx + 1} 段`, en: `Paragraph ${pIdx + 1}` })}
                          value={pText}
                          onChange={(e) =>
                            setAccessoryField(
                              activeModalSection,
                              activeModalAccessory.id,
                              (item) => {
                                const nextP = [...item.paragraphs];
                                nextP[pIdx] = e.target.value;
                                return { ...item, paragraphs: nextP };
                              },
                            )
                          }
                          className="w-full rounded-lg border border-white/15 bg-[#100c1b] px-3 py-2.5 text-[16px] leading-[1.9] text-[#ece4d8] outline-none focus:border-[#e7b97c]"
                        />
                        {fns.length > 0 && (
                          <div className="space-y-1.5 pl-3 border-l border-[#e7b97c]/35">
                            {fns.map((fn) => (
                              <div key={fn.text} className="flex flex-wrap items-center gap-2">
                                <span className="text-[12px] font-medium text-[#e7b97c]">
                                  {t({ zh: "脚注", en: "Note" })}「{fn.text}」
                                </span>
                                <input
                                  type="text"
                                  value={activeModalAccessory.notes?.[fn.text] ?? fn.note}
                                  onChange={(e) =>
                                    setAccessoryField(
                                      activeModalSection,
                                      activeModalAccessory.id,
                                      (item) => ({
                                        ...item,
                                        notes: { ...(item.notes ?? {}), [fn.text]: e.target.value },
                                      }),
                                    )
                                  }
                                  className="min-w-[200px] flex-1 rounded border border-white/15 bg-[#100c1b] px-2.5 py-1 text-[13px] text-[#ece4d8] outline-none focus:border-[#e7b97c]"
                                />
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setAccessoryField(activeModalSection, activeModalAccessory.id, (item) => ({
                          ...item,
                          paragraphs: [...item.paragraphs, ""],
                        }))
                      }
                      className="rounded-lg border border-white/15 px-3 py-1.5 text-[13.5px] text-[#f0c588] transition-colors hover:border-[#e7b97c]/60 hover:text-[#faf6ee]"
                    >
                      {t({ zh: "+ 加一段", en: "+ Add paragraph" })}
                    </button>
                    {activeModalAccessory.isCustom && (
                      <button
                        type="button"
                        onClick={() => {
                          setAccessoryField(activeModalSection, activeModalAccessory.id, (item) => ({
                            ...item,
                            deleted: true,
                          }));
                          setReaderTarget(null);
                        }}
                        className="rounded-lg border border-[#c13b2a]/45 px-3 py-1.5 text-[13.5px] text-[#f2a69c] transition-colors hover:border-[#c13b2a] hover:text-[#faf6ee]"
                      >
                        {t({ zh: "删除这段新建", en: "Remove item" })}
                      </button>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="text-[12px] font-medium text-[#e7b97c]">
                  {activeModalSection.shortLabel} · {activeModalAccessory.tagText}
                </div>
                <h2
                  id="story-reader-title"
                  className={
                    "font-serif-zh mt-2 pr-8 text-[22px] font-semibold leading-[1.3] text-[#faf6ee] sm:text-[24px] " +
                    (lang === "zh" ? "tracking-[0.01em]" : "tracking-[-0.015em]")
                  }
                >
                  {activeModalAccessory.titleText}
                </h2>
                <div className="mt-5 space-y-4 border-t border-white/10 pt-5">
                  {activeModalAccessory.paragraphsRuns.map((runs, pIdx) => (
                    <p
                      key={`acc-${activeModalSection.id}-${activeModalAccessory.id}-${pIdx}`}
                      className="text-[16px] leading-[1.9] text-[#ece4d8]"
                    >
                      {renderRuns(
                        runs,
                        `acc-${activeModalSection.id}-${activeModalAccessory.id}-${pIdx}`,
                      )}
                    </p>
                  ))}
                </div>

                <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5 text-[13.5px] text-[#d5c8b5]">
                  <div className="flex items-center gap-3">
                    {prevAcc && (
                      <button
                        type="button"
                        onClick={() =>
                          setReaderTarget({
                            kind: "accessory",
                            sectionId: activeModalSection.id,
                            accessoryId: prevAcc.id,
                          })
                        }
                        className="rounded-lg border border-white/15 px-3 py-1.5 transition-colors hover:border-[#e7b97c]/50 hover:text-[#faf6ee]"
                      >
                        ← {prevAcc.labelText}
                      </button>
                    )}
                    {nextAcc && (
                      <button
                        type="button"
                        onClick={() =>
                          setReaderTarget({
                            kind: "accessory",
                            sectionId: activeModalSection.id,
                            accessoryId: nextAcc.id,
                          })
                        }
                        className="rounded-lg border border-white/15 px-3 py-1.5 transition-colors hover:border-[#e7b97c]/50 hover:text-[#faf6ee]"
                      >
                        {nextAcc.labelText} →
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setReaderTarget({ kind: "chapter", sectionId: activeModalSection.id })
                    }
                    className="text-[#f0c588] underline decoration-[#e7b97c]/45 underline-offset-4 transition-colors hover:text-[#faf6ee]"
                  >
                    {t({ zh: "读石家庄完整一章 →", en: "Read full Shijiazhuang chapter →" })}
                  </button>
                </div>
              </>
            )
          ) : activeEditMode ? (
            <>
              <div className="flex flex-wrap items-center gap-2 pr-10">
                <input
                  type="text"
                  aria-label={t({ zh: "年份", en: "Year" })}
                  value={activeModalSection.yearText}
                  onChange={(e) => setChapterField(activeModalSection, { year: e.target.value })}
                  className="font-mono-ui w-36 rounded border border-white/15 bg-[#100c1b] px-2.5 py-1 text-[12px] leading-none text-[#e7b97c] outline-none focus:border-[#e7b97c]"
                />
                <span className="text-[12px] font-medium text-[#d5c8b5]">
                  {activeModalSection.shortLabel}
                </span>
              </div>
              <input
                id="story-reader-title"
                type="text"
                aria-label={t({ zh: "章节标题", en: "Chapter title" })}
                value={activeModalSection.titleText}
                onChange={(e) => setChapterField(activeModalSection, { title: e.target.value })}
                className={
                  "font-serif-zh mt-3 w-full rounded-lg border border-white/15 bg-[#100c1b] px-3 py-2 text-[22px] font-semibold leading-[1.3] text-[#faf6ee] outline-none focus:border-[#e7b97c] sm:text-[24px] " +
                  (lang === "zh" ? "tracking-[0.01em]" : "tracking-[-0.015em]")
                }
              />
              <div className="mt-5 space-y-4 border-t border-white/10 pt-5">
                {activeModalSection.paragraphsPlain.map((pText, pIdx) => {
                  const origRuns = activeModalSection.baseParagraphs[pIdx] ?? [];
                  const fns = extractFootnotes(origRuns);
                  return (
                    <div key={`edit-ch-${activeModalSection.id}-${pIdx}`} className="space-y-2">
                      <textarea
                        rows={Math.max(4, Math.ceil(pText.length / 36))}
                        aria-label={t({ zh: `第 ${pIdx + 1} 段`, en: `Paragraph ${pIdx + 1}` })}
                        value={pText}
                        onChange={(e) => {
                          const nextP = [...activeModalSection.paragraphsPlain];
                          nextP[pIdx] = e.target.value;
                          setChapterField(activeModalSection, { paragraphs: nextP });
                        }}
                        className="w-full rounded-lg border border-white/15 bg-[#100c1b] px-3 py-2.5 text-[16px] leading-[1.9] text-[#ece4d8] outline-none focus:border-[#e7b97c]"
                      />
                      {fns.length > 0 && (
                        <div className="space-y-1.5 border-l border-[#e7b97c]/35 pl-3">
                          {fns.map((fn) => (
                            <div key={fn.text} className="flex flex-wrap items-center gap-2">
                              <span className="text-[12px] font-medium text-[#e7b97c]">
                                {t({ zh: "脚注", en: "Note" })}「{fn.text}」
                              </span>
                              <input
                                type="text"
                                value={activeModalSection.notes?.[fn.text] ?? fn.note}
                                onChange={(e) =>
                                  setChapterField(activeModalSection, {
                                    notes: {
                                      ...(activeModalSection.notes ?? {}),
                                      [fn.text]: e.target.value,
                                    },
                                  })
                                }
                                className="min-w-[200px] flex-1 rounded border border-white/15 bg-[#100c1b] px-2.5 py-1 text-[13px] text-[#ece4d8] outline-none focus:border-[#e7b97c]"
                              />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
                <button
                  type="button"
                  onClick={() =>
                    setChapterField(activeModalSection, {
                      paragraphs: [...activeModalSection.paragraphsPlain, ""],
                    })
                  }
                  className="rounded-lg border border-white/15 px-3 py-1.5 text-[13.5px] text-[#f0c588] transition-colors hover:border-[#e7b97c]/60 hover:text-[#faf6ee]"
                >
                  {t({ zh: "+ 加一段", en: "+ Add paragraph" })}
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2">
                <span className="font-mono-ui text-[12px] leading-none text-[#e7b97c]">
                  {activeModalSection.yearText}
                </span>
                <span aria-hidden className="text-[12px] text-[#e7b97c]/55">
                  ·
                </span>
                <span className="text-[12px] font-medium text-[#d5c8b5]">
                  {activeModalSection.shortLabel}
                </span>
              </div>
              <h2
                id="story-reader-title"
                className={
                  "font-serif-zh mt-2 pr-8 text-[22px] font-semibold leading-[1.3] text-[#faf6ee] sm:text-[24px] " +
                  (lang === "zh" ? "tracking-[0.01em]" : "tracking-[-0.015em]")
                }
              >
                {activeModalSection.titleText}
              </h2>
              <div className="mt-5 space-y-4 border-t border-white/10 pt-5">
                {activeModalSection.paragraphsRuns.map((runs, pIdx) => (
                  <p
                    key={`modal-${activeModalSection.id}-${pIdx}`}
                    className="text-[16px] leading-[1.9] text-[#ece4d8]"
                  >
                    {renderRuns(runs, `${activeModalSection.id}-${pIdx}`)}
                  </p>
                ))}
              </div>

              {activeModalSection.accessories.length > 0 && (
                <div className="mt-6 border-t border-white/10 pt-4">
                  <div className="text-[12px] font-medium text-[#e7b97c]">
                    {t({ zh: "童年小故事", en: "Childhood side stories" })}
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {activeModalSection.accessories.map((acc) => (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() =>
                          setReaderTarget({
                            kind: "accessory",
                            sectionId: activeModalSection.id,
                            accessoryId: acc.id,
                          })
                        }
                        className="rounded-lg border border-[#e7b97c]/28 bg-[#221a32] px-3 py-1.5 text-[13.5px] text-[#f0e5d3] transition-colors hover:border-[#f0c588]/60 hover:text-[#faf6ee]"
                      >
                        {acc.labelText} ↗
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-7 flex items-center justify-between gap-3 border-t border-white/10 pt-5 text-[13.5px] text-[#d5c8b5]">
                <div>
                  {prevChapter && (
                    <button
                      type="button"
                      onClick={() =>
                        setReaderTarget({ kind: "chapter", sectionId: prevChapter.id })
                      }
                      className="rounded-lg border border-white/15 px-3 py-1.5 transition-colors hover:border-[#e7b97c]/50 hover:text-[#faf6ee]"
                    >
                      ← {prevChapter.shortLabel}
                    </button>
                  )}
                </div>
                <div>
                  {nextChapter && (
                    <button
                      type="button"
                      onClick={() =>
                        setReaderTarget({ kind: "chapter", sectionId: nextChapter.id })
                      }
                      className="rounded-lg border border-white/15 px-3 py-1.5 transition-colors hover:border-[#e7b97c]/50 hover:text-[#faf6ee]"
                    >
                      {nextChapter.shortLabel} →
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    ) : null;

  const tooltipNode = openId && activeNote && (
    <div
      id="story-footnote-tooltip"
      ref={tooltipRef}
      role="tooltip"
      data-footnote-tooltip
      onMouseEnter={() => {
        if (!isHoverDevice()) return;
        clearTimer();
      }}
      onMouseLeave={() => {
        if (!isHoverDevice()) return;
        scheduleHoverClose();
      }}
      style={{
        position: "fixed",
        left: pos ? `${pos.left}px` : "-9999px",
        top: pos ? `${pos.top}px` : "-9999px",
        visibility: pos ? "visible" : "hidden",
        zIndex: 70,
      }}
      className="print-hide max-w-[min(280px,calc(100vw-32px))] rounded-lg border border-[#e7b97c]/45 bg-[#211a32] px-3 py-2 text-[13px] leading-[1.6] text-[#f2ede4] shadow-[0_14px_30px_-10px_rgba(0,0,0,0.75)]"
    >
      {activeNote}
    </div>
  );

  // Localhost-only Fixed Bottom Editor Dock
  const editorDock = activeEditMode ? (
    <div
      data-story-editor-dock
      className="print-hide fixed inset-x-0 bottom-0 z-40 border-t border-[#e7b97c]/35 bg-[#161124] px-4 py-3 text-[#f2ede4] shadow-[0_-12px_36px_rgba(0,0,0,0.75)]"
    >
      <div className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[13px] font-medium text-[#e7b97c]">
            {totalDraftChanges > 0
              ? t({
                  zh: `已修改 ${totalDraftChanges} 处`,
                  en: `${totalDraftChanges} edit(s)`,
                })
              : t({ zh: "直接点画面或卡片改字", en: "Click text or cards to edit" })}
          </span>
          {saveStatus.state !== "idle" && (
            <span
              data-save-status={saveStatus.state}
              className={
                "text-[13px] " +
                (saveStatus.state === "error"
                  ? "text-[#f2a69c]"
                  : saveStatus.state === "saved"
                    ? "text-[#a6d9a8]"
                    : "text-[#d5c8b5]")
              }
            >
              {saveStatus.message}
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-wrap items-center justify-end gap-2.5">
          <input
            type="text"
            aria-label={t({ zh: "给 AI 的保存要求", en: "Save note for AI" })}
            placeholder={t({
              zh: "给 AI 的保存要求（选填，例如同步修改英文版）",
              en: "Optional note (e.g. also sync Chinese)",
            })}
            value={draft.noteForAi ?? ""}
            onChange={(e) => setDraft((cur) => ({ ...cur, noteForAi: e.target.value }))}
            className="min-w-[200px] max-w-[340px] flex-1 rounded-lg border border-white/15 bg-[#100c1b] px-3 py-1.5 text-[13px] text-[#f2ede4] placeholder-[#8f8479] outline-none focus:border-[#e7b97c]"
          />

          <button
            type="button"
            data-save-draft
            disabled={saveStatus.state === "saving"}
            onClick={() => void handleSaveDraft()}
            className="rounded-lg bg-[#e7b97c] px-3.5 py-1.5 text-[13.5px] font-medium text-[#161124] transition-colors hover:bg-[#f2cb96] disabled:opacity-60"
          >
            {saveStatus.state === "saving"
              ? t({ zh: "保存中…", en: "Saving…" })
              : t({ zh: "保存草稿", en: "Save draft" })}
          </button>

          <button
            type="button"
            onClick={() => {
              void copyText(JSON.stringify(draft, null, 2)).then((ok) => {
                if (!ok) return;
                setCopiedDraft(true);
                window.setTimeout(() => setCopiedDraft(false), 1800);
              });
            }}
            className="rounded-lg border border-white/20 px-3 py-1.5 text-[13.5px] text-[#ece4d8] transition-colors hover:border-[#e7b97c]/60 hover:text-[#faf6ee]"
          >
            {copiedDraft ? t({ zh: "已复制", en: "Copied" }) : t({ zh: "复制改稿", en: "Copy JSON" })}
          </button>

          {confirmReset ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                data-confirm-reset-draft
                onClick={() => void handleResetDraft()}
                className="rounded-lg border border-[#c13b2a] bg-[#c13b2a]/20 px-2.5 py-1.5 text-[13px] text-[#f2a69c] hover:text-[#faf6ee]"
              >
                {t({ zh: "确认还原？", en: "Confirm reset?" })}
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-lg border border-white/15 px-2.5 py-1.5 text-[13px] text-[#d5c8b5]"
              >
                {t({ zh: "取消", en: "Cancel" })}
              </button>
            </div>
          ) : (
            <button
              type="button"
              data-reset-draft
              onClick={() => setConfirmReset(true)}
              className="rounded-lg border border-white/15 px-3 py-1.5 text-[13.5px] text-[#d5c8b5] transition-colors hover:border-white/35 hover:text-[#faf6ee]"
            >
              {t({ zh: "还原默认", en: "Reset" })}
            </button>
          )}
        </div>
      </div>
    </div>
  ) : null;

  const navLinks = (
    <nav
      aria-label={t({ zh: "页面导航", en: "Breadcrumb" })}
      className="flex items-center gap-2 text-[13.5px] text-[#e5dccb]/90 transition-colors"
    >
      <Link href="/" prefetch={false} className="link-draw hover:text-[#faf6ee]">
        {t({ zh: "← 回到摊子", en: "← Stall" })}
      </Link>
      <span aria-hidden className="text-[#f2ede4]/35">
        /
      </span>
      <Link href="/resume" className="link-draw hover:text-[#faf6ee]">
        {t({ zh: "简历", en: "Resume" })}
      </Link>
    </nav>
  );

  const topHeader = (
    <header className="print-hide fixed inset-x-0 top-0 z-30 border-b border-white/10 bg-[#0d0a12]/72 text-[#f2ede4] backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1120px] items-center justify-between px-5 sm:px-6 md:px-10">
        {navLinks}
        <div className="flex items-center gap-2.5 sm:gap-3.5">
          {isLocalhost && (
            <button
              type="button"
              data-story-edit-toggle
              onClick={() => setEditMode((cur) => !cur)}
              className={
                "inline-flex h-[30px] items-center rounded-full border px-3 text-[12.5px] font-medium transition-colors " +
                (activeEditMode
                  ? "border-[#e7b97c] bg-[#e7b97c]/18 text-[#faf6ee]"
                  : "border-white/15 bg-white/5 text-[#e5dccb] hover:border-[#e7b97c]/60 hover:text-[#faf6ee]")
              }
            >
              {activeEditMode
                ? t({ zh: "退出编辑", en: "Done editing" })
                : t({ zh: "编辑文案", en: "Edit copy" })}
            </button>
          )}
          <SoundToggle variant="dark" />
          <LangToggle variant="dark" />
        </div>
      </div>
    </header>
  );

  if (!is3D) {
    return (
      <div className="min-h-screen overflow-x-clip bg-[#0c0a16] text-[#f2ede4]">
        {topHeader}
        {floatingTimelineSection}
        {readerModal}
        {editorDock}
        {tooltipNode}
      </div>
    );
  }

  return (
    <div className="min-h-screen overflow-x-clip bg-[#0c0a16] text-[#f2ede4]">
      {topHeader}

      {/* Pinned full-viewport 3D stage stays alive behind every section, including bottom floating cards */}
      <div className="fixed inset-0 z-0">
        <StorySceneBoundary onError={() => setSceneFailed(true)}>
          <StreetScene
            progressRef={progressRef}
            timelineProgressRef={timelineProgressRef}
            reduce={reduce}
          />
        </StorySceneBoundary>

        {/* Subtle radial cinema vignette */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-10"
          style={{
            background:
              "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 50%, rgba(7,6,11,0.5) 100%)",
          }}
        />

        {/* Smooth dark dissolve curtain across independent 3D room cuts */}
        <div
          ref={curtainRef}
          aria-hidden
          style={{ opacity: 0, backgroundColor: "#090812" }}
          className="pointer-events-none absolute inset-0 z-10"
        />
      </div>

      {/* Scroll-driven 3D Cinema Track HUD overlay */}
      <div
        ref={trackRef}
        data-story-track
        style={{ height: `${TRACK_SVH}svh` }}
        className={
          "pointer-events-none relative z-10 w-full transition-opacity duration-300 " +
          (sceneFocus.focus ? "opacity-0" : "")
        }
      >
        <div className="sticky top-0 h-[100svh] w-full overflow-hidden pointer-events-none">
          {/* Borderless soft lower-left atmospheric scrim behind integrated dark captions */}
          <div
            ref={scrimRef}
            aria-hidden
            style={{
              opacity: 0,
              background:
                "linear-gradient(24deg, rgba(8,7,14,0.84) 0%, rgba(8,7,14,0.46) 44%, rgba(8,7,14,0) 76%)",
            }}
            className="pointer-events-none absolute inset-0 z-[15]"
          />

          {/* Opening Prologue Title & Lead */}
          <div
            ref={introRef}
            className="absolute inset-x-0 top-[max(10.5vh,4.5rem)] z-20 mx-auto max-w-[680px] px-6 text-center will-change-transform"
          >
            {activeEditMode ? (
              <div className="pointer-events-auto space-y-2.5 rounded-2xl border border-[#e7b97c]/40 bg-[#161124] p-4 shadow-[0_18px_40px_rgba(0,0,0,0.75)]">
                <input
                  type="text"
                  aria-label={t({ zh: "开场主标题", en: "Hero title" })}
                  value={resolvedMeta.title}
                  onChange={(e) =>
                    updateLangDraft((prev) => ({
                      ...prev,
                      meta: { ...(prev.meta ?? {}), title: e.target.value },
                    }))
                  }
                  className={
                    "font-serif-zh w-full rounded-lg border border-white/15 bg-[#100c1b] px-3 py-1.5 text-center text-[32px] font-semibold leading-[1.15] text-[#faf6ee] outline-none focus:border-[#e7b97c] " +
                    (lang === "zh" ? "tracking-[0.02em]" : "tracking-[-0.025em]")
                  }
                />
                <input
                  type="text"
                  aria-label={t({ zh: "开场导语", en: "Hero lead" })}
                  value={resolvedMeta.leadPlain}
                  onChange={(e) =>
                    updateLangDraft((prev) => ({
                      ...prev,
                      meta: { ...(prev.meta ?? {}), lead: e.target.value },
                    }))
                  }
                  className="w-full rounded-lg border border-white/15 bg-[#100c1b] px-3 py-1.5 text-center text-[16px] leading-[1.8] text-[#efe7d8] outline-none focus:border-[#e7b97c]"
                />
              </div>
            ) : (
              <>
                <h1
                  className={
                    "font-serif-zh text-[34px] font-semibold leading-[1.15] text-[#faf6ee] drop-shadow-[0_6px_26px_rgba(6,4,10,0.85)] sm:text-[42px] " +
                    (lang === "zh" ? "tracking-[0.02em]" : "tracking-[-0.025em]")
                  }
                >
                  {resolvedMeta.title}
                </h1>
                <p className="mt-3 text-[17px] leading-[1.8] text-[#efe7d8]/95 drop-shadow-[0_3px_14px_rgba(6,4,10,0.85)]">
                  {renderRuns(resolvedMeta.leadRuns, "lead")}
                </p>
              </>
            )}
            <div className="mt-7 flex justify-center">
              <span
                aria-hidden
                className="block h-10 w-px bg-gradient-to-b from-[#e0ab66]/85 to-transparent"
              />
            </div>
          </div>

          <div
            ref={cueRef}
            className="pointer-events-auto absolute inset-x-0 bottom-4 z-30 flex justify-center gap-6 text-sm text-[#fff4de] [text-shadow:0_1px_4px_#000]"
          >
            <button type="button" className="py-3" onClick={() => scrollToTrackProgress(CHAPTER_ACTS[0].jumpP)}>
              ↓ {t({ zh: "看我的成长短片", en: "Watch my story" })}
            </button>
            <button type="button" className="py-3 underline underline-offset-4" onClick={scrollToTimelineStart}>
              {t({ zh: "直接读故事", en: "Read instead" })} →
            </button>
          </div>

          {/* Integrated Dark-Atmosphere Cinema Captions (lower-left safe zone, strict sans/serif hierarchy) */}
          <div className="pointer-events-none absolute inset-0 z-20">
            {CHAPTER_ACTS.map((act, idx) => {
              const sec = act.sectionId ? sectionById.get(act.sectionId) : null;
              const titleText = sec ? sec.titleText : t(act.stamp);
              const quoteText = act.quote
                ? langDraft?.actQuotes?.[act.id] ?? act.quote[lang]
                : null;
              const ctaText = activeEditMode
                ? t({ zh: "编辑这一章 →", en: "Edit chapter →" })
                : t({ zh: "查看完整故事内容 →", en: "Read the full story →" });

              return (
                <div
                  key={act.id}
                  ref={(el) => {
                    captionRefs.current[idx] = el;
                  }}
                  data-cinema-caption={act.id}
                  style={{ opacity: 0 }}
                  className="absolute bottom-[9vh] left-[clamp(28px,6vw,88px)] max-w-[440px] pr-6 will-change-transform"
                >
                  {activeEditMode && (sec || quoteText !== null) ? (
                    <div className="space-y-2.5 rounded-xl border border-[#e7b97c]/45 bg-[#161124] p-4 shadow-[0_18px_40px_rgba(0,0,0,0.8)]">
                      <div
                        className="text-[12px] font-medium"
                        style={{ color: act.mood.accentColor }}
                      >
                        {t(act.stamp)}
                      </div>
                      {sec ? (
                        <input
                          type="text"
                          value={sec.titleText}
                          onChange={(e) => setChapterField(sec, { title: e.target.value })}
                          className="font-serif-zh w-full rounded border border-white/15 bg-[#100c1b] px-2.5 py-1.5 text-[20px] font-semibold leading-[1.3] text-[#faf6ee] outline-none focus:border-[#e7b97c]"
                        />
                      ) : (
                        <div className="font-serif-zh text-[22px] font-semibold leading-[1.3] text-[#faf6ee]">
                          {titleText}
                        </div>
                      )}
                      {quoteText !== null && (
                        <textarea
                          rows={2}
                          value={quoteText}
                          onChange={(e) =>
                            updateLangDraft((prev) => ({
                              ...prev,
                              actQuotes: {
                                ...(prev.actQuotes ?? {}),
                                [act.id]: e.target.value,
                              },
                            }))
                          }
                          className="w-full rounded border border-white/15 bg-[#100c1b] px-2.5 py-1.5 text-[14.5px] leading-[1.7] text-[#ebe3d4] outline-none focus:border-[#e7b97c]"
                        />
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          sec
                            ? setReaderTarget({ kind: "chapter", sectionId: sec.id })
                            : scrollToTimelineStart()
                        }
                        className="text-[13.5px] text-[#f0c588] underline decoration-white/25 underline-offset-4 hover:text-[#faf6ee]"
                      >
                        {ctaText}
                      </button>
                    </div>
                  ) : (
                    <div
                      className="border-l-2 pl-4"
                      style={{ borderColor: act.mood.accentColor }}
                    >
                      <div
                        className="text-[12px] font-medium"
                        style={{ color: act.mood.accentColor }}
                      >
                        {t(act.stamp)}
                      </div>
                      <h2
                        className={
                          "font-serif-zh mt-1.5 text-[22px] font-semibold leading-[1.3] text-[#faf6ee] drop-shadow-[0_2px_12px_rgba(4,4,10,0.85)] sm:text-[24px] " +
                          (lang === "zh" ? "tracking-[0.01em]" : "tracking-[-0.015em]")
                        }
                      >
                        {titleText}
                      </h2>
                      {quoteText && (
                        <p className="mt-2.5 text-[15px] leading-[1.8] text-[#ebe3d4]/92 drop-shadow-[0_2px_10px_rgba(4,4,10,0.9)]">
                          {quoteText}
                        </p>
                      )}
                      <div className="mt-3.5">
                        <button
                          type="button"
                          onClick={() =>
                            sec
                              ? setReaderTarget({ kind: "chapter", sectionId: sec.id })
                              : scrollToTimelineStart()
                          }
                          className="text-[13.5px] text-[#f0d8b6]/90 underline decoration-white/25 underline-offset-4 transition-colors hover:text-[#faf6ee] hover:decoration-[#f0d8b6]"
                        >
                          {ctaText}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {resolvedMemories.map((mem, idx) => (
              <div
                key={mem.id}
                ref={(el) => {
                  floatingRefs.current[idx] = el;
                }}
                data-floating-caption={mem.id}
                style={{ opacity: 0 }}
                className="pointer-events-none absolute bottom-[9vh] left-[clamp(28px,6vw,88px)] max-w-[460px] pr-6 will-change-transform"
              >
                {activeEditMode ? (
                  <div className="space-y-2 rounded-xl border border-[#e7b97c]/45 bg-[#161124] p-4 shadow-[0_18px_40px_rgba(0,0,0,0.8)]">
                    <input
                      type="text"
                      aria-label={t({ zh: "阶段标记", en: "Stamp" })}
                      value={mem.stampText}
                      onChange={(e) =>
                        updateLangDraft((prev) => ({
                          ...prev,
                          floatingMemories: {
                            ...(prev.floatingMemories ?? {}),
                            [mem.id]: {
                              ...(prev.floatingMemories?.[mem.id] ?? {}),
                              stamp: e.target.value,
                            },
                          },
                        }))
                      }
                      className="w-full rounded border border-white/15 bg-[#100c1b] px-2.5 py-1 text-[12px] font-medium text-[#e7b97c] outline-none focus:border-[#e7b97c]"
                    />
                    <input
                      type="text"
                      aria-label={t({ zh: "画面标题", en: "Scene title" })}
                      value={mem.titleText}
                      onChange={(e) =>
                        updateLangDraft((prev) => ({
                          ...prev,
                          floatingMemories: {
                            ...(prev.floatingMemories ?? {}),
                            [mem.id]: {
                              ...(prev.floatingMemories?.[mem.id] ?? {}),
                              title: e.target.value,
                            },
                          },
                        }))
                      }
                      className={
                        "font-serif-zh w-full rounded border border-white/15 bg-[#100c1b] px-2.5 py-1.5 text-[20px] font-semibold leading-[1.3] text-[#faf6ee] outline-none focus:border-[#e7b97c] " +
                        (lang === "zh" ? "tracking-[0.01em]" : "tracking-[-0.015em]")
                      }
                    />
                    <textarea
                      rows={3}
                      aria-label={t({ zh: "童年片段", en: "Memory prose" })}
                      value={mem.bodyPlain}
                      onChange={(e) =>
                        updateLangDraft((prev) => ({
                          ...prev,
                          floatingMemories: {
                            ...(prev.floatingMemories ?? {}),
                            [mem.id]: {
                              ...(prev.floatingMemories?.[mem.id] ?? {}),
                              body: e.target.value,
                            },
                          },
                        }))
                      }
                      className="w-full rounded border border-white/15 bg-[#100c1b] px-2.5 py-1.5 text-[15px] leading-[1.8] text-[#ebe3d4] outline-none focus:border-[#e7b97c]"
                    />
                  </div>
                ) : (
                  <div className="border-l-2 border-[#e7b97c] pl-4">
                    <div className="text-[12px] font-medium text-[#e7b97c]">
                      {mem.stampText}
                    </div>
                    <h2
                      className={
                        "font-serif-zh mt-1.5 text-[22px] font-semibold leading-[1.3] text-[#faf6ee] drop-shadow-[0_2px_12px_rgba(4,4,10,0.85)] sm:text-[24px] " +
                        (lang === "zh" ? "tracking-[0.01em]" : "tracking-[-0.015em]")
                      }
                    >
                      {mem.titleText}
                    </h2>
                    <p className="mt-2.5 text-[15px] leading-[1.8] text-[#ebe3d4]/94 drop-shadow-[0_2px_10px_rgba(4,4,10,0.9)]">
                      {renderRuns(mem.bodyRuns, `float-${mem.id}`)}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Minimal Right-Edge Cinema Navigation Dots */}
          <nav
            aria-label={t({ zh: "章节导航", en: "Chapters" })}
            className="print-hide pointer-events-auto absolute right-4 top-1/2 z-30 flex -translate-y-1/2 flex-col items-end gap-2.5"
          >
            {CHAPTER_ACTS.map((act, idx) => (
              <button
                key={`dot-${act.id}`}
                ref={(el) => {
                  dotRefs.current[idx] = el;
                }}
                type="button"
                title={t(act.shortNav)}
                aria-label={t(act.shortNav)}
                onClick={() => scrollToTrackProgress(act.jumpP)}
                className="group flex items-center gap-2 rounded-full p-1"
              >
                <span className="pointer-events-none hidden rounded border border-white/10 bg-[#0d0a14]/92 px-2 py-0.5 text-[12px] text-[#faf6ee] opacity-0 transition-opacity group-hover:opacity-100 md:inline">
                  {t(act.shortNav)}
                </span>
                <span className="h-2.5 w-2.5 rounded-full border border-[#e0b06d]/80 bg-transparent transition-all group-data-[active=true]:scale-125 group-data-[active=true]:border-[#faf6ee] group-data-[active=true]:bg-[#e0b06d]" />
              </button>
            ))}
            <button
              ref={(el) => {
                dotRefs.current[CHAPTER_ACTS.length] = el;
              }}
              type="button"
              title={t({ zh: "悬浮故事卡", en: "Story cards" })}
              aria-label={t({ zh: "跳到悬浮故事卡", en: "Jump to story cards" })}
              onClick={scrollToTimelineStart}
              className="group flex items-center gap-2 rounded-full p-1"
            >
              <span className="pointer-events-none hidden rounded border border-white/10 bg-[#0d0a14]/92 px-2 py-0.5 text-[12px] text-[#faf6ee] opacity-0 transition-opacity group-hover:opacity-100 md:inline">
                {t({ zh: "故事卡", en: "Cards" })}
              </span>
              <span className="h-2.5 w-2.5 rounded-[2px] border border-[#e0b06d]/80 bg-transparent transition-all group-data-[active=true]:scale-110 group-data-[active=true]:border-[#faf6ee] group-data-[active=true]:bg-[#c13b2a]" />
            </button>
          </nav>
        </div>
      </div>

      {/* Solid opaque floating chapter cards & Childhood side-story charms over live 3D alley */}
      {floatingTimelineSection}
      {sceneFocusLayer}
      {readerModal}
      {editorDock}
      {tooltipNode}
    </div>
  );
}
