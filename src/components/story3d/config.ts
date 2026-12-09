import { floatingMemoryCopy, type StoryRun, type StorySceneId } from "@/content/story";
import type { T } from "@/lib/lang";

export type StoryActId = "childhood" | "hometown" | "highschool" | "undergrad" | "grad" | "cards";

export type StoryCameraKeyframe = {
  p: number;
  pos: [number, number, number];
  look: [number, number, number];
};

export type StoryActConfig = {
  id: StoryActId;
  actIndex: number;
  sectionId?: StorySceneId;
  stamp: T;
  shortNav: T;
  quote?: T;
  start: number;
  end: number;
  fadeIn: [number, number];
  dwell: [number, number];
  fadeOut: [number, number];
  jumpP: number;
  mood: {
    bg: string;
    fogColor: string;
    fogNear: number;
    fogFar: number;
    accentColor: string;
  };
  cameraFrames: StoryCameraKeyframe[];
};

export type StoryMemoryConfig = {
  id: "fabrics" | "chess" | "boat" | "snack" | "kindergarten" | "water";
  nodeName:
    | "Artifact_01_Fabrics"
    | "Artifact_02_Chess"
    | "Artifact_03_FoamBoat"
    | "Artifact_04_SnackCaps"
    | "Artifact_05_Kindergarten"
    | "Artifact_06_WaterJugs";
  stamp: T;
  title: T;
  body: { zh: StoryRun[]; en: StoryRun[] };
  /** World-space origin in Three.js meters (converted from Blender (x, z, -y)) where the object rests/rises from. */
  homePos: [number, number, number];
  /** Slight scale multiplier when hovering at the viewer's right shoulder. */
  heroScale: number;
  /** Optional subtle visual effects, e.g. white morning steam puffs over the beanie. */
  hasSteam?: boolean;
  start: number;
  fadeIn: [number, number];
  dwell: [number, number];
  fadeOut: [number, number];
  end: number;
  jumpP: number;
};

export type StoryCutConfig = {
  center: number;
  halfWidth: number;
  color: string;
};

/**
 * All p values below live on one scene timeline (0..1). Act 01's side stories (chess → kindergarten)
 * sit inside MEMORY_SKIP: scrolling jumps over that span behind a dark cut, and only the
 * childhood charm cards open those scenes (see ACCESSORY_SCENES).
 */
export const MEMORY_SKIP = { from: 0.1641, to: 0.4163 };
/** The track ends right after the dark cut into the story-card backdrop (the last STORY_ACTS entry). */
export const TRACK_END_P = 0.9047;
const SCROLL_SPAN = TRACK_END_P - (MEMORY_SKIP.to - MEMORY_SKIP.from);

/** Scroll length of the cinema track; Act 01 keeps its original 820svh pacing inside it. */
export const TRACK_SVH = Math.round(1300 * SCROLL_SPAN);

/** Scroll progress of the track (0..1) → scene timeline p. */
export function scenePFromScroll(s: number): number {
  const x = s * SCROLL_SPAN;
  return x <= MEMORY_SKIP.from ? x : x + (MEMORY_SKIP.to - MEMORY_SKIP.from);
}

/** Scene timeline p → scroll progress of the track; p inside the skipped span maps to the cut. */
export function scrollFromSceneP(p: number): number {
  if (p <= MEMORY_SKIP.from) return p / SCROLL_SPAN;
  if (p < MEMORY_SKIP.to) return MEMORY_SKIP.from / SCROLL_SPAN;
  return Math.min(1, (p - (MEMORY_SKIP.to - MEMORY_SKIP.from)) / SCROLL_SPAN);
}

export const PROLOGUE_RANGE = {
  fadeOutStart: 0.0252,
  fadeOutEnd: 0.0505,
};

