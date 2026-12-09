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
  id: "fabrics" | "chess" | "boat" | "snack" | "kindergarten" | "dogs" | "water";
  nodeName:
    | "Artifact_01_Fabrics"
    | "Artifact_02_Chess"
    | "Artifact_03_FoamBoat"
    | "Artifact_04_SnackCaps"
    | "Artifact_05_Kindergarten"
    | "Artifact_06_WaterJugs"
    | "Artifact_07_DogCages";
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
/**
 * Portrait screens (phones) show a crop of the landscape shot. The camera renders as if on a
 * designAspect-wide screen `zoom` times the phone's height (below 1 pulls back, so the crop keeps
 * about half the desktop width), the phone shows the slice around centerX, and the shot's middle
 * lands at subjectY from the top: model above, captions below. Seams ease back to a plain
 * full-height frame so the bridge object still fills the screen at the cut.
 */
export const PORTRAIT_FRAME = {
  maxAspect: 0.8, // width / height below this counts as portrait
  designAspect: 1.6,
  zoom: 0.6,
  centerX: 0.52,
  subjectY: 0.38,
};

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
    fadeIn: [0.3560, 0.3585],
    dwell: [0.3585, 0.3640],
    fadeOut: [0.3640, 0.3660],
    end: 0.3681,
    jumpP: 0.3612,
  },
  {
    id: "dogs",
    nodeName: "Artifact_07_DogCages",
    ...floatingMemoryCopy.dogs,
    homePos: [10.7, 0.85, 10.2],
    heroScale: 1.0,
    start: 0.3681,
    fadeIn: [0.3705, 0.3730],
    dwell: [0.3730, 0.3790],
    fadeOut: [0.3790, 0.3810],
    end: 0.3830,
    jumpP: 0.3760,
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
  "kindergarten-rival": ["dogs"],
  "water-punishment": ["water"],
};

type Vec3 = [number, number, number];

/** A flat surface the camera can frame square-on: its centre, outward normal and the direction that is "up" in its picture. */
export type BridgeSurface = { center: Vec3; normal: Vec3; up: Vec3 };

/**
 * Bridge objects. Each chapter ends closing in on one of these until it fills the screen; the cut lands on its
 * twin in the next room (see STORY_FLIGHTS), and the next chapter pulls back from it. Coordinates are local to
 * the act that owns the surface (BRIDGE_ACT); ACT_ORIGINS places each act in the shared world.
 */
export const BRIDGE_MOON_RADIUS = 0.12;
export const BRIDGES = {
  /** Moon in the left back-wall window of the Act 01 workshop. */
  moonCourtyard: { center: [-5.6, 4.35, -19.12], normal: [0, 0, 1], up: [0, 1, 0] },
  /** The same moon outside the rainy Wenzhou window. */
  moonWenzhou: { center: [-0.95, 2.05, -4.34], normal: [0, 0, 1], up: [0, 1, 0] },
  /** Open notebook on the Wenzhou desk (desk yaw 0.08 + notebook yaw -0.14). */
  notebookWenzhou: { center: [-0.995, 0.773, -1.454], normal: [0, 1, 0], up: [0.06, 0, -0.998] },
  /** The same notebook, carried to the high-school desk under the lamp. */
  notebookHighschool: { center: [0.15, 0.773, -1.37], normal: [0, 1, 0], up: [0.06, 0, -0.998] },
  /** Sketch pinned on the high-school easel board (twice the tablet's size, so framed from twice as far). */
  sketchEasel: { center: [-1.544, 1.152, -0.901], normal: [0.29, 0.12, 0.95], up: [-0.035, 0.993, -0.115] },
  /** The same sketch on his drawing tablet in the dorm. */
  sketchTablet: { center: [-1.33, 0.781, -0.35], normal: [0, 1, 0], up: [0, 0, -1] },
  /** Vocabulary app on the dorm laptop. */
  laptopDorm: { center: [-1.512, 0.88, 0.2], normal: [0.97, 0.25, 0], up: [-0.25, 0.97, 0] },
  /** The same app on the laptop at his grad-school desk. */
  laptopGrad: { center: [1.097, 0.88, -1.432], normal: [-0.33, -0.25, 0.91], up: [-0.085, 0.968, 0.235] },
} satisfies Record<string, BridgeSurface>;
export type BridgeKey = keyof typeof BRIDGES;

