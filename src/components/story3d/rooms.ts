import type { RoomSpec } from "./ActRoom";

/**
 * Acts 03–05 rooms (Blender: private/blender-story-street-2026-12-07/build_later_acts.py).
 * Positions are Three.js meters; Blender (x, y, z) maps to (x, z, -y).
 */

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Agent terminal panes: header bar, split panes, coloured code-like lines and a blinking prompt row. */
function drawTerminal(seed: number, accent: string) {
  return (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const rnd = seeded(seed);
    ctx.fillStyle = "#0b0f17";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#161c28";
    ctx.fillRect(0, 0, w, h * 0.07);
    ["#f2665c", "#f2c14e", "#5fcf7a"].forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(w * 0.025 + i * w * 0.03, h * 0.035, h * 0.012, 0, Math.PI * 2);
      ctx.fill();
    });
    const panes = 2;
    const palette = ["#7ee787", "#79c0ff", "#d2a8ff", "#c9d1d9", "#8b949e", accent];
    for (let p = 0; p < panes; p++) {
      const x0 = (w / panes) * p + w * 0.03;
      const pw = w / panes - w * 0.06;
      if (p > 0) {
        ctx.fillStyle = "#222a38";
        ctx.fillRect((w / panes) * p - 1, h * 0.07, 2, h);
      }
      ctx.fillStyle = accent;
      ctx.fillRect(x0, h * 0.11, pw * 0.35, h * 0.025);
      let y = h * 0.17;
      while (y < h * 0.9) {
        let x = x0 + (rnd() < 0.3 ? pw * 0.06 : 0);
        const segs = 1 + Math.floor(rnd() * 4);
        for (let s = 0; s < segs; s++) {
          const sw = pw * (0.06 + rnd() * 0.22);
          if (x + sw > x0 + pw) break;
          ctx.fillStyle = palette[Math.floor(rnd() * palette.length)];
          ctx.globalAlpha = 0.85;
          ctx.fillRect(x, y, sw, h * 0.018);
          x += sw + pw * 0.025;
        }
        ctx.globalAlpha = 1;
        y += h * (0.04 + (rnd() < 0.15 ? 0.03 : 0));
      }
      ctx.fillStyle = accent;
      ctx.fillRect(x0, h * 0.92, pw * 0.03, h * 0.03);
    }
  };
}

