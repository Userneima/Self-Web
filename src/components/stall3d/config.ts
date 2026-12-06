// Every size, position, lighting parameter and colour of the 3D stall lives here,
// so tuning the scene means editing this file only. Units are roughly metres;
// the ground is y = 0, x runs left to right, z runs from the back of the stall
// towards the viewer. Each part component (Body, Roof, Lantern, ...) reads its
// own block.

import type { T } from "@/lib/lang";

export const colors = {
  sky: "#141020", // page background & night horizon fog
  groundCenter: "#342430", // warm lit flagstone under the stall
  groundEdge: "#141020",
  wood: "#be7e46", // main stall cedar planks
  woodDark: "#5e3820", // trims, posts, beams, frames
  woodLight: "#deb27c", // hinoki countertop, stools
  roofTile: "#343240", // smoked ibushi-kawara Japanese roof tiles
  roofTileHighlight: "#474457",
  roofRidge: "#262430",
  roofTrim: "#4e2f1b",
  metal: "#2c2e34", // structural iron & feet
  iron: "#4c505a", // seasoned cast-iron griddle body
  ironPlate: "#3d414b", // oiled cast-iron cooking deck
  ironRim: "#676d7b", // glossy oiled well rims
  brass: "#c89650", // rivets, hinges, accents
  ember: "#ff6d28", // subtle burner heat peeking under griddle
  noren: "#243260", // indigo aizome linen curtain
  norenHem: "#1a2548",
  norenLoop: "#e7dec9",
  lantern: "#e35024", // outer vermilion paper
  lanternCore: "#ffd47e", // glowing warm bulb core
  lanternCap: "#231610",
  plate: "#f0e1c2", // warm washi/wood cream signs
  plateBorder: "#b89668",
  plateText: "#2c1a0e",
  plateSubText: "#5c361a",
  chalk: "#1e2b25", // deep matte slate chalkboard
  chalkText: "#f2ede4",
  chalkHover: "#f8c973",
  batter: "#f1d28f", // raw batter
  batterCooked: "#c87b35", // toasted golden-brown crust
  sauce: "#56200d", // rich glossy takoyaki sauce
  mayo: "#fff5dc", // creamy mayo drizzle
  aonori: "#4a8030", // green seaweed flecks
  bonito: "#eeb98b", // dancing katsuobushi flakes
  moon: "#f8e7b8",
  bulbGlow: "#ffbe6b", // interior tungsten bulb
};

// Counter: the closed wooden box the griddle sits on.
export const body = {
  width: 3.04,
  height: 0.95, // from `lift` up to the countertop
  depth: 1.16,
  lift: 0.12, // gap under the box (iron-capped feet)
  plankWidth: 0.22,
  top: { thickness: 0.085, overhangFront: 0.12, overhangSide: 0.08, bevel: 0.016 },
  // Upper frame: four posts, a back wall, side slats and a shelf.
  postSize: 0.115,
  postHeight: 1.36, // above the countertop
  backWallHeight: 1.26,
  shelf: { y: 0.52, depth: 0.27 }, // y measured from the countertop
  interiorBulb: { yOffset: -0.22, z: 0.06, intensity: 2.8, distance: 4.5 },
};

// Traditional curved kawara-tile gable roof.
export const roof = {
  width: 3.78,
  depth: 2.12, // front to back, before tilting
  pitch: 0.36, // radians
  thickness: 0.075,
  ridgeOffsetZ: 0.0,
  tileCols: 16, // fluted kawara ribs across the width
  tileRows: 5, // overlapping stepped courses down each slope
  rafters: 11, // exposed wooden rafter tails (taruki) under the eaves
};

export const signboard = {
  width: 1.66,
  height: 0.54,
  frame: 0.065,
  y: 0.36, // above the roof ridge
  z: 0.17,
  lampIntensity: 1.1,
  title: { zh: "章鱼烧", en: "Takoyaki" } as T,
  subtitle: { zh: "王愉超的摊子 · 点我看简历", en: "Yuchao's stall · click for resume" } as T,
};

export const noren = {
  count: 3,
  panelWidth: 0.87,
  panelHeight: 0.45,
  gap: 0.045,
  y: 0.01, // offset below the front beam
  sway: 0.032, // how far the cloth moves in the breeze
};

