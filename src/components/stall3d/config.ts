// Every size, position and colour of the 3D stall lives here, so tuning the
// scene means editing this file only. Units are roughly metres; the ground is
// y = 0, x runs left to right, z runs from the back of the stall towards the
// viewer. Each part component (Body, Roof, Lantern, ...) reads its own block.

import type { T } from "@/lib/lang";

export const colors = {
  sky: "#1b1020", // page background behind the scene
  ground: "#2b1a2a",
  wood: "#c98a4b", // main stall wood
  woodDark: "#8a5530", // trims, posts, roof edges
  woodLight: "#e2b277", // countertop, stools
  roof: "#b07a48",
  metal: "#2a2a2e",
  iron: "#55555c",
  noren: "#2c3570",
  lantern: "#e8582a",
  lanternCap: "#2a1a12",
  plate: "#ecd9b4", // cream signs
  plateText: "#3a2414",
  chalk: "#24302a",
  chalkText: "#f2ede4",
  batter: "#e9c27a",
  batterDark: "#c98f45",
  sauce: "#6b2d14",
  mayo: "#f6eed8",
  aonori: "#3f6b2a",
  moon: "#f6e2a8",
};

// Counter: the closed wooden box the griddle sits on.
export const body = {
  width: 3.0,
  height: 0.95, // from `lift` up to the countertop
  depth: 1.15,
  lift: 0.12, // gap under the box (little feet)
  plankWidth: 0.22,
  top: { thickness: 0.08, overhangFront: 0.1, overhangSide: 0.06 },
  // Upper frame: four posts, a back wall and a shelf.
  postSize: 0.11,
  postHeight: 1.35, // above the countertop
  backWallHeight: 1.25,
  shelf: { y: 0.5, depth: 0.26 }, // y measured from the countertop
};

export const roof = {
  width: 3.7,
  depth: 2.05, // front to back, before tilting
  pitch: 0.36, // radians
  thickness: 0.08,
  ridgeOffsetZ: 0.0,
  shingleRows: 9,
};

export const signboard = {
  width: 1.6,
  height: 0.52,
  frame: 0.06,
  y: 0.32, // above the roof ridge
  z: 0.18,
  title: { zh: "章鱼烧", en: "Takoyaki" } as T,
  subtitle: { zh: "王愉超的摊子 · 点我看简历", en: "Yuchao's stall · click for resume" } as T,
};

export const noren = {
  count: 3,
  panelWidth: 0.86,
  panelHeight: 0.46,
  gap: 0.04,
  y: 0.0, // offset below the roof eave
  sway: 0.035, // how far the cloth moves in the breeze
};

export const lanterns = {
  positions: [
    [-1.62, 2.12, 0.58],
    [1.62, 2.12, 0.58],
  ] as [number, number, number][],
  radius: 0.2,
  height: 0.42,
  light: { intensity: 2.2, distance: 3.2 },
  glow: 0.55, // how bright the paper itself looks
  swayDeg: 3,
};

export const griddle = {
  width: 1.75,
  depth: 0.62,
  height: 0.09,
  z: 0.05,
  backRow: 5, // decorative balls behind the project row
};

export const takoyaki = {
  radius: 0.105,
  gap: 0.29, // distance between balls in the front row
  hoverLift: 0.16,
  hoverScale: 1.12,
};

export const plate = {
  width: 1.15,
  height: 0.5,
  y: 0.55, // centre height above the ground
  title: { zh: "现烤作品", en: "Fresh projects" } as T,
  subtitle: { zh: "每一颗都是自己做的", en: "Every one made by me" } as T,
};

export const wheel = { x: -1.6, z: 0.42, radius: 0.36, spokes: 10, turn: 0.75 }; // turn: radians towards the camera

export const stools = [
  { x: -0.95, z: 1.05, height: 0.62, radius: 0.23 },
  { x: 0.75, z: 1.05, height: 0.62, radius: 0.23 },
];

export const menuBoard = {
  x: 2.45,
  z: 0.75,
  rotationY: -0.25,
  width: 0.92,
  height: 1.2,
  legHeight: 1.75,
  title: { zh: "今日菜单", en: "MENU" } as T,
};

export const sky = {
  moon: { position: [-3.4, 3.7, -4] as [number, number, number], radius: 0.28 },
  stars: 70,
};

export const steam = { puffs: 7, height: 0.9 };

// Camera: a fixed three-quarter view; the mouse nudges it a little.
export const camera = {
  fov: 34,
  position: [1.1, 2.5, 9.2] as [number, number, number],
  target: [0.3, 1.55, 0] as [number, number, number],
  parallax: 0.35, // how far the mouse moves the camera
  // The camera backs off until this much width (either side of the target)
  // fits on screen. Portrait screens only fit the stall; the menu board is
  // hidden there because the footer repeats its links.
  fitHalfWidth: 3.2,
  fitHalfWidthNarrow: 2.3,
  narrowTargetX: 0, // portrait: aim at the stall centre instead of between stall and menu board
  narrowAspect: 0.8,
  zoomSeconds: 0.85,
};

export const lights = {
  ambient: 0.35,
  hemisphere: { sky: "#6a5a8a", ground: "#2b1a2a", intensity: 0.55 },
  moon: { position: [-4, 6, 3] as [number, number, number], color: "#b9b6ff", intensity: 0.55 },
  warm: { position: [1.5, 3.2, 3.5] as [number, number, number], color: "#ffc58a", intensity: 1.1 },
};

// Heights other parts are placed against, derived from the blocks above.
export const counterTop = body.lift + body.height + body.top.thickness;
export const postTop = counterTop + body.postHeight;
export const eaveY = postTop + 0.04;
export const ridgeY = eaveY + (roof.depth / 2) * Math.sin(roof.pitch);
export const front = body.depth / 2; // z of the counter's front face