export const FLOATING_MEMORIES: StoryMemoryConfig[] = [
  {
    id: "fabrics",
    nodeName: "Artifact_01_Fabrics",
    ...floatingMemoryCopy.fabrics,
    homePos: [-2.6, 0.72, -11.2],
    heroScale: 1.05,
    start: 0.1009,
    fadeIn: [0.1072, 0.1198],
    dwell: [0.1198, 0.1482],
    fadeOut: [0.1482, 0.1608],
    end: 0.164,
    jumpP: 0.1325,
  },
  {
    id: "chess",
    nodeName: "Artifact_02_Chess",
    ...floatingMemoryCopy.chess,
    homePos: [0.2, 0.55, -5.0],
    heroScale: 1.0,
    start: 0.164,
    fadeIn: [0.1703, 0.1829],
    dwell: [0.1829, 0.2113],
    fadeOut: [0.2113, 0.2239],
    end: 0.2271,
    jumpP: 0.1955,
  },
  {
    id: "boat",
    nodeName: "Artifact_03_FoamBoat",
    ...floatingMemoryCopy.boat,
    homePos: [-1.4, 0.85, 5.2],
    heroScale: 1.04,
    start: 0.2271,
    fadeIn: [0.2334, 0.246],
    dwell: [0.246, 0.2744],
    fadeOut: [0.2744, 0.287],
    end: 0.2902,
    jumpP: 0.2586,
  },
  {
    id: "snack",
    nodeName: "Artifact_04_SnackCaps",
    ...floatingMemoryCopy.snack,
    homePos: [0.5, 0.85, 6.6],
    heroScale: 1.0,
    start: 0.2902,
    fadeIn: [0.2965, 0.3091],
    dwell: [0.3091, 0.3375],
    fadeOut: [0.3375, 0.3501],
    end: 0.3532,
    jumpP: 0.3217,
  },
  {
    id: "kindergarten",
    nodeName: "Artifact_05_Kindergarten",
    ...floatingMemoryCopy.kindergarten,
    homePos: [9.8, 0.85, 10.8],
    heroScale: 1.04,
    hasSteam: true,
    start: 0.3532,
    fadeIn: [0.3595, 0.3652],
    dwell: [0.3652, 0.3762],
    fadeOut: [0.3762, 0.3800],
    end: 0.3830,
    jumpP: 0.3706,
  },
  {
    id: "water",
    nodeName: "Artifact_06_WaterJugs",
    ...floatingMemoryCopy.water,
    homePos: [11.6, 0.8, 9.6],
    heroScale: 1.08,
    start: 0.3840,
    fadeIn: [0.3880, 0.3940],
    dwell: [0.3940, 0.4060],
    fadeOut: [0.4060, 0.4100],
    end: 0.4132,
    jumpP: 0.4000,
  },
];

/** Childhood charm card id (content/story.ts) → the Act 01 scenes it opens, played in order. */
export const ACCESSORY_SCENES: Record<string, StoryMemoryConfig["id"][]> = {
  "scrap-friends": ["chess", "boat"],
  "meat-bone": ["snack"],
  "kindergarten-buddy": ["kindergarten"],
  "kindergarten-rival": ["kindergarten"],
  "water-punishment": ["water"],
};