export const lanterns = {
  positions: [
    [-1.66, 2.14, 0.62],
    [1.66, 2.14, 0.62],
  ] as [number, number, number][],
  radius: 0.205,
  height: 0.43,
  light: { intensity: 3.4, distance: 4.8 },
  glow: 0.92, // emissive brightness of the inner paper glow
  swayDeg: 2.6,
};

export const griddle = {
  width: 1.78,
  depth: 0.66,
  height: 0.1,
  z: 0.07,
  backRow: 5, // decorative balls behind the project row
};

export const takoyaki = {
  radius: 0.108,
  gap: 0.295, // distance between balls in the front row
  hoverLift: 0.18,
  hoverScale: 1.14,
};

export const plate = {
  width: 1.18,
  height: 0.51,
  y: 0.56, // centre height above the ground
  title: { zh: "现烤作品", en: "Fresh projects" } as T,
  subtitle: { zh: "每一颗都是自己做的", en: "Every one made by me" } as T,
};

export const wheel = {
  x: -1.66,
  z: 0.34,
  radius: 0.38,
  spokes: 10,
  turn: 0.42, // subtle turn out from the side panel
};

export const stools = [
  { x: -0.94, z: 1.1, height: 0.61, radius: 0.225, yaw: 0.18 },
  { x: 0.78, z: 1.08, height: 0.61, radius: 0.225, yaw: -0.26 },
];

export const menuBoard = {
  x: 2.48,
  z: 0.74,
  rotationY: -0.26,
  width: 0.94,
  height: 1.22,
  legHeight: 1.76,
  title: { zh: "今日菜单", en: "MENU" } as T,
  // Each menu entry is its own wooden tag hanging from a brass nail on the
  // board. y values are measured from the board's centre.
  tag: {
    width: 0.66,
    height: 0.2,
    firstNailY: 0.2, // nail of the top tag
    spacing: 0.34, // nail-to-nail distance between tags
    drop: 0.07, // string length from nail to the tag's top edge
    swayDeg: 2.2, // idle swing either side
    hoverLift: 0.06, // how far the pointed tag comes off the board
    wiggleDeg: 9, // the little shake when the pointer arrives
  },
};

export const sky = {
  moon: {
    position: [-3.85, 4.15, -4.3] as [number, number, number],
    narrowPosition: [-1.55, 4.4, -4.3] as [number, number, number],
    radius: 0.3,
  },
  stars: 95,
  embers: 18, // gentle warm night motes drifting around the lanterns & stall
};

export const steam = { puffs: 9, height: 0.95 };

// Camera: a fixed three-quarter view; the mouse nudges it gently.
export const camera = {
  fov: 33,
  position: [0.95, 2.38, 9.2] as [number, number, number],
  target: [0.28, 1.56, 0] as [number, number, number],
  parallax: 0.32, // how far the mouse moves the camera
  // The camera backs off until this much width (either side of the target)
  // fits on screen. Portrait screens only fit the stall; the menu board is
  // hidden there because the footer repeats its links.
  fitHalfWidth: 3.25,
  fitHalfWidthNarrow: 2.32,
  narrowTargetX: 0, // portrait: aim at the stall centre
  narrowTargetY: 1.62,
  narrowAspect: 0.8,
  zoomSeconds: 0.85,
};

export const lights = {
  exposure: 1.08,
  ambient: 0.22,
  hemisphere: { sky: "#5d6ea8", ground: "#2a1b24", intensity: 0.62 },
  moon: { position: [-5.2, 7.0, -2.5] as [number, number, number], color: "#b6ccff", intensity: 0.95 },
  warm: { position: [1.6, 3.9, 4.2] as [number, number, number], color: "#ffcb8e", intensity: 1.05 },
  fillFront: { position: [-2.4, 2.2, 4.5] as [number, number, number], color: "#ffd8a8", intensity: 0.32 },
};

// Heights other parts are placed against, derived from the blocks above.
export const counterTop = body.lift + body.height + body.top.thickness;
export const postTop = counterTop + body.postHeight;
export const eaveY = postTop + 0.04;
export const ridgeY = eaveY + (roof.depth / 2) * Math.sin(roof.pitch);
export const front = body.depth / 2; // z of the counter's front face
