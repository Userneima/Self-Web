// Textures drawn on a canvas at runtime, so the scene needs no image files and
// every colour still comes from config.ts. Results are cached by their inputs.

import * as THREE from "three";

const cache = new Map<string, THREE.Texture>();

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!] as const;
}

function finish(c: HTMLCanvasElement, repeat?: [number, number]) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
}

// Deterministic noise so the grain looks the same on every load.
function rand(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

function shade(hex: string, amount: number) {
  const c = new THREE.Color(hex);
  c.offsetHSL(0, 0, amount);
  return `#${c.getHexString()}`;
}

/** Vertical planks with grain. `planks` = how many planks across the texture. */
export function woodTexture(base: string, planks = 6, repeat: [number, number] = [1, 1], seed = 7) {
  const key = `wood:${base}:${planks}:${repeat}:${seed}`;
  if (cache.has(key)) return cache.get(key)!;
  const [c, g] = canvas(512, 512);
  const r = rand(seed);
  const pw = 512 / planks;
  for (let i = 0; i < planks; i++) {
    g.fillStyle = shade(base, (r() - 0.5) * 0.08);
    g.fillRect(i * pw, 0, pw, 512);
    // grain lines
    for (let k = 0; k < 14; k++) {
      g.strokeStyle = shade(base, -0.06 - r() * 0.06);
      g.globalAlpha = 0.25 + r() * 0.3;
      g.lineWidth = 1 + r() * 1.5;
      const x = i * pw + r() * pw;
      g.beginPath();
      g.moveTo(x, 0);
      for (let y = 0; y <= 512; y += 32) g.lineTo(x + Math.sin(y / 60 + k) * 3 * r(), y);
      g.stroke();
    }
    g.globalAlpha = 1;
    // seam between planks
    g.fillStyle = shade(base, -0.22);
    g.fillRect(i * pw, 0, 2.5, 512);
  }
  const t = finish(c, repeat);
  cache.set(key, t);
  return t;
}

/** Horizontal rows of shingles for the roof. */
export function shingleTexture(base: string, rows: number) {
  const key = `shingle:${base}:${rows}`;
  if (cache.has(key)) return cache.get(key)!;
  const [c, g] = canvas(512, 512);
  const r = rand(11);
  const rh = 512 / rows;
  for (let row = 0; row < rows; row++) {
    const offset = row % 2 ? 0 : 32;
    for (let x = -64; x < 512; x += 64) {
      g.fillStyle = shade(base, (r() - 0.5) * 0.1);
      g.fillRect(x + offset, row * rh, 62, rh - 3);
    }
    g.fillStyle = shade(base, -0.25);
    g.fillRect(0, row * rh + rh - 3, 512, 3);
  }
  const t = finish(c, [3, 1]);
  cache.set(key, t);
  return t;
}

export type TextLine = { text: string; size: number; y: number; color: string; weight?: number; spacing?: number };

/** A sign face: background colour plus centred lines. Sizes and y are in canvas pixels of a 1024-wide canvas. */
export function textTexture(opts: {
  aspect: number; // width / height
  bg: string;
  lines: TextLine[];
  font: string;
  border?: string;
  dashedRuleY?: number;
}) {
  const key = `text:${JSON.stringify(opts)}`;
  if (cache.has(key)) return cache.get(key)!;
  const w = 1024;
  const h = Math.round(w / opts.aspect);
  const [c, g] = canvas(w, h);
  g.fillStyle = opts.bg;
  g.fillRect(0, 0, w, h);
  // faint paper/chalk texture
  const r = rand(3);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.035)";
    g.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 3);
  }
  if (opts.border) {
    g.strokeStyle = opts.border;
    g.lineWidth = 6;
    g.strokeRect(14, 14, w - 28, h - 28);
  }
  g.textAlign = "center";
  g.textBaseline = "middle";
  for (const l of opts.lines) {
    g.fillStyle = l.color;
    g.font = `${l.weight ?? 600} ${l.size}px ${opts.font}`;
    if ("letterSpacing" in g) (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${l.spacing ?? 0}px`;
    g.fillText(l.text, w / 2, l.y);
  }
  if (opts.dashedRuleY) {
    g.strokeStyle = "rgba(242,237,228,0.45)";
    g.setLineDash([14, 12]);
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(w * 0.18, opts.dashedRuleY);
    g.lineTo(w * 0.82, opts.dashedRuleY);
    g.stroke();
  }
  const t = finish(c);
  cache.set(key, t);
  return t;
}

/** Sauce cap for a finished takoyaki: brown with a mayo zigzag and seaweed flecks. */
export function sauceTexture(sauce: string, mayo: string, aonori: string) {
  const key = `sauce:${sauce}:${mayo}:${aonori}`;
  if (cache.has(key)) return cache.get(key)!;
  const [c, g] = canvas(512, 256);
  g.fillStyle = sauce;
  g.fillRect(0, 0, 512, 256);
  g.strokeStyle = mayo;
  g.lineWidth = 9;
  g.lineJoin = "round";
  g.beginPath();
  for (let i = 0; i <= 16; i++) g.lineTo(i * 32, i % 2 ? 40 : 110);
  g.stroke();
  const r = rand(5);
  for (let i = 0; i < 120; i++) {
    g.fillStyle = aonori;
    g.fillRect(r() * 512, r() * 140, 3, 3);
  }
  const t = finish(c);
  cache.set(key, t);
  return t;
}

/** Soft round blob used for lantern glow, steam and the moon halo. */
export function glowTexture(color: string) {
  const key = `glow:${color}`;
  if (cache.has(key)) return cache.get(key)!;
  const [c, g] = canvas(128, 128);
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, color);
  grad.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const t = finish(c);
  cache.set(key, t);
  return t;
}

/** Ground that fades from a warm pool under the stall to the sky colour. */
export function groundTexture(center: string, edge: string) {
  const key = `ground:${center}:${edge}`;
  if (cache.has(key)) return cache.get(key)!;
  const [c, g] = canvas(512, 512);
  const grad = g.createRadialGradient(256, 256, 0, 256, 256, 256);
  grad.addColorStop(0, center);
  grad.addColorStop(1, edge);
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 512);
  const t = finish(c);
  cache.set(key, t);
  return t;
}