export const STORY_ACTS: StoryActConfig[] = [
  {
    id: "childhood",
    actIndex: 0,
    sectionId: "childhood",
    stamp: {
      zh: "01 · 2003–2009 · 石家庄",
      en: "01 · 2003–2009 · Shijiazhuang",
    },
    shortNav: {
      zh: "01 石家庄",
      en: "01 Shijiazhuang",
    },
    start: 0.0,
    end: 0.4163,
    fadeIn: [0.0536, 0.0662],
    dwell: [0.0662, 0.0915],
    fadeOut: [0.0915, 0.1041],
    jumpP: 0.0757,
    mood: {
      bg: "#16111c",
      fogColor: "#1b1420",
      fogNear: 28.0,
      fogFar: 92.0,
      accentColor: "#e7b97c",
    },
    cameraFrames: [
      { p: 0.0, pos: [24.0, 9.5, 22.0], look: [-2.0, 2.4, 2.0] },
      { p: 0.0505, pos: [9.2, 4.5, 5.2], look: [-3.0, 2.0, -3.5] },
      { p: 0.082, pos: [-2.6, 2.75, -3.7], look: [-3.0, 1.85, -14.2] },
      { p: 0.1325, pos: [-4.2, 2.45, -6.0], look: [-2.4, 1.50, -14.5] },
      // Match cut into Act 02: push up into the workshop window with the moon in it (COURTYARD_MOON)
      // just before the scroll jumps to Wenzhou.
      { p: 0.1641, pos: [-5.45, 3.75, -15.4], look: [-5.6, 4.35, -19.2] },
      { p: 0.1955, pos: [-2.4, 2.0, -2.2], look: [-3.2, 1.55, 4.8] },
      { p: 0.2586, pos: [-2.8, 2.0, 4.8], look: [-3.8, 1.9, 14.5] },
      { p: 0.3217, pos: [1.0, 2.55, 6.8], look: [-3.8, 2.2, 16.0] },
      { p: 0.3848, pos: [9.6, 2.85, 11.8], look: [16.2, 2.5, 10.5] },
      { p: 0.4163, pos: [10.8, 2.95, 11.4], look: [16.4, 2.6, 10.5] },
    ],
  },
  {
    id: "hometown",
    actIndex: 1,
    sectionId: "hometown",
    stamp: {
      zh: "02 · 2009–2018 · 温州",
      en: "02 · 2009–2018 · Wenzhou",
    },
    shortNav: {
      zh: "02 温州",
      en: "02 Wenzhou",
    },
    quote: {
      zh: "上小学后我离开了石家庄，回到温州老家村里的学校。小学那几年，照顾我的人前后换了七八次；到了初中，家庭和学校的双重压迫，进入了我人生中最黑暗的时期。",
      en: "When elementary school started, I left Shijiazhuang for a village school in Wenzhou, where my caregiver changed seven or eight times; in middle school, pressure from both home and school pushed me into the darkest stretch of my life.",
    },
    start: 0.4163,
    end: 0.5425,
    fadeIn: [0.4352, 0.4542],
    dwell: [0.4542, 0.511],
    fadeOut: [0.511, 0.5267],
    jumpP: 0.4731,
    mood: {
      bg: "#0b111c",
      fogColor: "#0b111c",
      fogNear: 2.8,
      fogFar: 8.6,
      accentColor: "#9ab8de",
    },
    cameraFrames: [
      // Match cut from Act 01: open on the moon through the rain window, then pull back into the room.
      { p: 0.4163, pos: [-0.94, 1.86, -1.75], look: [-0.95, 2.05, -4.35] },
      { p: 0.4352, pos: [0.52, 1.34, 1.82], look: [-0.05, 1.1, -1.65] },
      { p: 0.4668, pos: [0.22, 1.28, 1.45], look: [-0.28, 1.06, -1.65] },
      { p: 0.511, pos: [-0.24, 1.16, 0.92], look: [-0.78, 0.98, -1.65] },
      // Match cut into Act 03: push down onto the notebook on the desk.
      { p: 0.5425, pos: [-0.98, 1.22, -1.12], look: [-1.0, 0.77, -1.5] },
    ],
  },
  {
    id: "highschool",
    actIndex: 2,
    sectionId: "highschool",
    stamp: {
      zh: "03 · 2018–2021 · 高中",
      en: "03 · 2018–2021 · High School",
    },
    shortNav: {
      zh: "03 高中",
      en: "03 High School",
    },
    quote: {
      zh: "初中的痛苦让我渴望独立，也意识到一定要读好书，于是我放下了从五年级就开始学的素描，转头全心投入文化课。",
      en: "The pain of middle school made me long for independence, and made one thing clear: I had to do well academically. So I put down sketching, which I had practiced since fifth grade, and went all in on coursework.",
    },
    start: 0.5425,
    end: 0.6579,
    fadeIn: [0.5598, 0.5771],
    dwell: [0.5771, 0.629],
    fadeOut: [0.629, 0.6435],
    jumpP: 0.5944,
    mood: {
      bg: "#0c0f1d",
      fogColor: "#0c0f1d",
      fogNear: 4.5,
      fogFar: 12.0,
      accentColor: "#e3c07e",
    },
    cameraFrames: [
      // Match cut from Act 02: open on the desk top under the lamp, then pull back.
      { p: 0.5425, pos: [1.05, 1.55, -0.6], look: [1.05, 0.77, -1.25] },
      { p: 0.5598, pos: [-0.6, 1.6, 2.4], look: [-0.9, 1.15, -1.2] },
      { p: 0.5887, pos: [-0.1, 1.55, 2.4], look: [0.15, 1.1, -1.4] },
      { p: 0.629, pos: [0.3, 1.45, 1.7], look: [0.65, 1.15, -1.6] },
      // Match cut into Act 04: the blank board on the easel he put down, framed below its dust cloth.
      { p: 0.6579, pos: [-1.0, 0.92, 0.55], look: [-1.52, 0.98, -0.88] },
    ],
  },
  {
    id: "undergrad",
    actIndex: 3,
    sectionId: "undergrad",
    stamp: {
      zh: "04 · 2021–2025 · 大学",
      en: "04 · 2021–2025 · Undergrad",
    },
    shortNav: {
      zh: "04 大学",
      en: "04 Undergrad",
    },
    quote: {
      zh: "来到大学，我在大一就定下来一个原则，那就是学习四年后毕业了也不会被淘汰的东西。",
      en: "Starting freshman year, I set one rule for myself: invest in things that won't be obsolete by the time I graduate four years later.",
    },
    start: 0.6579,
    end: 0.7733,
    fadeIn: [0.6752, 0.6925],
    dwell: [0.6925, 0.7445],
    fadeOut: [0.7445, 0.7589],
    jumpP: 0.7098,
    mood: {
      bg: "#0e1422",
      fogColor: "#0e1422",
      fogNear: 4.5,
      fogFar: 13.0,
      accentColor: "#9cc8b4",
    },
    cameraFrames: [
      // Match cut from Act 03: open on the sketch on his drawing tablet, then pull back.
      { p: 0.6579, pos: [-1.2, 1.3, -0.2], look: [-1.33, 0.78, -0.35] },
      { p: 0.6752, pos: [0.6, 1.65, 2.25], look: [0.0, 1.45, -2.3] },
      { p: 0.7041, pos: [0.4, 1.55, 1.8], look: [-1.0, 1.1, -0.6] },
      { p: 0.7445, pos: [0.0, 1.45, 1.2], look: [-1.35, 1.0, -0.4] },
      // Match cut into Act 05: push in on the laptop screen.
      { p: 0.7733, pos: [-1.0, 0.98, 0.22], look: [-1.51, 0.88, 0.2] },
    ],
  },
  {
    id: "grad",
    actIndex: 4,
    sectionId: "grad",
    stamp: {
      zh: "05 · 2025–至今 · 研究生",
      en: "05 · 2025–Present · Grad School",
    },
    shortNav: {
      zh: "05 研究生",
      en: "05 Grad School",
    },
    quote: {
      zh: "在研一的第一个寒假，我接触到了 agent，那种快速的正反馈和想法落地的爽感让我欲罢不能，自此开始了飞速的成长。",
      en: "During my first winter break in grad school, I ran into an agent. That immediate feedback loop and seeing an idea turn real hooked me completely, and I've been growing fast ever since.",
    },
    start: 0.7733,
    end: 0.8887,
    fadeIn: [0.7906, 0.8079],
    dwell: [0.8079, 0.8599],
    fadeOut: [0.8599, 0.8743],
    jumpP: 0.8252,
    mood: {
      bg: "#0d0e1b",
      fogColor: "#0d0e1b",
      fogNear: 4.5,
      fogFar: 12.0,
      accentColor: "#a9b9ff",
    },
    cameraFrames: [
      // Match cut from Act 04: open on the agent terminal, then pull back.
      { p: 0.7733, pos: [-0.34, 1.11, -0.68], look: [-0.35, 1.1, -1.53] },
      { p: 0.7906, pos: [0.1, 1.3, 0.15], look: [0.0, 1.1, -1.6] },
      { p: 0.8195, pos: [0.35, 1.45, 1.1], look: [0.05, 1.05, -1.4] },
      { p: 0.8599, pos: [0.4, 1.55, 1.9], look: [0.6, 0.9, -0.6] },
      { p: 0.8887, pos: [0.3, 1.6, 2.25], look: [1.3, 0.6, 0.1] },
    ],
  },
  {
    // Not a chapter: the night-alley backdrop behind the floating story cards. No caption, no nav dot.
    id: "cards",
    actIndex: 5,
    stamp: { zh: "故事卡", en: "Story cards" },
    shortNav: { zh: "故事卡", en: "Story cards" },
    start: 0.8887,
    end: 1.0,
    fadeIn: [1.0, 1.0],
    dwell: [1.0, 1.0],
    fadeOut: [1.0, 1.0],
    jumpP: TRACK_END_P,
    mood: {
      bg: "#141020",
      fogColor: "#141020",
      fogNear: 9.0,
      fogFar: 32.0,
      accentColor: "#f2ba7a",
    },
    cameraFrames: [
      { p: 0.8887, pos: [0.0, 1.96, 7.5], look: [0.0, 1.88, 0.0] },
      { p: 1.0, pos: [0.0, 1.96, 7.5], look: [0.0, 1.88, 0.0] },
    ],
  },
];

