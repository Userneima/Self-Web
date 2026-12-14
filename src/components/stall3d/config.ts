// Every size, position, lighting parameter and colour of the 3D stall lives here,
// so tuning the scene means editing this file only. Units are roughly metres;
// the ground is y = 0, x runs left to right, z runs from the back of the stall
// towards the viewer. Each part component (Body, Roof, Lantern, ...) reads its
// own block.

import type { T } from "@/lib/lang";

export const colors = {
  sky: "#141020", // page background & night horizon fog
  skyZenithNight: "#0c0916",
  skyHorizonNight: "#141020",
  skyDay: "#7ac0ef", // clear daytime background & horizon fog
  skyZenithDay: "#4397e0",
  skyMidDay: "#82c5f2",
  skyHorizonDay: "#c4d8e6",
  skyGoldenHorizon: "#f6c99b", // warm dawn/dusk horizon tint
  cloudDay: "#fffdf7",
  groundCenter: "#342430", // warm lit flagstone under the stall (night)
  groundEdge: "#141020",
  groundCenterDay: "#bea88c", // sun-warmed sandstone paving (day)
  groundEdgeDay: "#c4d8e6",
  contactShadowNight: "#09050e",
  contactShadowDay: "#483a2e",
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
  noren: "#f3e4c4", // bright warm linen curtain base
  norenPattern: "#255e7e", // crisp indigo-teal seigaiha waves
  norenAccent: "#d95634", // warm coral-vermilion crest accent
  norenGold: "#c98b34", // subtle golden geometric highlight
  norenHem: "#1e4d69", // stitched indigo bottom hem
  norenLoop: "#efe4cc",
  norenGlowNight: "#ffca80", // gentle warm interior backlight tint at night
  lantern: "#e35024", // outer vermilion paper
  lanternDay: "#dd5b34", // bright sunlit vermilion paper (unlit)
  lanternCore: "#ffd47e", // glowing warm bulb core
  lanternCap: "#231610",
  plate: "#f0e1c2", // warm washi/wood cream signs
  plateBorder: "#b89668",
  plateText: "#2c1a0e",
  chalk: "#1e2b25", // deep matte slate chalkboard
  chalkText: "#f2ede4",
  batter: "#f1d28f", // raw batter
  batterCooked: "#c87b35", // toasted golden-brown crust
  moon: "#f8e7b8",
  sun: "#ffd252",
  sunCore: "#fffbe2",
  sunRim: "#ffa634",
  bulbGlow: "#ffbe6b", // interior tungsten bulb
  pickHandle: "#c78642", // wooden takoyaki pick handle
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
  interiorBulb: {
    yOffset: -0.22,
    z: 0.06,
    intensity: 2.8,
    dayIntensity: 0.25,
    distance: 4.5,
  },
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
  dayLampIntensity: 0.0,
  title: { zh: "章鱼烧", en: "Takoyaki" } as T,
};

export const noren = {
  count: 3,
  panelWidth: 0.87,
  panelHeight: 0.45,
  gap: 0.045,
  y: 0.01, // offset below the front beam
  sway: 0.032, // how far the cloth moves in the breeze
  emissiveNight: 0.22, // gentle warm glow from interior/lanterns at night
  emissiveDay: 0.04,
  clickKick: 0.11, // extra cloth ripple amplitude when tapped
  clickDecay: 2.2,
  rolledScale: 0.06, // counter view rolls the curtains up to this fraction of their height
};

// Easter egg: on some visits the noren turn into an LED screen showing the gacha
// machine (the only way into the game); a hologram takoyaki on the griddle is
// always there and only hints that something is hidden.
export const egg = {
  screenChance: 1 / 3,
  gameHref: "/play/gacha.html",
  // LED resolution of the screen and how often it redraws (an LED board, not video).
  led: { w: 360, h: 60, fps: 14 },
  screenGlow: { night: 2.3, day: 1.9 },
  holo: {
    color: "#62f3ff",
    sauce: "#2f8dff",
    edge: "#ff7ad9",
    // Takes one well of the back row (the row by the chef), like each work owns a ball.
    // Column 3 is the one the chef flips, so keep clear of it.
    col: 2,
    model: "Ball_Skardi", // which takoyaki model it is a hologram of (sauce, mayo lattice, bonito)
  },
};