export function drawSketchTablet(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = "#f3ebdc";
  ctx.fillRect(0, 0, w, h);
  const rnd = seeded(41);
  // Soft colour washes
  [
    ["#e8b48a", 0.45, 0.42, 0.3],
    ["#9cb7c9", 0.6, 0.6, 0.26],
    ["#c7d49a", 0.35, 0.7, 0.2],
  ].forEach(([c, x, y, r]) => {
    ctx.fillStyle = c as string;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.ellipse(w * (x as number), h * (y as number), w * (r as number), h * (r as number) * 0.6, 0.4, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
  // Loose pencil strokes: a figure study
  ctx.strokeStyle = "#3d342c";
  ctx.lineWidth = Math.max(2, w * 0.006);
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.3, w * 0.12, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 14; i++) {
    ctx.beginPath();
    const x = w * (0.3 + rnd() * 0.4);
    const y = h * (0.42 + rnd() * 0.45);
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + w * (rnd() - 0.5) * 0.3, y + h * 0.06, x + w * (rnd() - 0.5) * 0.25, y + h * (0.05 + rnd() * 0.12));
    ctx.stroke();
  }
}

export function drawVocabApp(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = "#f6f4ef";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#2f5a8f";
  ctx.fillRect(0, 0, w, h * 0.12);
  ctx.fillStyle = "#1d1d22";
  ctx.font = `600 ${Math.round(h * 0.16)}px Georgia, serif`;
  ctx.textAlign = "center";
  ctx.fillText("persevere", w * 0.5, h * 0.42);
  ctx.fillStyle = "#8b8b92";
  ctx.font = `${Math.round(h * 0.07)}px Georgia, serif`;
  ctx.fillText("/ˌpɜːsɪˈvɪə/", w * 0.5, h * 0.55);
  ctx.fillStyle = "#d4d0c6";
  for (let i = 0; i < 3; i++) ctx.fillRect(w * 0.18, h * (0.66 + i * 0.08), w * (0.64 - i * 0.12), h * 0.035);
  ctx.fillStyle = "#3f7a5a";
  ctx.fillRect(w * 0.12, h * 0.88, w * 0.34, h * 0.07);
  ctx.fillStyle = "#b7322c";
  ctx.fillRect(w * 0.54, h * 0.88, w * 0.34, h * 0.07);
}

function drawCountdown(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = "#f4f1ea";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#b7322c";
  ctx.font = `700 ${Math.round(h * 0.5)}px Georgia, serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("42", w * 0.5, h * 0.5);
  ctx.fillStyle = "#c9c3b5";
  for (let i = 0; i < 4; i++) ctx.fillRect(w * 0.15, h * (0.8 + i * 0.045), w * 0.7, h * 0.012);
}

export const ROOM_HIGHSCHOOL: RoomSpec = {
  url: "/models/story-act03-highschool.glb",
  root: "Room_HighSchool",
  lights: [
    // Desk lamp pool of light
    { pos: [1.22, 1.12, -1.32], color: "#ffcf8f", intensity: 3.4, distance: 4.5, flicker: 0.015 },
    // Cold moonlight from the left window
    { pos: [-1.9, 1.7, -0.35], color: "#7f9ad8", intensity: 1.6, distance: 5.5 },
    // Faint room fill so the dark corner with the covered easel still reads
    { pos: [-0.6, 2.2, 0.8], color: "#8d96c4", intensity: 0.7, distance: 6 },
  ],
  screens: [],
};

export const ROOM_UNDERGRAD: RoomSpec = {
  url: "/models/story-act04-undergrad.glb",
  root: "Room_Undergrad",
  lights: [
    // LED strip under his loft bed, lighting the desk
    { pos: [-1.25, 1.6, -0.4], color: "#ffe1b0", intensity: 3.0, distance: 4.0 },
    // Roommate's dimmer strip
    { pos: [1.25, 1.6, -0.4], color: "#ffe1b0", intensity: 0.9, distance: 3.5 },
    // Night through the balcony window
    { pos: [0.0, 1.6, -1.9], color: "#7f98d0", intensity: 1.6, distance: 6 },
    { pos: [0.0, 2.6, 1.4], color: "#9aa6c8", intensity: 0.8, distance: 6 },
  ],
  screens: [
    { mesh: "Screen_UG_Tablet", u: "x", v: "-z", px: [400, 600], draw: drawSketchTablet, bridge: "sketchTablet" },
    { mesh: "Screen_UG_Laptop", u: "-z", v: "y", px: [600, 380], draw: drawVocabApp, bridge: "laptopDorm" },
    { mesh: "Screen_UG_Calendar", u: "-z", v: "y", px: [320, 420], draw: drawCountdown },
  ],
};

export const ROOM_GRAD: RoomSpec = {
  url: "/models/story-act05-grad.glb",
  root: "Room_Grad",
  lights: [
    // Blue glow spilling off the monitors
    { pos: [0.0, 1.15, -1.2], color: "#8fb2ff", intensity: 2.6, distance: 4.0, flicker: 0.03 },
    // Warm desk light on the right
    { pos: [0.9, 1.6, -1.0], color: "#ffd2a0", intensity: 1.6, distance: 4.0 },
    // City night from the left window
    { pos: [-1.9, 1.5, 0.1], color: "#6a86d0", intensity: 1.4, distance: 5.5 },
    // Warm lamp over the board game and boots by the door
    { pos: [1.6, 1.8, 0.9], color: "#ffb880", intensity: 1.5, distance: 4.0 },
  ],
  screens: [
    { mesh: "Screen_GR_MonA", u: "x", v: "y", px: [768, 460], draw: drawTerminal(7, "#79c0ff") },
    { mesh: "Screen_GR_MonB", u: "x", v: "y", px: [768, 460], draw: drawTerminal(19, "#7ee787") },
    // The vocabulary app carried from the dorm laptop lands here; Act 05 opens on it.
    { mesh: "Screen_GR_Laptop", u: "x", v: "y", px: [600, 380], draw: drawVocabApp, bridge: "laptopGrad" },
  ],
};