/** Size of the sketch on the tablet screen; the easel copy is twice this. */
export const BRIDGE_SKETCH_SIZE: [number, number] = [0.223, 0.315];
/** Visible size of the vocabulary app on both laptop screens. */
export const BRIDGE_APP_SIZE: [number, number] = [0.3, 0.19];

/** Camera pose framing a bridge surface from `dist`, tipped by `tilt` radians toward the bottom of its picture. */
export function bridgeShot(s: BridgeSurface, dist: number, tilt = 0): { pos: Vec3; look: Vec3 } {
  const n = s.normal;
  const nl = Math.hypot(n[0], n[1], n[2]);
  const ul = Math.hypot(s.up[0], s.up[1], s.up[2]);
  const a = (dist * Math.cos(tilt)) / nl;
  const b = (dist * Math.sin(tilt)) / ul;
  return {
    pos: [0, 1, 2].map((i) => s.center[i] + n[i] * a - s.up[i] * b) as Vec3,
    look: [...s.center] as Vec3,
  };
}

/** How each bridge is framed (distance, tilt) and how big the carried copy is there. */
export const BRIDGE_SHOTS: Record<BridgeKey, { dist: number; tilt: number; scale: number }> = {
  moonCourtyard: { dist: 1.3, tilt: 0, scale: 1 },
  moonWenzhou: { dist: 1.3, tilt: 0, scale: 1 },
  // Steeper than the other desk shots so the high-school chair back stays out of frame.
  notebookWenzhou: { dist: 0.4, tilt: 0.2, scale: 1 },
  notebookHighschool: { dist: 0.4, tilt: 0.2, scale: 1 },
  // Tipped: a straight-down camera spins with the smallest sideways sway.
  sketchEasel: { dist: 0.6, tilt: 0.3, scale: 2 },
  sketchTablet: { dist: 0.3, tilt: 0.3, scale: 1 },
  laptopDorm: { dist: 0.34, tilt: 0, scale: 1 },
  laptopGrad: { dist: 0.34, tilt: 0, scale: 1 },
};

/** Which act's room each bridge sits in. */
export const BRIDGE_ACT: Record<BridgeKey, number> = {
  moonCourtyard: 0,
  moonWenzhou: 1,
  notebookWenzhou: 1,
  notebookHighschool: 2,
  sketchEasel: 2,
  sketchTablet: 3,
  laptopDorm: 3,
  laptopGrad: 4,
};

function shot(key: BridgeKey) {
  const { dist, tilt } = BRIDGE_SHOTS[key];
  return bridgeShot(BRIDGES[key], dist, tilt);
}

/** Act 01 side-story holds: the camera rests here while that object floats in front of it. */
const MEMORY_SHOTS = {
  chess: { pos: [-2.4, 2.0, -2.2], look: [-3.2, 1.55, 4.8] },
  boat: { pos: [-2.8, 2.0, 4.8], look: [-3.8, 1.9, 14.5] },
  snack: { pos: [1.0, 2.55, 6.8], look: [-3.8, 2.2, 16.0] },
} satisfies Record<string, { pos: Vec3; look: Vec3 }>;

/**
 * Where a side story's card opens: a step back and a little up from its hold, so opening the card is a short
 * push-in instead of the camera rushing over from the previous object.
 */
function memoryApproach(key: keyof typeof MEMORY_SHOTS, back = 0.9, lift = 0.12) {
  const { pos, look } = MEMORY_SHOTS[key];
  const d = [0, 1, 2].map((i) => pos[i] - look[i]);
  const len = Math.hypot(d[0], d[1], d[2]);
  return {
    pos: [0, 1, 2].map((i) => pos[i] + (d[i] / len) * back + (i === 1 ? lift : 0)) as Vec3,
    look: [...look] as Vec3,
  };
}

/**
 * Where each act's set sits in the one shared world (act-local + origin = world). The Wenzhou room hangs in the
 * night straight beyond the courtyard workshop window; the later rooms
 * follow to its right, each a little higher.
 */