export const lanterns = {
  positions: [
    [-1.66, 2.14, 0.62],
    [1.66, 2.14, 0.62],
  ] as [number, number, number][],
  radius: 0.205,
  height: 0.43,
  light: { intensity: 3.4, dayIntensity: 0.08, distance: 4.8 },
  glow: 0.92, // emissive brightness of the inner paper glow (night)
  dayGlow: 0.08, // subtle matte daytime paper
  swayDeg: 2.6,
  clickSwingDeg: 26, // graceful pendulum kick on click
  clickDecay: 0.68, // natural pendulum damping over ~3s
  clickFlash: 1.6, // temporary brightness boost on click
  clickFlashDecay: 1.15,
};

export const griddle = {
  width: 1.78,
  depth: 0.66,
  height: 0.1,
  z: 0.07,
  cols: 5, // wells per row
  rows: 2, // back decorative/overflow row + front interactive row
  backRow: 5, // decorative/overflow wells behind the front row
  flipBallIndex: 3, // back-row well the octopus chef flips with its pick
};

export const takoyaki = {
  radius: 0.108,
  gap: 0.295, // distance between balls in the front row
  hoverLift: 0.18,
  hoverScale: 1.14,
};

export const flavorBySlug: Record<string, { model: string; dot: string }> = {
  skardi: { model: "Ball_Skardi", dot: "#c83c26" },
  fluentflow: { model: "Ball_FluentFlow", dot: "#e87863" },
  glimmer: { model: "Ball_Glimmer", dot: "#eab032" },
  "agent-workspace": { model: "Ball_AgentWorkspace", dot: "#79a84f" },
  // shortcut: reuses the Skardi ball mesh, give it its own Blender variant if the look should differ
  "panda-wiki": { model: "Ball_Skardi", dot: "#3f7d5a" },
};

// Rigged Blender GLB Octopus Chef standing on the rear pedestal behind the griddle,
// flipping back-row well #3 cleanly below the noren and behind interactive front-row balls.
export const octopusChef = {
  position: [0.0, 1.26, -0.345] as [number, number, number],
  scale: 1.12,
  bobAmp: 0.0045,
  bobSpeed: 1.25,
  blinkPeriod: 5.0,
  blinkDuration: 0.16,
  flipDuration: 2.3,
  flipPeriod: 7.8,
  flipLeadDelay: 1.6,
  flipCycleSeconds: 2.3,
  clickDuration: 1.05,
  clickHopHeight: 0.085,
  hitRadius: 0.25,
};

/** Shared flip schedule with ~5.5s calm idle between 2.3s flips for OctopusChef and Griddle. */
export function getChefFlipState(elapsedSeconds: number): {
  active: boolean;
  phase: number;
  flipCount: number;
} {
  const period = octopusChef.flipPeriod;
  const dur = octopusChef.flipDuration;
  const rest = Math.max(0.1, period - dur);
  const offset = Math.max(0, rest - octopusChef.flipLeadDelay);
  const u = Math.max(0, elapsedSeconds + offset);
  const flipCount = Math.floor(u / period);
  const inCycle = u - flipCount * period;
  if (inCycle < rest) {
    return { active: false, phase: 0, flipCount };
  }
  return { active: true, phase: Math.min(1, (inCycle - rest) / dur), flipCount };
}

export const plate = {
  width: 1.18,
  height: 0.51,
  y: 0.56, // centre height above the ground
};

// Posters that take turns on the front plaque, one per work, Gemini-painted with the
// title drawn in (sources: private/works-poster-2026-12-10/gemini/carousel).
// The first one is what the loading posters show.
export const worksPosters = {
  slides: ["octopus", "skardi", "fluentflow", "glimmer", "agent", "panda"],
  holdSec: 5,
  fadeSec: 0.9,
};

