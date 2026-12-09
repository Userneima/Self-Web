"use client";

import { useCallback, useEffect, useRef, useState, type MutableRefObject } from "react";
import { FLOATING_MEMORIES, type StoryMemoryConfig } from "@/components/story3d/config";

type MemoryId = StoryMemoryConfig["id"];

export type SceneFocus = {
  accessoryId: string;
  memoryIds: MemoryId[];
  idx: number;
};

const memoryById = (id: MemoryId) => FLOATING_MEMORIES.find((m) => m.id === id)!;

const easeInOut = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

const nextFrames = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));

/**
 * Plays an Act 01 side story on demand: a quick frosted blur hides the scene swap (no blackout),
 * the full text shows at once, and the camera glides into that memory while page scrolling is
 * paused. Closing blurs back to wherever the page was scrolled.
 */
export function useSceneFocus({
  progressRef,
  focusActiveRef,
  resyncRef,
  curtainRef,
}: {
  progressRef: MutableRefObject<number>;
  /** While true, the scroll loop must leave progressRef alone. */
  focusActiveRef: MutableRefObject<boolean>;
  /** Re-reads scroll position into progressRef after the scene closes. */
  resyncRef: MutableRefObject<(() => void) | null>;
  curtainRef: MutableRefObject<HTMLDivElement | null>;
}) {
  const [focus, setFocus] = useState<SceneFocus | null>(null);
  const animRef = useRef(0);
  const busyRef = useRef(false);
  const sessionRef = useRef(0);

  const fadeCurtain = useCallback(
    (opacity: number, ms: number) =>
      new Promise<void>((resolve) => {
        const el = curtainRef.current;
        if (el) {
          el.style.transition = `opacity ${ms}ms ease`;
          el.style.opacity = String(opacity);
        }
        window.setTimeout(resolve, ms);
      }),
    [curtainRef],
  );

  const tweenP = useCallback(
    (from: number, to: number, ms: number) =>
      new Promise<void>((resolve) => {
        const t0 = performance.now();
        const step = (now: number) => {
          const k = Math.min(1, (now - t0) / ms);
          progressRef.current = from + (to - from) * easeInOut(k);
          if (k < 1) {
            animRef.current = requestAnimationFrame(step);
          } else {
            animRef.current = 0;
            resolve();
          }
        };
        animRef.current = requestAnimationFrame(step);
      }),
    [progressRef],
  );

  const open = useCallback(
    async (accessoryId: string, memoryIds: MemoryId[]) => {
      if (busyRef.current || memoryIds.length === 0) return;
      busyRef.current = true;
      await fadeCurtain(1, 160);
      focusActiveRef.current = true;
      document.documentElement.style.overflow = "hidden";
      const mem = memoryById(memoryIds[0]);
      progressRef.current = mem.fadeIn[0];
      setFocus({ accessoryId, memoryIds, idx: 0 });
      await nextFrames();
      void fadeCurtain(0, 700);
      await tweenP(mem.fadeIn[0], mem.jumpP, 1700);
      busyRef.current = false;

      // One card can span several objects (chess → foam boat): the full text stays put while
      // the camera lingers, then glides on to the next object by itself.
      const session = sessionRef.current;
      for (let i = 1; i < memoryIds.length; i += 1) {
        await new Promise((resolve) => window.setTimeout(resolve, 3200));
        if (sessionRef.current !== session) return;
        setFocus((f) => (f ? { ...f, idx: i } : f));
        await tweenP(memoryById(memoryIds[i - 1]).jumpP, memoryById(memoryIds[i]).jumpP, 2400);
      }
    },
    [fadeCurtain, focusActiveRef, progressRef, tweenP],
  );

  const close = useCallback(async () => {
    if (!focus) return;
    sessionRef.current += 1;
    if (animRef.current) {
      cancelAnimationFrame(animRef.current);
      animRef.current = 0;
    }
    busyRef.current = true;
    await fadeCurtain(1, 160);
    setFocus(null);
    document.documentElement.style.overflow = "";
    focusActiveRef.current = false;
    resyncRef.current?.();
    await nextFrames();
    await fadeCurtain(0, 450);
    busyRef.current = false;
  }, [fadeCurtain, focus, focusActiveRef, resyncRef]);

  /** Drop the focus at once, e.g. when the 3D layer goes away (reduced motion turned on, narrow window). */
  const reset = useCallback(() => {
    sessionRef.current += 1;
    if (animRef.current) {
      cancelAnimationFrame(animRef.current);
      animRef.current = 0;
    }
    busyRef.current = false;
    setFocus(null);
    document.documentElement.style.overflow = "";
    focusActiveRef.current = false;
    const el = curtainRef.current;
    if (el) {
      el.style.transition = "";
      el.style.opacity = "0";
    }
  }, [curtainRef, focusActiveRef]);

  useEffect(
    () => () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
      document.documentElement.style.overflow = "";
      focusActiveRef.current = false;
    },
    [focusActiveRef],
  );

  return { focus, open, close, reset };
}