const WENZHOU_ORIGIN: Vec3 = [
  BRIDGES.moonCourtyard.center[0] - BRIDGES.moonWenzhou.center[0],
  BRIDGES.moonCourtyard.center[1] - BRIDGES.moonWenzhou.center[1],
  BRIDGES.moonCourtyard.center[2] - BRIDGES.moonWenzhou.center[2] - 24,
];
const ROOM_STEP: Vec3 = [9, 0.7, 0];
export const ACT_ORIGINS: Vec3[] = [
  [0, 0, 0],
  WENZHOU_ORIGIN,
  [0, 1, 2].map((i) => WENZHOU_ORIGIN[i] + ROOM_STEP[i]) as Vec3,
  [0, 1, 2].map((i) => WENZHOU_ORIGIN[i] + ROOM_STEP[i] * 2) as Vec3,
  [0, 1, 2].map((i) => WENZHOU_ORIGIN[i] + ROOM_STEP[i] * 3) as Vec3,
  [0, 0, 0],
];

export type StoryFlight = {
  from: number;
  to: number;
  fromAct: number;
  toAct: number;
  a: BridgeKey;
  b: BridgeKey;
  /** Hide the outgoing set while the camera closes in (the courtyard: its moon shot is already all night sky). */
  hideFromAct?: boolean;
  /** Background while closing in, when it differs from the outgoing act's. */
  bgFrom?: string;
};

/** How long (in scene progress) the camera holds on a bridge before a seam starts and after it ends. */
const BRIDGE_HOLD = 0.008;

/**
 * Chapter seams. The camera closes in on the bridge object until it fills the screen, cuts to its twin in the
 * next room at the same full-screen framing (FLIGHT_CUT), then pulls back to reveal the new room. Act 01's seam
 * starts right after the scroll jumps over MEMORY_SKIP; the others straddle the act boundary.
 */
export const STORY_FLIGHTS: StoryFlight[] = [
  { from: 0.4163, to: 0.4563, fromAct: 0, toAct: 1, a: "moonCourtyard", b: "moonWenzhou", hideFromAct: true, bgFrom: "#070d18" },
  { from: 0.5225, to: 0.5625, fromAct: 1, toAct: 2, a: "notebookWenzhou", b: "notebookHighschool" },
  { from: 0.6379, to: 0.6779, fromAct: 2, toAct: 3, a: "sketchEasel", b: "sketchTablet" },
  { from: 0.7533, to: 0.7933, fromAct: 3, toAct: 4, a: "laptopDorm", b: "laptopGrad" },
];
/** Seam progress at which the full-screen object swaps rooms. */
export const FLIGHT_CUT = 0.5;

export function flightAt(p: number): { flight: StoryFlight; t: number } | null {
  for (const flight of STORY_FLIGHTS) {
    if (p >= flight.from && p <= flight.to) return { flight, t: (p - flight.from) / (flight.to - flight.from) };
  }
  return null;
}

/** Whether a room's own copy of a bridge object shows: hidden for the whole seam, while the shared copy stands in. */
export function bridgeTwinVisible(key: BridgeKey, p: number): boolean {
  for (const f of STORY_FLIGHTS) {
    if (f.a === key) return p < f.from;
    if (f.b === key) return p > f.to;
  }
  return true;
}