export const wheel = {
  x: -1.66,
  z: 0.34,
  radius: 0.38,
  spokes: 10,
  turn: 0.42, // subtle turn out from the side panel
  clickSpinSpeed: 11.5, // rad/s initial kick when clicked
  clickSpinDecay: 2.1,
};

export const stools = [
  { x: -0.94, z: 1.1, height: 0.61, radius: 0.225, yaw: 0.18 },
  { x: 0.78, z: 1.08, height: 0.61, radius: 0.225, yaw: -0.26 },
];

export const stoolAnim = {
  hopHeight: 0.16,
  duration: 0.68,
  wobbleDeg: 7.5,
};

export const menuBoard = {
  x: 2.48,
  z: 0.74,
  rotationY: -0.26,
  width: 0.94,
  height: 1.22,
  legHeight: 1.76,
  title: { zh: "今日菜单", en: "Menu" } as T,
  // Each menu entry is its own wooden tag hanging from a brass nail on the
  // board. y values are measured from the board's centre.
  tag: {
    width: 0.66,
    height: 0.18,
    firstNailY: 0.225, // nail of the top tag
    spacing: 0.272, // nail-to-nail distance between tags
    drop: 0.05, // string length from nail to the tag's top edge
    swayDeg: 2.2, // idle swing either side
    hoverLift: 0.06, // how far the pointed tag comes off the board
    wiggleDeg: 9, // the little shake when the pointer arrives
    textZh: 132, // canvas px
    textEn: 114,
    arrow: true,
  },
  titleSize: { zh: 132, en: 124 }, // canvas px
  titleY: 0.155, // fraction of the board face from the top
  ruleY: 0.265,
  // Portrait screens use a low, wide board standing on the ground in front of
  // the stall, filling the empty band below it; the tags hang side by side so
  // each can be big enough to read on a phone.
  narrow: {
    x: 0.54, // on the camera's line through the stall centre
    z: 6.7,
    rotationY: 0.07, // square to the camera
    width: 1.95,
    height: 0.7,
    legHeight: 0.92,
    titleSize: { zh: 92, en: 88 },
    titleY: 0.2,
    ruleY: 0.36,
    tagNailY: 0.03,
    tagGap: 0.05,
    tag: {
      width: 0.58,
      height: 0.21,
      drop: 0.04,
      swayDeg: 1.6,
      hoverLift: 0.05,
      wiggleDeg: 7,
      textZh: 170,
      textEn: 120,
      arrow: false, // no arrow so the label fits big
    },
  },
};

export const guestNotebook = {
  // Rests on the open front-right hinoki countertop apron in front of the griddle,
  // prominently visible in both desktop and mobile Counter View ("拉近到板前").
  x: 0.56,
  z: 0.555,
  rotationY: -0.18,
  title: { zh: "留言本", en: "Guestbook" } as T,
  hoverLift: 0.014,
  hoverTiltDeg: 5.5,
  emissiveNight: 0.14,
  emissiveDay: 0.02,
  hoverEmissiveBoost: 0.20,
};

export const sky = {
  // How far the dawn/dusk tint pulls the horizon toward skyGoldenHorizon. The sky
  // dome and the ground fog must share it or a seam shows at the horizon.
  goldenHorizonMix: 0.6,
  celestial: {
    z: -4.3,
    radius: 0.28,
    radiusNarrow: 0.32,
    hitScale: 1.9,
    // Min gap between the Sun/Moon top edge and the viewport top (World.tsx clamps).
    topMarginPx: 14,
    // Phones frame the stall higher, so the body would reach the header buttons; keep it below them.
    topMarginPxNarrow: 78,
    // Desktop arc: left low (p=0) -> cleanly above signboard (p=0.5) -> right low (p=1).
    wide: {
      minX: -4.65,
      maxX: 4.55,
      baseY: 3.05,
      // Flat-topped arc: the stretch over the signboard (p≈0.3–0.6) stays above
      // it and the noon/midnight peak stays below the top edge.
      arcHeight: 1.62,
      arcPower: 0.35,
    },
    // Portrait mobile arc: stays cleanly between signboard top and header bar.
    narrow: {
      minX: -2.25,
      maxX: 1.65,
      baseY: 4.45,
      arcHeight: 1.38,
      arcPower: 0.85,
    },
  },
  stars: 95,
  embers: 18, // gentle warm night motes drifting around the lanterns & stall
  clouds: [
    { x: -4.4, y: 4.35, z: -7.8, scale: 1.15, speed: 0.06 },
    { x: 3.8, y: 4.65, z: -8.6, scale: 0.95, speed: 0.045 },
    { x: -0.9, y: 5.4, z: -9.5, scale: 1.25, speed: 0.035 },
  ],
};

