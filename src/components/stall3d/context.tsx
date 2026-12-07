"use client";

import { createContext, useContext } from "react";
import type { Lang, T } from "@/lib/lang";
import type { DayNightMode } from "./timeOfDay";

// What every part needs besides config: language, the loaded serif font,
// the calligraphy signboard font, whether to skip animation, and the active day/night state + arc progress.
export type SceneInfo = {
  lang: Lang;
  t: (v: T) => string;
  font: string;
  signboardFont: string;
  reduce: boolean;
  mode: DayNightMode;
  isDay: boolean;
  celestialProgress: number; // 0 (left low) -> 0.5 (zenith) -> 1 (right low)
};

export const SceneCtx = createContext<SceneInfo>({
  lang: "zh",
  t: (v) => v.zh,
  font: "serif",
  signboardFont: "serif",
  reduce: false,
  mode: "night",
  isDay: false,
  celestialProgress: 0.25,
});
export const useScene = () => useContext(SceneCtx);