/** Whether act `i`'s set is drawn at progress `p`: during a seam, the outgoing room before the cut, the incoming one after. */
export function actVisible(i: number, p: number): boolean {
  const hit = flightAt(p);
  if (hit) {
    if (hit.t < FLIGHT_CUT) return hit.flight.fromAct === i && !hit.flight.hideFromAct;
    return hit.flight.toAct === i;
  }
  return actIndexAt(p) === i;
}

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
      // The moon in the workshop window, held until the scroll jumps to the seam into Wenzhou.
      { p: 0.1641 - BRIDGE_HOLD, ...shot("moonCourtyard") },
      { p: 0.1641, ...shot("moonCourtyard") },
      // Side stories (only reached from their cards): each card opens on its approach and pushes in to the hold.
      { p: 0.1703, ...memoryApproach("chess") },
      { p: 0.1955, ...MEMORY_SHOTS.chess },
      // Chess → foam boat rises over the 2.35 m yard fence beside the small gate instead of grazing its pier.
      { p: 0.209, pos: [-2.6, 3.0, 1.8], look: [-3.4, 1.8, 9.0] },
      { p: 0.2225, pos: [-2.68, 2.85, 3.0], look: [-3.6, 1.85, 11.5] },
      { p: 0.2334, ...memoryApproach("boat") },
      { p: 0.2586, ...MEMORY_SHOTS.boat },
      { p: 0.2965, ...memoryApproach("snack") },
      { p: 0.3217, ...MEMORY_SHOTS.snack },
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
    fadeIn: [0.4643, 0.4763],
    dwell: [0.4763, 0.498],
    fadeOut: [0.498, 0.5145],
    jumpP: 0.485,
    mood: {
      bg: "#0b111c",
      fogColor: "#0b111c",
      fogNear: 2.8,
      fogFar: 8.6,
      accentColor: "#9ab8de",
    },
    cameraFrames: [
      // Landed from Act 01: the moon through the rain window, then pull back into the room.
      { p: 0.4563, ...shot("moonWenzhou") },
      { p: 0.4563 + BRIDGE_HOLD, ...shot("moonWenzhou") },
      // Straight back through the middle upper pane (between the mullions) before turning into the room.
      { p: 0.4683, pos: [-0.95, 2.0, -1.65], look: [-0.95, 2.05, -4.34] },
      { p: 0.4723, pos: [0.52, 1.34, 1.82], look: [-0.05, 1.1, -1.65] },
      { p: 0.485, pos: [0.22, 1.28, 1.45], look: [-0.28, 1.06, -1.65] },
      { p: 0.498, pos: [-0.24, 1.16, 0.92], look: [-0.78, 0.98, -1.65] },
      // Down onto the open notebook; the seam closes in on it and cuts to the high-school desk.
      { p: 0.5225 - BRIDGE_HOLD, ...shot("notebookWenzhou") },
      { p: 0.5225, ...shot("notebookWenzhou") },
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
    fadeIn: [0.5705, 0.5805],
    dwell: [0.5805, 0.62],
    fadeOut: [0.62, 0.6299],
    jumpP: 0.5944,
    mood: {
      bg: "#0c0f1d",
      fogColor: "#0c0f1d",
      fogNear: 4.5,
      fogFar: 12.0,
      accentColor: "#e3c07e",
    },
    cameraFrames: [
      // Landed from Act 02: the same notebook, now on the desk under the lamp, then pull back.
      { p: 0.5625, ...shot("notebookHighschool") },
      { p: 0.5625 + BRIDGE_HOLD, ...shot("notebookHighschool") },
      { p: 0.5805, pos: [-0.6, 1.6, 2.4], look: [-0.9, 1.15, -1.2] },
      { p: 0.5925, pos: [-0.1, 1.55, 2.4], look: [0.15, 1.1, -1.4] },
      { p: 0.62, pos: [0.3, 1.45, 1.7], look: [0.65, 1.15, -1.6] },
      // The sketch on the easel, approached square-on from across the room so the easel legs stay beside it;
      // the seam closes in on it and cuts to his drawing tablet in the dorm.
      { p: 0.6262, pos: [-1.11, 1.33, 0.52], look: [-1.544, 1.152, -0.901] },
      { p: 0.6379 - BRIDGE_HOLD, ...shot("sketchEasel") },
      { p: 0.6379, ...shot("sketchEasel") },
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
    fadeIn: [0.6859, 0.6959],
    dwell: [0.6959, 0.733],
    fadeOut: [0.733, 0.7453],
    jumpP: 0.7098,
    mood: {
      bg: "#0e1422",
      fogColor: "#0e1422",
      fogNear: 4.5,
      fogFar: 13.0,
      accentColor: "#9cc8b4",
    },
    cameraFrames: [
      // Landed from Act 03: the same sketch on his drawing tablet, then pull back.
      { p: 0.6779, ...shot("sketchTablet") },
      { p: 0.6779 + BRIDGE_HOLD, ...shot("sketchTablet") },
      // Rise straight up off the tablet first, clear of the things on the desk.
      { p: 0.6899, pos: [-1.2, 1.42, 0.25], look: [-1.33, 0.78, -0.35] },
      { p: 0.6959, pos: [0.6, 1.65, 2.25], look: [0.0, 1.45, -2.3] },
      { p: 0.708, pos: [0.4, 1.55, 1.8], look: [-1.0, 1.1, -0.6] },
      { p: 0.733, pos: [0.0, 1.45, 1.2], look: [-1.35, 1.0, -0.4] },
      // The vocabulary app on his laptop; the seam closes in on it and cuts to the laptop at his grad desk.
      { p: 0.7533 - BRIDGE_HOLD, ...shot("laptopDorm") },
      { p: 0.7533, ...shot("laptopDorm") },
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
    fadeIn: [0.8013, 0.8113],
    dwell: [0.8113, 0.8599],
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
      // Landed from Act 04: the same app on the laptop at his grad desk, then pull back to the agents.
      { p: 0.7933, ...shot("laptopGrad") },
      { p: 0.7933 + BRIDGE_HOLD, ...shot("laptopGrad") },
      // Back off the laptop along its screen before swinging to the monitors, clear of the left one.
      { p: 0.8053, pos: [0.8, 1.05, -0.55], look: [1.097, 0.88, -1.432] },
      { p: 0.8113, pos: [0.1, 1.3, 0.15], look: [0.0, 1.1, -1.6] },
      { p: 0.825, pos: [0.35, 1.45, 1.1], look: [0.05, 1.05, -1.4] },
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

/**
 * Caption windows the scroll track passes through: the five chapters plus Act 01's fabrics story
 * (the other side stories sit inside MEMORY_SKIP). Their fully shown spans take DWELL_STRETCH
 * times more scroll than the camera moves, so a flick does not carry the reader past the text.
 */
export const TRACK_CAPTIONS: { fadeIn: [number, number]; dwell: [number, number]; fadeOut: [number, number] }[] = [
  ...CHAPTER_ACTS,
  ...FLOATING_MEMORIES,
].filter((w) => w.dwell[1] <= MEMORY_SKIP.from || (w.dwell[0] >= MEMORY_SKIP.to && w.dwell[1] <= TRACK_END_P));
const DWELL_STRETCH = 2.5;

/** Scene timeline split into pieces with their scroll weight (0 = jumped over, >1 = slowed down). */
const SCROLL_PIECES = (() => {
  const cuts = new Set<number>([0, MEMORY_SKIP.from, MEMORY_SKIP.to, TRACK_END_P]);
  TRACK_CAPTIONS.forEach((w) => w.dwell.forEach((p) => cuts.add(p)));
  const sorted = [...cuts].sort((a, b) => a - b);
  let len = 0;
  const pieces: { p0: number; p1: number; w: number; s0: number }[] = [];
  for (let i = 0; i < sorted.length - 1; i++) {
    const [p0, p1] = [sorted[i], sorted[i + 1]];
    const mid = (p0 + p1) / 2;
    const w =
      mid > MEMORY_SKIP.from && mid < MEMORY_SKIP.to
        ? 0
        : TRACK_CAPTIONS.some((c) => mid > c.dwell[0] && mid < c.dwell[1])
          ? DWELL_STRETCH
          : 1;
    pieces.push({ p0, p1, w, s0: len });
    len += (p1 - p0) * w;
  }
  return { pieces, len };
})();

/** Scroll length of the cinema track; one unit of plain camera motion keeps its 1300svh pacing. */
export const TRACK_SVH = Math.round(1300 * SCROLL_PIECES.len);

/** Scroll progress of the track (0..1) → scene timeline p. */
export function scenePFromScroll(s: number): number {
  const x = Math.max(0, Math.min(1, s)) * SCROLL_PIECES.len;
  for (const piece of SCROLL_PIECES.pieces) {
    if (piece.w === 0) continue;
    const s1 = piece.s0 + (piece.p1 - piece.p0) * piece.w;
    if (x <= s1) return piece.p0 + (x - piece.s0) / piece.w;
  }
  return TRACK_END_P;
}

/** Scene timeline p → scroll progress of the track; p inside the skipped span maps to the cut. */
export function scrollFromSceneP(p: number): number {
  for (const piece of SCROLL_PIECES.pieces) {
    if (p <= piece.p1) return (piece.s0 + (Math.max(p, piece.p0) - piece.p0) * piece.w) / SCROLL_PIECES.len;
  }
  return 1;
}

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

/** Dark cuts left on the timeline. Chapter seams fly instead (STORY_FLIGHTS); only the story-card backdrop keeps one. */
export const STORY_CUTS: StoryCutConfig[] = [
  { center: 0.8887, halfWidth: 0.016, color: "#090812" },
];
