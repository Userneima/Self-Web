"use client";

import { createContext, useContext } from "react";
import type { Lang, T } from "@/lib/lang";

// What every part needs besides config: language, the loaded serif font and
// whether to skip animation.
export type SceneInfo = { lang: Lang; t: (v: T) => string; font: string; reduce: boolean };

export const SceneCtx = createContext<SceneInfo>({ lang: "zh", t: (v) => v.zh, font: "serif", reduce: false });
export const useScene = () => useContext(SceneCtx);