export const steam = { puffs: 9, height: 0.95 };

// Camera: a fixed three-quarter view plus a stepped-up Counter View looking
// straight over the double-row griddle; the mouse nudges both gently.
export const camera = {
  fov: 33,
  position: [0.95, 2.38, 9.2] as [number, number, number],
  target: [0.28, 1.56, 0] as [number, number, number],
  parallax: 0.32, // how far the mouse moves the camera
  // The camera backs off until this much width (either side of the target)
  // fits on screen. Portrait screens frame just the stall and move the menu
  // board to the ground in front of it.
  fitHalfWidth: 3.25,
  fitHalfWidthNarrow: 2.1,
  narrowTargetX: 0, // portrait: the menu board stands in front of the stall (menuBoard.narrow)
  narrowTargetY: 1.12,
  narrowAspect: 0.8,
  narrowFooterGapPx: 14, // free space kept between the menu board's feet and the footer bar
  narrowFeetClearance: 0.2, // the board's front legs splay this far forward of its centre
  // Counter View ("拉近到板前"): elevated framing over both griddle rows while keeping the chef visible below the noren.
  counterPosition: [0, 2.36, 1.86] as [number, number, number],
  counterPositionNarrow: [0, 2.3, 2.12] as [number, number, number],
  counterTarget: [0, 1.3, 0.04] as [number, number, number],
  counterNarrowTargetY: 1.2,
  counterParallax: 0.12,
  counterFitHalfWidth: 0.98,
  counterFitHalfWidthNarrow: 0.86,
  zoomSeconds: 0.85,
};

export const lights = {
  night: {
    exposure: 1.08,
    ambient: 0.24,
    hemisphere: { sky: "#5d6ea8", ground: "#2a1b24", intensity: 0.64 },
    celestial: { color: "#b6ccff", intensity: 0.95 },
    warm: { position: [1.6, 3.9, 4.2] as [number, number, number], color: "#ffcb8e", intensity: 1.08 },
    fillFront: { position: [-2.4, 2.2, 4.5] as [number, number, number], color: "#ffd8a8", intensity: 0.34 },
  },
  day: {
    exposure: 0.96,
    ambient: 0.52,
    hemisphere: { sky: "#8ecbff", ground: "#baa386", intensity: 0.98 },
    celestial: { color: "#fff4d6", goldenColor: "#ffd29a", intensity: 1.95 },
    warm: { position: [2.6, 5.2, 4.6] as [number, number, number], color: "#fff3dd", intensity: 0.55 },
    fillFront: { position: [-3.2, 3.0, 4.8] as [number, number, number], color: "#cce6ff", intensity: 0.48 },
  },
};

// Heights other parts are placed against, derived from the blocks above.
export const counterTop = body.lift + body.height + body.top.thickness;
export const postTop = counterTop + body.postHeight;
export const eaveY = postTop + 0.04;
export const ridgeY = eaveY + (roof.depth / 2) * Math.sin(roof.pitch);
export const front = body.depth / 2; // z of the counter's front face

// World position of a griddle well. Lives here (not in parts/Griddle) so the
// page shell can use it without pulling three.js into the first download.
export function slotPosition(row: 0 | 1, col: number, cols = griddle.cols): [number, number, number] {
  return [(col - (cols - 1) / 2) * takoyaki.gap, counterTop + griddle.height, row === 0 ? griddle.z + griddle.depth / 4 : griddle.z - griddle.depth / 4];
}

export function slotPoint(row: 0 | 1, col: number) {
  const [x, y, z] = slotPosition(row, col);
  return { x, y, z };
}