/** The five life chapters shown as cinema captions and nav dots (everything but the card backdrop). */
export const CHAPTER_ACTS = STORY_ACTS.filter((act) => act.sectionId);

/** Index into STORY_ACTS of the act that owns track progress `p`. */
export function actIndexAt(p: number): number {
  const idx = STORY_ACTS.findIndex((act) => p < act.end);
  return idx === -1 ? STORY_ACTS.length - 1 : idx;
}

export const TIMELINE_CAMERA_FRAMES: StoryCameraKeyframe[] = [
  { p: 0.0, pos: [0.0, 1.96, 7.5], look: [0.0, 1.88, 0.0] },
  { p: 0.35, pos: [-2.1, 2.45, 8.8], look: [0.15, 1.95, -0.3] },
  { p: 0.7, pos: [1.9, 2.75, 9.3], look: [-0.15, 1.9, -0.5] },
  { p: 1.0, pos: [0.3, 2.55, 8.9], look: [0.0, 1.95, -0.2] },
];

/**
 * Dark cuts left on the timeline. Chapter seams no longer go through black: each act ends pushed in on
 * an object and the next opens on a matching one (see cameraFrames), and StreetScene dissolves a
 * snapshot of the last frame over the first (MATCH_CUT_DISSOLVE_MS). Only the story-card backdrop keeps one.
 */
export const STORY_CUTS: StoryCutConfig[] = [
  { center: 0.8887, halfWidth: 0.016, color: "#090812" },
];

/** How long the snapshot of the outgoing act fades over the incoming one at a chapter seam. */
export const MATCH_CUT_DISSOLVE_MS = 650;

/**
 * Moon seen in the workshop's back-wall window at the end of Act 01, sized to match the moon Act 02
 * opens on (both about 0.055 of the camera distance). Sits just inside the glass of the left window.
 */
export const COURTYARD_MOON = { pos: [-5.6, 4.35, -19.12] as [number, number, number], radius: 0.21 };
