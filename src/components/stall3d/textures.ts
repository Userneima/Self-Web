// Procedural canvas PBR textures (albedo, bump, roughness, emissive), drawn at
// runtime with deterministic noise so the scene needs no external image files
// and every colour still comes from config.ts. Results are cached by inputs.

import * as THREE from "three";

const cache = new Map<string, THREE.Texture>();

// CanvasRenderingContext2D.roundRect only exists from Safari 16.4 / Chrome 99;
// older browsers would throw while drawing textures, so trace the path by hand.
function roundRectPath(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const k = Math.min(r, w / 2, h / 2);
  g.moveTo(x + k, y);
  g.arcTo(x + w, y, x + w, y + h, k);
  g.arcTo(x + w, y + h, x, y + h, k);
  g.arcTo(x, y + h, x, y, k);
  g.arcTo(x, y, x + w, y, k);
  g.closePath();
}

function makeCanvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!] as const;
}

function finish(
  c: HTMLCanvasElement,
  opts?: { repeat?: [number, number]; linear?: boolean; anisotropy?: number },
) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = opts?.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.anisotropy = opts?.anisotropy ?? 4;
  if (opts?.repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...opts.repeat);
  }
  t.needsUpdate = true;
  return t;
}

// Deterministic PRNG so textures look identical on every load.
function rand(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

function shiftColor(hex: string, dH: number, dS: number, dL: number) {
  const c = new THREE.Color(hex);
  c.offsetHSL(dH, dS, dL);
  return `#${c.getHexString()}`;
}

export type WoodMaps = {
  map: THREE.Texture;
  bumpMap: THREE.Texture;
  roughnessMap: THREE.Texture;
};

/**
 * Rich multi-plank cedar/hinoki wood PBR set: varied plank tone, organic wavy
 * grain rings, subtle knots, beveled plank seams and subtle bottom weathering.
 */
export function woodPBR(
  base: string,
  planks = 6,
  repeat: [number, number] = [1, 1],
  seed = 7,
  horizontal = false,
  res = 512,
): WoodMaps {
  const baseKey = `woodPBR:${base}:${planks}:${repeat}:${seed}:${horizontal}:${res}`;
  if (cache.has(`${baseKey}:map`)) {
    return {
      map: cache.get(`${baseKey}:map`)!,
      bumpMap: cache.get(`${baseKey}:bump`)!,
      roughnessMap: cache.get(`${baseKey}:rough`)!,
    };
  }

  const size = res;
  const sc = size / 512;
  const [cMap, g] = makeCanvas(size, size);
  const [cBump, gb] = makeCanvas(size, size);
  const [cRough, gr] = makeCanvas(size, size);

  const r = rand(seed);
  const pw = size / planks;

  // Base neutral fills for bump (mid-high) and roughness (moderately matte wood).
  gb.fillStyle = "#b8b8b8";
  gb.fillRect(0, 0, size, size);
  gr.fillStyle = "#c8c8c8";
  gr.fillRect(0, 0, size, size);

  const drawPlanks = (
    ctx: CanvasRenderingContext2D,
    bCtx: CanvasRenderingContext2D,
    rCtx: CanvasRenderingContext2D,
  ) => {
    for (let i = 0; i < planks; i++) {
      const x0 = i * pw;
      const hueDrift = (r() - 0.5) * 0.025;
      const satDrift = (r() - 0.5) * 0.08;
      const litDrift = (r() - 0.5) * 0.11;
      const plankBase = shiftColor(base, hueDrift, satDrift, litDrift);

      // Subtle gradient across each plank width to emulate curved wood face.
      const faceGrad = ctx.createLinearGradient(x0, 0, x0 + pw, 0);
      faceGrad.addColorStop(0, shiftColor(plankBase, 0, 0, -0.04));
      faceGrad.addColorStop(0.16, shiftColor(plankBase, 0, 0, 0.025));
      faceGrad.addColorStop(0.84, plankBase);
      faceGrad.addColorStop(1, shiftColor(plankBase, 0, 0, -0.05));
      ctx.fillStyle = faceGrad;
      ctx.fillRect(x0, 0, pw, size);

      // Slight roughness variation per plank (hand-planed timber).
      const plankRough = Math.round(182 + (r() - 0.5) * 32);
      rCtx.fillStyle = `rgb(${plankRough},${plankRough},${plankRough})`;
      rCtx.fillRect(x0, 0, pw, size);

      // Fine long fiber streaks.
      const fibers = Math.round(26 * Math.sqrt(sc));
      for (let k = 0; k < fibers; k++) {
        const fx = x0 + 3 * sc + r() * (pw - 6 * sc);
        const dark = r() > 0.28;
        ctx.strokeStyle = shiftColor(plankBase, 0, dark ? 0.03 : -0.02, dark ? -0.055 - r() * 0.055 : 0.03 + r() * 0.03);
        ctx.globalAlpha = 0.18 + r() * 0.28;
        ctx.lineWidth = (0.7 + r() * 1.8) * sc;

        const freq = (0.008 + r() * 0.012) / sc;
        const amp = (1.2 + r() * 3.2) * sc;
        const phase = r() * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(fx, 0);
        for (let y = 0; y <= size; y += 24 * sc) {
          ctx.lineTo(fx + Math.sin(y * freq + phase) * amp, y);
        }
        ctx.stroke();

        // Subtle matching fiber relief on bump map.
        bCtx.strokeStyle = dark ? "rgba(75,75,75,0.22)" : "rgba(230,230,230,0.16)";
        bCtx.lineWidth = ctx.lineWidth;
        bCtx.beginPath();
        bCtx.moveTo(fx, 0);
        for (let y = 0; y <= size; y += 24 * sc) {
          bCtx.lineTo(fx + Math.sin(y * freq + phase) * amp, y);
        }
        bCtx.stroke();
      }
      ctx.globalAlpha = 1;

      // Occasional subtle wood knot (not every plank).
      if (r() < 0.42) {
        const kx = x0 + pw * (0.25 + r() * 0.5);
        const ky = 50 * sc + r() * (size - 100 * sc);
        const kr = (4 + r() * 6) * sc;
        for (let ring = 3; ring >= 1; ring--) {
          ctx.strokeStyle = shiftColor(plankBase, 0, 0.04, -0.09);
          ctx.globalAlpha = 0.25;
          ctx.lineWidth = 1.2 * sc;
          ctx.beginPath();
          ctx.ellipse(kx, ky, kr * ring * 0.55, kr * ring * 1.25, (r() - 0.5) * 0.2, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = shiftColor(plankBase, 0, 0.03, -0.16);
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.ellipse(kx, ky, kr * 0.45, kr * 0.85, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        bCtx.fillStyle = "rgba(55,55,55,0.45)";
        bCtx.beginPath();
        bCtx.ellipse(kx, ky, kr * 0.45, kr * 0.85, 0, 0, Math.PI * 2);
        bCtx.fill();
      }

      // Soft V-groove plank seam + bevel highlight.
      ctx.fillStyle = shiftColor(base, 0, 0.02, -0.24);
      ctx.fillRect(x0, 0, 2.4 * sc, size);
      ctx.fillStyle = "rgba(255,232,196,0.09)";
      ctx.fillRect(x0 + 2.4 * sc, 0, 1.5 * sc, size);

      bCtx.fillStyle = "#141414";
      bCtx.fillRect(x0, 0, 3.2 * sc, size);
      bCtx.fillStyle = "#e0e0e0";
      bCtx.fillRect(x0 + 3.2 * sc, 0, 2 * sc, size);

      rCtx.fillStyle = "#ffffff";
      rCtx.fillRect(x0, 0, 3.5 * sc, size);
    }
  };

  if (horizontal) {
    g.save();
    gb.save();
    gr.save();
    g.translate(size / 2, size / 2);
    gb.translate(size / 2, size / 2);
    gr.translate(size / 2, size / 2);
    g.rotate(Math.PI / 2);
    gb.rotate(Math.PI / 2);
    gr.rotate(Math.PI / 2);
    g.translate(-size / 2, -size / 2);
    gb.translate(-size / 2, -size / 2);
    gr.translate(-size / 2, -size / 2);
    drawPlanks(g, gb, gr);
    g.restore();
    gb.restore();
    gr.restore();
  } else {
    drawPlanks(g, gb, gr);
    // Subtle warm darkening near the very bottom of vertical wall/cabinet planks.
    const wear = g.createLinearGradient(0, size * 0.78, 0, size);
    wear.addColorStop(0, "rgba(20,10,5,0)");
    wear.addColorStop(1, "rgba(20,10,5,0.18)");
    g.fillStyle = wear;
    g.fillRect(0, size * 0.78, size, size * 0.22);
  }

  const map = finish(cMap, { repeat, anisotropy: 8 });
  const bumpMap = finish(cBump, { repeat, linear: true, anisotropy: 8 });
  const roughnessMap = finish(cRough, { repeat, linear: true, anisotropy: 8 });

  cache.set(`${baseKey}:map`, map);
  cache.set(`${baseKey}:bump`, bumpMap);
  cache.set(`${baseKey}:rough`, roughnessMap);
  return { map, bumpMap, roughnessMap };
}

/** Smoked Japanese ibushi-kawara ceramic tile patina (subtle slate variation, NOT bricks). */
export function kawaraTileTexture(base: string, seed = 31) {
  const key = `kawara:${base}:${seed}`;
  if (cache.has(key)) return cache.get(key)!;
  const [c, g] = makeCanvas(256, 256);
  const r = rand(seed);
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, shiftColor(base, 0, 0, 0.045));
  grad.addColorStop(0.65, base);
  grad.addColorStop(1, shiftColor(base, 0, 0, -0.05));
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);

  // Fine kiln mineral grain & subtle brushed glaze streaks.
  for (let i = 0; i < 650; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.045)";
    g.fillRect(r() * 256, r() * 256, 1 + r() * 3, 1 + r() * 3);
  }
  for (let i = 0; i < 24; i++) {
    g.strokeStyle = r() > 0.5 ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.04)";
    g.lineWidth = 1 + r() * 2;
    const x = r() * 256;
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x + (r() - 0.5) * 6, 256);
    g.stroke();
  }
  const t = finish(c, { repeat: [2, 2] });
  cache.set(key, t);
  return t;
}

/** Seasoned cast-iron griddle surface: micro-pebbled metal + warm oil sheen variation. */
export function castIronPBR(base: string): WoodMaps {
  const baseKey = `castIron512:${base}`;
  if (cache.has(`${baseKey}:map`)) {
    return {
      map: cache.get(`${baseKey}:map`)!,
      bumpMap: cache.get(`${baseKey}:bump`)!,
      roughnessMap: cache.get(`${baseKey}:rough`)!,
    };
  }
  const size = 512;
  const [cMap, g] = makeCanvas(size, size);
  const [cBump, gb] = makeCanvas(size, size);
  const [cRough, gr] = makeCanvas(size, size);
  const r = rand(47);

  g.fillStyle = base;
  g.fillRect(0, 0, size, size);
  gb.fillStyle = "#808080";
  gb.fillRect(0, 0, size, size);
  // Centre is slightly smoother/oilier (darker roughness); edges slightly drier.
  const oilGrad = gr.createRadialGradient(256, 256, 48, 256, 256, 320);
  oilGrad.addColorStop(0, "#626262");
  oilGrad.addColorStop(1, "#abaaaa");
  gr.fillStyle = oilGrad;
  gr.fillRect(0, 0, size, size);

  for (let i = 0; i < 6200; i++) {
    const x = r() * size;
    const y = r() * size;
    const w = 1.2 + r() * 2.8;
    const bright = r() > 0.5;
    g.fillStyle = bright ? "rgba(255,244,230,0.032)" : "rgba(0,0,0,0.055)";
    g.fillRect(x, y, w, w);
    gb.fillStyle = bright ? "rgba(220,220,220,0.28)" : "rgba(35,35,35,0.34)";
    gb.fillRect(x, y, w, w);
  }

  const map = finish(cMap, { repeat: [2, 1], anisotropy: 8 });
  const bumpMap = finish(cBump, { repeat: [2, 1], linear: true, anisotropy: 8 });
  const roughnessMap = finish(cRough, { repeat: [2, 1], linear: true, anisotropy: 8 });
  cache.set(`${baseKey}:map`, map);
  cache.set(`${baseKey}:bump`, bumpMap);
  cache.set(`${baseKey}:rough`, roughnessMap);
  return { map, bumpMap, roughnessMap };
}

/** High-detail takoyaki batter crust PBR set: toasted Maillard pores or bubbling raw batter. */
export function batterPBR(base: string, cooked: boolean): WoodMaps {
  const baseKey = `batterPBR:${base}:${cooked}`;
  if (cache.has(`${baseKey}:map`)) {
    return {
      map: cache.get(`${baseKey}:map`)!,
      bumpMap: cache.get(`${baseKey}:bump`)!,
      roughnessMap: cache.get(`${baseKey}:rough`)!,
    };
  }
  const size = 512;
  const [cMap, g] = makeCanvas(size, size);
  const [cBump, gb] = makeCanvas(size, size);
  const [cRough, gr] = makeCanvas(size, size);
  const r = rand(cooked ? 53 : 59);

  // Warmer toasted colour towards bottom where it touched the hot iron.
  const grad = g.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, shiftColor(base, 0, 0, cooked ? 0.055 : 0.04));
  grad.addColorStop(0.55, base);
  grad.addColorStop(1, shiftColor(base, -0.01, 0.065, cooked ? -0.16 : -0.08));
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);

  gb.fillStyle = "#8c8c8c";
  gb.fillRect(0, 0, size, size);
  gr.fillStyle = cooked ? "#a8a8a8" : "#7e7e7e";
  gr.fillRect(0, 0, size, size);

  // Crispy Maillard spots / poured batter bubbles with bump & roughness contrast.
  const spots = cooked ? 950 : 380;
  for (let i = 0; i < spots; i++) {
    const x = r() * size;
    const y = r() * size;
    const rad = 2 + r() * (cooked ? 11 : 7);
    const dark = r() > 0.35;
    g.fillStyle = dark
      ? shiftColor(base, -0.01, 0.055, cooked ? -0.14 : -0.05)
      : shiftColor(base, 0.01, -0.04, 0.08);
    g.globalAlpha = cooked ? 0.14 + r() * 0.18 : 0.09 + r() * 0.11;
    g.beginPath();
    g.arc(x, y, rad, 0, Math.PI * 2);
    g.fill();

    gb.fillStyle = dark ? "rgba(55,55,55,0.28)" : "rgba(225,225,225,0.22)";
    gb.beginPath();
    gb.arc(x, y, rad * 0.72, 0, Math.PI * 2);
    gb.fill();
  }
  g.globalAlpha = 1;

  // Raw batter gets tiny chopped negi (scallion) and subtle beni-shoga specks peeking through.
  if (!cooked) {
    for (let i = 0; i < 65; i++) {
      const x = r() * size;
      const y = size * 0.18 + r() * size * 0.65;
      g.fillStyle = r() > 0.25 ? "rgba(90,138,60,0.42)" : "rgba(217,108,108,0.34)";
      g.beginPath();
      g.ellipse(x, y, 2.2 + r() * 2.5, 1.4 + r() * 1.6, r() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }
  }

  const map = finish(cMap, { anisotropy: 8 });
  const bumpMap = finish(cBump, { linear: true, anisotropy: 8 });
  const roughnessMap = finish(cRough, { linear: true, anisotropy: 8 });
  cache.set(`${baseKey}:map`, map);
  cache.set(`${baseKey}:bump`, bumpMap);
  cache.set(`${baseKey}:rough`, roughnessMap);
  return { map, bumpMap, roughnessMap };
}

/** Backwards-compatible map-only helper. */
export function batterTexture(base: string, cooked: boolean) {
  return batterPBR(base, cooked).map;
}

/**
 * High-res top-down planar projection sauce cap PBR set: rich glossy sauce,
 * raised creamy kewpie mayo zigzag relief, and vibrant green aonori flecks.
 */
export function sauceCapPBR(sauce: string, mayo: string, aonori: string): WoodMaps {
  const baseKey = `sauceCapPBR:${sauce}:${mayo}:${aonori}`;
  if (cache.has(`${baseKey}:map`)) {
    return {
      map: cache.get(`${baseKey}:map`)!,
      bumpMap: cache.get(`${baseKey}:bump`)!,
      roughnessMap: cache.get(`${baseKey}:rough`)!,
    };
  }
  const size = 1024;
  const sc = 2;
  const [cMap, g] = makeCanvas(size, size);
  const [cBump, gb] = makeCanvas(size, size);
  const [cRough, gr] = makeCanvas(size, size);
  const r = rand(71);

  // Rich glossy radial sauce depth (slightly darker at edges, warm chestnut centre).
  const grad = g.createRadialGradient(512, 512, 40, 512, 512, 512);
  grad.addColorStop(0, shiftColor(sauce, 0.005, 0.06, 0.055));
  grad.addColorStop(0.75, sauce);
  grad.addColorStop(1, shiftColor(sauce, 0, 0, -0.09));
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);

  gb.fillStyle = "#707070";
  gb.fillRect(0, 0, size, size);
  // Wet sauce stays glossy-low roughness so clearcoat & specular highlights pop.
  gr.fillStyle = "#484848";
  gr.fillRect(0, 0, size, size);

  // Subtle sauce brush glaze swirl.
  for (let i = 0; i < 80; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(255,210,160,0.03)" : "rgba(0,0,0,0.045)";
    g.beginPath();
    g.arc(r() * size, r() * size, 24 + r() * 68, 0, Math.PI * 2);
    g.fill();
  }

  // Crisp parallel kewpie mayo zigzag drizzled diagonally across the dome.
  const applyTransform = (ctx: CanvasRenderingContext2D) => {
    ctx.save();
    ctx.translate(512, 512);
    ctx.rotate(-0.28);
    ctx.translate(-512, -512);
  };
  applyTransform(g);
  applyTransform(gb);
  applyTransform(gr);

  const drawMayo = (ctx: CanvasRenderingContext2D, offsetY: number, color: string, width: number) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    const rows = 5;
    for (let i = 0; i < rows; i++) {
      const y = (112 + i * 72 + offsetY) * sc;
      const xStart = (i % 2 === 0 ? 52 : 460) * sc;
      const xEnd = (i % 2 === 0 ? 460 : 52) * sc;
      if (i === 0) ctx.moveTo(xStart, y);
      else ctx.quadraticCurveTo((i % 2 === 0 ? 18 : 494) * sc, y - 36 * sc, xStart, y);
      ctx.quadraticCurveTo(256 * sc, y + (i % 2 === 0 ? 14 : -14) * sc, xEnd, y);
    }
    ctx.stroke();
  };

  drawMayo(g, 4, "rgba(38,14,4,0.44)", 22 * sc);
  drawMayo(g, 0, mayo, 18 * sc);
  drawMayo(g, -2.5, "rgba(255,255,255,0.52)", 6 * sc);

  // Raised mayo ridge on bump map & creamier higher roughness vs wet sauce.
  drawMayo(gb, 0, "#d8d8d8", 19 * sc);
  drawMayo(gb, 0, "#fafafa", 10 * sc);
  drawMayo(gr, 0, "#9c9c9c", 18 * sc);

  g.restore();
  gb.restore();
  gr.restore();

  // Vibrant green aonori (seaweed) flakes clustered over the top centre.
  for (let i = 0; i < 240; i++) {
    const angle = r() * Math.PI * 2;
    const dist = Math.sqrt(r()) * 195 * sc;
    const x = 512 + Math.cos(angle) * dist;
    const y = 512 + Math.sin(angle) * dist;
    const rot = r() * Math.PI;
    const fw = (5.5 + r() * 5.5) * sc;
    const fh = (2.6 + r() * 3) * sc;

    g.save();
    g.translate(x, y);
    g.rotate(rot);
    g.fillStyle = r() > 0.35 ? aonori : shiftColor(aonori, 0.02, 0.05, 0.1);
    g.fillRect(-fw / 2, -fh / 2, fw, fh);
    g.restore();

    gb.save();
    gb.translate(x, y);
    gb.rotate(rot);
    gb.fillStyle = "#e8e8e8";
    gb.fillRect(-fw / 2, -fh / 2, fw, fh);
    gb.restore();
  }

  const map = finish(cMap, { anisotropy: 8 });
  const bumpMap = finish(cBump, { linear: true, anisotropy: 8 });
  const roughnessMap = finish(cRough, { linear: true, anisotropy: 8 });
  cache.set(`${baseKey}:map`, map);
  cache.set(`${baseKey}:bump`, bumpMap);
  cache.set(`${baseKey}:rough`, roughnessMap);
  return { map, bumpMap, roughnessMap };
}

/** Backwards-compatible map-only helper. */
export function sauceCapTexture(sauce: string, mayo: string, aonori: string) {
  return sauceCapPBR(sauce, mayo, aonori).map;
}

/** Washi lantern paper: warm golden-amber glowing core fading to vermilion caps + fine bamboo ribs. */
export function lanternPaperTextures(outer: string, core: string) {
  const baseKey = `lanternPaper:${outer}:${core}`;
  if (cache.has(`${baseKey}:map`)) {
    return {
      map: cache.get(`${baseKey}:map`)!,
      emissiveMap: cache.get(`${baseKey}:emissive`)!,
    };
  }
  const [cMap, g] = makeCanvas(256, 256);
  const [cEmit, ge] = makeCanvas(256, 256);
  const r = rand(83);

  // Diffuse vertical warmth gradient.
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, shiftColor(outer, -0.01, 0.05, -0.14));
  grad.addColorStop(0.24, outer);
  grad.addColorStop(0.5, shiftColor(core, -0.03, 0.05, -0.08));
  grad.addColorStop(0.76, outer);
  grad.addColorStop(1, shiftColor(outer, -0.01, 0.05, -0.16));
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);

  // Emissive map: glowing warm incandescent heart in the middle, dim near caps.
  const eGrad = ge.createLinearGradient(0, 0, 0, 256);
  eGrad.addColorStop(0, "#240802");
  eGrad.addColorStop(0.22, "#c84618");
  eGrad.addColorStop(0.5, core);
  eGrad.addColorStop(0.78, "#c84618");
  eGrad.addColorStop(1, "#240802");
  ge.fillStyle = eGrad;
  ge.fillRect(0, 0, 256, 256);

  // Fine washi paper fibers.
  for (let i = 0; i < 480; i++) {
    const x = r() * 256;
    const y = r() * 256;
    const w = 4 + r() * 14;
    g.fillStyle = r() > 0.5 ? "rgba(255,240,210,0.06)" : "rgba(80,20,5,0.05)";
    g.fillRect(x, y, w, 1.2);
    ge.fillStyle = r() > 0.5 ? "rgba(255,235,190,0.05)" : "rgba(60,15,0,0.06)";
    ge.fillRect(x, y, w, 1.2);
  }

  // Subtle bamboo coil crease bands.
  for (let row = 1; row < 8; row++) {
    const y = (row / 8) * 256;
    g.fillStyle = "rgba(85,22,8,0.22)";
    g.fillRect(0, y - 1, 256, 2);
    ge.fillStyle = "rgba(35,8,2,0.34)";
    ge.fillRect(0, y - 1, 256, 2.2);
  }

  const map = finish(cMap);
  const emissiveMap = finish(cEmit);
  cache.set(`${baseKey}:map`, map);
  cache.set(`${baseKey}:emissive`, emissiveMap);
  return { map, emissiveMap };
}

/** Bright warm patterned linen texture for the noren panels (zero text, seigaiha waves + geometric crest). */
export function norenFabricTexture(
  base: string,
  pattern: string,
  accent: string,
  gold: string,
  hem: string,
  variant = 0,
) {
  const key = `noren2:${base}:${pattern}:${accent}:${gold}:${hem}:${variant}`;
  if (cache.has(key)) return cache.get(key)!;
  const w = 512;
  const h = 264;
  const [c, g] = makeCanvas(w, h);
  const r = rand(97 + variant * 17);

  // Warm sunlit woven linen base with gentle top-to-bottom natural gradient.
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, shiftColor(base, 0, 0, -0.025));
  grad.addColorStop(0.55, base);
  grad.addColorStop(1, shiftColor(base, 0, 0.02, 0.03));
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);

  // Subtle woven linen slub grain.
  for (let y = 0; y < h; y += 3) {
    g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.08)" : "rgba(120,85,45,0.045)";
    g.fillRect(0, y, w, 1.2);
  }
  for (let x = 0; x < w; x += 4) {
    g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.06)" : "rgba(120,85,45,0.035)";
    g.fillRect(x, 0, 1, h);
  }

  // Subtle top border stripe echoing traditional Japanese yatai noren trim.
  g.fillStyle = pattern;
  g.globalAlpha = 0.85;
  g.fillRect(0, 0, w, 10);
  g.fillStyle = gold;
  g.globalAlpha = 0.65;
  g.fillRect(0, 14, w, 3);
  g.globalAlpha = 1;

  // Classic Japanese seigaiha (concentric ocean wave scallops) along the lower third.
  const waveTop = 152;
  const waveR = 30;
  g.save();
  g.beginPath();
  g.rect(0, waveTop - 16, w, h - waveTop + 16);
  g.clip();
  for (let row = 0; row < 5; row++) {
    const cy = waveTop + row * (waveR * 0.68);
    const offset = row % 2 === 0 ? 0 : waveR;
    for (let cx = -waveR + offset; cx <= w + waveR; cx += waveR * 2) {
      // Filled scallop base
      g.fillStyle = base;
      g.beginPath();
      g.arc(cx, cy, waveR, Math.PI, 0, false);
      g.closePath();
      g.fill();

      // Concentric indigo-teal wave rings
      const rings = [waveR, waveR * 0.76, waveR * 0.52, waveR * 0.28];
      rings.forEach((rad, idx) => {
        g.strokeStyle = idx === 0 ? pattern : idx === 2 ? shiftColor(pattern, 0, 0.04, 0.08) : pattern;
        g.lineWidth = idx === 0 ? 4.8 : 3.4;
        g.beginPath();
        g.arc(cx, cy, rad, Math.PI, 0, false);
        g.stroke();
      });
    }
  }
  g.restore();

  // Thin crisp dividing accent rule right above the wave border.
  g.strokeStyle = gold;
  g.globalAlpha = 0.55;
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(24, 134);
  g.lineTo(w - 24, 134);
  g.stroke();
  g.globalAlpha = 1;

  // Centered geometric Japanese mon-style crest (strictly zero text).
  const cx = w / 2;
  const cy = 74;
  g.save();
  // Outer double ring
  g.strokeStyle = pattern;
  g.lineWidth = 4.5;
  g.beginPath();
  g.arc(cx, cy, 42, 0, Math.PI * 2);
  g.stroke();

  g.strokeStyle = accent;
  g.lineWidth = 2.6;
  g.beginPath();
  g.arc(cx, cy, 33, 0, Math.PI * 2);
  g.stroke();

  if (variant === 1) {
    // Center panel: warm coral rising-sun / takoyaki-orb medallion with scalloped gold petals.
    g.fillStyle = accent;
    g.beginPath();
    g.arc(cx, cy, 18, 0, Math.PI * 2);
    g.fill();

    g.strokeStyle = base;
    g.lineWidth = 3.2;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(cx - 10, cy - 3);
    g.quadraticCurveTo(cx - 5, cy - 10, cx, cy - 3);
    g.quadraticCurveTo(cx + 5, cy + 4, cx + 10, cy - 3);
    g.stroke();

    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      g.fillStyle = gold;
      g.beginPath();
      g.arc(cx + Math.cos(a) * 26, cy + Math.sin(a) * 26, 2.8, 0, Math.PI * 2);
      g.fill();
    }
  } else {
    // Side panels: stylized three-crest ocean wave swirls & pearl dots.
    g.strokeStyle = pattern;
    g.lineWidth = 3.2;
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 - Math.PI / 2;
      const px = cx + Math.cos(a) * 12;
      const py = cy + Math.sin(a) * 12;
      g.beginPath();
      g.arc(px, py, 9.5, 0, Math.PI * 2);
      g.stroke();
    }
    g.fillStyle = accent;
    g.beginPath();
    g.arc(cx, cy, 7, 0, Math.PI * 2);
    g.fill();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      g.fillStyle = gold;
      g.beginPath();
      g.arc(cx + Math.cos(a) * 26, cy + Math.sin(a) * 26, 2.4, 0, Math.PI * 2);
      g.fill();
    }
  }

  // Flanking delicate diamond knots left and right of the crest.
  for (const sx of [-1, 1]) {
    const dx = cx + sx * 124;
    g.strokeStyle = pattern;
    g.lineWidth = 2.6;
    g.beginPath();
    g.moveTo(dx, cy - 11);
    g.lineTo(dx + 11, cy);
    g.lineTo(dx, cy + 11);
    g.lineTo(dx - 11, cy);
    g.closePath();
    g.stroke();

    g.fillStyle = accent;
    g.beginPath();
    g.arc(dx, cy, 3.6, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();

  // Crisp stitched indigo bottom hem band.
  g.fillStyle = hem;
  g.fillRect(0, h - 18, w, 18);
  g.strokeStyle = "rgba(244,230,200,0.42)";
  g.setLineDash([7, 5]);
  g.lineWidth = 1.8;
  g.beginPath();
  g.moveTo(0, h - 16);
  g.lineTo(w, h - 16);
  g.stroke();
  g.setLineDash([]);

  const t = finish(c);
  cache.set(key, t);
  return t;
}

export type TextLine = {
  text: string;
  size: number;
  y: number;
  color: string;
  weight?: number;
  spacing?: number;
  highlight?: boolean;
};

/**
 * Hand-crafted sign or chalkboard face. Sizes and y are in canvas pixels of a
 * 1024-wide canvas. Supports warm washi/wood patina (`style: "plate"`) or
 * wiped slate chalkboard (`style: "chalk"`).
 */
export function textTexture(opts: {
  aspect: number; // width / height
  bg: string;
  lines: TextLine[];
  font: string;
  style?: "plate" | "chalk";
  border?: string;
  dashedRuleY?: number;
}) {
  const key = `text2:${JSON.stringify(opts)}`;
  if (cache.has(key)) return cache.get(key)!;
  const w = 1024;
  const h = Math.round(w / opts.aspect);
  const [c, g] = makeCanvas(w, h);
  const r = rand(opts.style === "chalk" ? 109 : 103);

  g.fillStyle = opts.bg;
  g.fillRect(0, 0, w, h);

  if (opts.style === "chalk") {
    // Soft wiped chalk dust smudges for authentic slate blackboard feel.
    for (let i = 0; i < 28; i++) {
      const cx = r() * w;
      const cy = r() * h;
      const rad = 70 + r() * 160;
      const smudge = g.createRadialGradient(cx, cy, 4, cx, cy, rad);
      smudge.addColorStop(0, "rgba(240,245,238,0.032)");
      smudge.addColorStop(1, "rgba(240,245,238,0)");
      g.fillStyle = smudge;
      g.fillRect(0, 0, w, h);
    }
    // Fine slate grain.
    for (let i = 0; i < 1400; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.05)";
      g.fillRect(r() * w, r() * h, 2, 2);
    }
    // Subtle dark edge vignette.
    const vig = g.createRadialGradient(w / 2, h / 2, w * 0.25, w / 2, h / 2, w * 0.85);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(0,0,0,0.28)");
    g.fillStyle = vig;
    g.fillRect(0, 0, w, h);
  } else {
    // Warm aged hinoki/washi paper cream board with subtle horizontal grain & soft edge patina.
    for (let y = 0; y < h; y += 5) {
      g.fillStyle = r() > 0.5 ? "rgba(130,85,40,0.028)" : "rgba(255,250,240,0.03)";
      g.fillRect(0, y, w, 2 + r() * 2);
    }
    for (let i = 0; i < 900; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.04)" : "rgba(100,60,25,0.035)";
      g.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 2);
    }
    const vig = g.createRadialGradient(w / 2, h / 2, w * 0.22, w / 2, h / 2, w * 0.72);
    vig.addColorStop(0, "rgba(255,248,232,0.08)");
    vig.addColorStop(1, "rgba(105,65,25,0.16)");
    g.fillStyle = vig;
    g.fillRect(0, 0, w, h);
  }

  if (opts.border) {
    g.strokeStyle = opts.border;
    g.lineWidth = 3;
    g.strokeRect(22, 22, w - 44, h - 44);
    g.globalAlpha = 0.4;
    g.lineWidth = 1.5;
    g.strokeRect(32, 32, w - 64, h - 64);
    g.globalAlpha = 1;
  }

  g.textAlign = "center";
  g.textBaseline = "middle";
  for (const l of opts.lines) {
    if (l.highlight && opts.style === "chalk") {
      // Soft chalk highlight pill & underline behind hovered menu row.
      g.fillStyle = "rgba(248,201,115,0.1)";
      g.beginPath();
      roundRectPath(g, w * 0.14, l.y - l.size * 0.72, w * 0.72, l.size * 1.44, 18);
      g.fill();
    }
    g.fillStyle = l.color;
    g.font = `${l.weight ?? 600} ${l.size}px ${opts.font}`;
    if ("letterSpacing" in g) {
      (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${l.spacing ?? 0}px`;
    }
    g.fillText(l.text, w / 2, l.y);

    if (l.highlight && opts.style === "chalk") {
      const m = g.measureText(l.text);
      const half = Math.min(w * 0.32, m.width * 0.56);
      g.strokeStyle = l.color;
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(w / 2 - half, l.y + l.size * 0.62);
      g.lineTo(w / 2 + half, l.y + l.size * 0.62);
      g.stroke();
    }
  }

  if (opts.dashedRuleY) {
    g.strokeStyle = "rgba(242,237,228,0.4)";
    g.setLineDash([14, 12]);
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(w * 0.16, opts.dashedRuleY);
    g.lineTo(w * 0.84, opts.dashedRuleY);
    g.stroke();
    g.setLineDash([]);
  }

  const t = finish(c);
  cache.set(key, t);
  return t;
}

/** Soft round glow sprite used for lantern halos and the moon/sun corona. */
export function glowTexture(color: string, innerColor?: string, fadeColor = "rgba(0,0,0,0)") {
  const key = `glow3:${color}:${innerColor ?? ""}:${fadeColor}`;
  if (cache.has(key)) return cache.get(key)!;
  const [c, g] = makeCanvas(128, 128);
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, innerColor ?? color);
  grad.addColorStop(0.35, color);
  grad.addColorStop(1, fadeColor);
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const t = finish(c);
  cache.set(key, t);
  return t;
}

/** Soft multi-lobe wispy puff for rising griddle steam. */
export function steamTexture() {
  const key = "steamPuff";
  if (cache.has(key)) return cache.get(key)!;
  const [c, g] = makeCanvas(128, 128);
  const blobs = [
    [64, 66, 46, 0.24],
    [52, 54, 34, 0.2],
    [76, 56, 32, 0.18],
    [62, 42, 28, 0.16],
  ];
  for (const [bx, by, br, alpha] of blobs) {
    const grad = g.createRadialGradient(bx, by, 2, bx, by, br);
    grad.addColorStop(0, `rgba(255,248,236,${alpha})`);
    grad.addColorStop(0.55, `rgba(255,244,230,${alpha * 0.45})`);
    grad.addColorStop(1, "rgba(255,244,230,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
  }
  const t = finish(c);
  cache.set(key, t);
  return t;
}

/** High-resolution flagstone paving pad with smooth radial alpha fade into the horizon. */
export function groundPBR(center: string, edge: string, isDay = false) {
  const baseKey = `groundPBR4:${center}:${edge}:${isDay ? "day" : "night"}`;
  if (cache.has(`${baseKey}:map`)) {
    return {
      map: cache.get(`${baseKey}:map`)!,
      bumpMap: cache.get(`${baseKey}:bump`)!,
      roughnessMap: cache.get(`${baseKey}:rough`)!,
      alphaMap: cache.get(`${baseKey}:alpha`)!,
    };
  }
  const size = 512;
  const [cMap, g] = makeCanvas(size, size);
  const [cBump, gb] = makeCanvas(size, size);
  const [cRough, gr] = makeCanvas(size, size);
  const [cAlpha, ga] = makeCanvas(size, size);
  const r = rand(127);

  // Base warm glow beneath the stall fading to the horizon colour.
  const grad = g.createRadialGradient(256, 256, 8, 256, 256, 256);
  grad.addColorStop(0, shiftColor(center, 0, isDay ? 0.02 : 0.04, 0.03));
  grad.addColorStop(0.38, center);
  grad.addColorStop(0.75, edge);
  grad.addColorStop(1, edge);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);

  gb.fillStyle = "#8c8c8c";
  gb.fillRect(0, 0, size, size);
  gr.fillStyle = isDay ? "#e4e4e4" : "#d8d8d8";
  gr.fillRect(0, 0, size, size);

  // Smooth radial alpha feather so the stone pad melts seamlessly into the far ground with zero edge.
  const aGrad = ga.createRadialGradient(256, 256, 80, 256, 256, 252);
  aGrad.addColorStop(0, "#ffffff");
  aGrad.addColorStop(0.62, "#ffffff");
  aGrad.addColorStop(0.92, "#383838");
  aGrad.addColorStop(1, "#000000");
  ga.fillStyle = aGrad;
  ga.fillRect(0, 0, size, size);

  // Crisp human-scale stone flagstones across the 14m pad (~0.56m per stone).
  const tileW = 22;
  const tileH = 18;
  for (let row = 0; row * tileH < size; row++) {
    for (let col = -1; col * tileW < size + tileW; col++) {
      const x = col * tileW + (row % 2 ? tileW * 0.48 : 0);
      const y = row * tileH;
      const dist = Math.hypot(x + tileW / 2 - 256, y + tileH / 2 - 256);
      if (dist > 235) continue;
      const fade = Math.pow(Math.max(0, 1 - dist / 235), 1.35);
      const v = (r() - 0.5) * 0.1;

      if (isDay) {
        g.fillStyle = v > 0 ? `rgba(255,248,232,${fade * 0.2})` : `rgba(98,78,56,${fade * 0.16})`;
      } else {
        g.fillStyle = v > 0 ? `rgba(255,210,162,${fade * 0.06})` : `rgba(8,4,14,${fade * 0.13})`;
      }
      g.beginPath();
      roundRectPath(g, x + 1, y + 1, tileW - 2, tileH - 2, 2.5);
      g.fill();

      g.strokeStyle = isDay ? `rgba(96,78,60,${fade * 0.38})` : `rgba(10,5,16,${fade * 0.25})`;
      g.lineWidth = 1;
      g.stroke();

      gb.fillStyle = `rgba(182,182,182,${fade * 0.34})`;
      gb.fillRect(x + 1, y + 1, tileW - 2, tileH - 2);
      gb.strokeStyle = `rgba(42,42,42,${fade * 0.5})`;
      gb.lineWidth = 1.2;
      gb.strokeRect(x + 0.5, y + 0.5, tileW - 1, tileH - 1);

      const sheen = Math.round((isDay ? 190 : 165) + r() * 55);
      gr.fillStyle = `rgb(${sheen},${sheen},${sheen})`;
      gr.fillRect(x + 1, y + 1, tileW - 2, tileH - 2);
    }
  }

  const map = finish(cMap);
  const bumpMap = finish(cBump, { linear: true });
  const roughnessMap = finish(cRough, { linear: true });
  const alphaMap = finish(cAlpha, { linear: true });
  cache.set(`${baseKey}:map`, map);
  cache.set(`${baseKey}:bump`, bumpMap);
  cache.set(`${baseKey}:rough`, roughnessMap);
  cache.set(`${baseKey}:alpha`, alphaMap);
  return { map, bumpMap, roughnessMap, alphaMap };
}

/** Storybook painted full moon with soft maria craters. */
export function moonTexture(base: string) {
  const key = `moon:${base}`;
  if (cache.has(key)) return cache.get(key)!;
  const [c, g] = makeCanvas(256, 256);
  const r = rand(149);
  const grad = g.createRadialGradient(110, 100, 10, 128, 128, 128);
  grad.addColorStop(0, "#fff9e4");
  grad.addColorStop(0.7, base);
  grad.addColorStop(1, shiftColor(base, 0, 0.05, -0.1));
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 18; i++) {
    const cx = 30 + r() * 196;
    const cy = 30 + r() * 196;
    const rad = 10 + r() * 28;
    const cr = g.createRadialGradient(cx, cy, 0, cx, cy, rad);
    cr.addColorStop(0, "rgba(185,155,105,0.22)");
    cr.addColorStop(1, "rgba(185,155,105,0)");
    g.fillStyle = cr;
    g.beginPath();
    g.arc(cx, cy, rad, 0, Math.PI * 2);
    g.fill();
  }
  const t = finish(c);
  cache.set(key, t);
  return t;
}

/** Radiant warm daytime sun texture with luminous pale core and amber-gold rim. */
export function sunTexture(core: string, base: string, rim: string) {
  const key = `sun:${core}:${base}:${rim}`;
  if (cache.has(key)) return cache.get(key)!;
  const [c, g] = makeCanvas(256, 256);
  const grad = g.createRadialGradient(118, 112, 12, 128, 128, 128);
  grad.addColorStop(0, core);
  grad.addColorStop(0.55, base);
  grad.addColorStop(1, rim);
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  const t = finish(c);
  cache.set(key, t);
  return t;
}

/** Smooth atmospheric sky-dome vertical gradient for daytime and night skies. */
export function skyDomeTexture(zenith: string, mid: string, horizon: string) {
  const key = `skyDome:${zenith}:${mid}:${horizon}`;
  if (cache.has(key)) return cache.get(key)!;
  const [c, g] = makeCanvas(32, 256);
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, zenith);
  // Reach the horizon colour before the dome's equator (v=0.5) so it meets the
  // fogged ground plane in the same colour; at 0.54 a hard line showed by day.
  grad.addColorStop(0.28, mid);
  grad.addColorStop(0.45, horizon);
  grad.addColorStop(1, horizon);
  g.fillStyle = grad;
  g.fillRect(0, 0, 32, 256);
  const t = finish(c);
  cache.set(key, t);
  return t;
}

/**
 * High-res equirectangular takoyaki-head texture for the Octopus Chef echoing logo.png:
 * warm golden-orange batter base, glossy scalloped sauce cap dripping over the crown,
 * delicate aonori flecks, plus bumpMap and roughnessMap so sauce gleams while batter stays soft.
 */
export function octopusHeadTextures(head: string, sauce: string, outline: string) {
  const baseKey = `octoHead1024v2:${head}:${sauce}:${outline}`;
  if (cache.has(`${baseKey}:map`)) {
    return {
      map: cache.get(`${baseKey}:map`)!,
      bumpMap: cache.get(`${baseKey}:bump`)!,
      roughnessMap: cache.get(`${baseKey}:rough`)!,
    };
  }
  const w = 1024;
  const h = 512;
  const sc = 2;
  const [cMap, g] = makeCanvas(w, h);
  const [cBump, gb] = makeCanvas(w, h);
  const [cRough, gr] = makeCanvas(w, h);
  const r = rand(211);

  // Warm orange-golden takoyaki batter gradient
  const baseGrad = g.createLinearGradient(0, 0, 0, h);
  baseGrad.addColorStop(0, shiftColor(head, 0, 0.02, 0.04));
  baseGrad.addColorStop(0.65, head);
  baseGrad.addColorStop(1, shiftColor(head, -0.01, 0.04, -0.08));
  g.fillStyle = baseGrad;
  g.fillRect(0, 0, w, h);

  gb.fillStyle = "#888888";
  gb.fillRect(0, 0, w, h);

  // Subtle baked takoyaki mottling (soft & storybook, never noisy)
  for (let i = 0; i < 260; i++) {
    const cx = r() * w;
    const cy = h * 0.42 + r() * h * 0.58;
    const rad = (3 + r() * 9) * sc;
    g.fillStyle = r() > 0.5 ? "rgba(255,236,196,0.08)" : "rgba(155,75,20,0.06)";
    g.beginPath();
    g.arc(cx, cy, rad, 0, Math.PI * 2);
    g.fill();

    gb.fillStyle = r() > 0.5 ? "rgba(205,205,205,0.16)" : "rgba(65,65,65,0.18)";
    gb.beginPath();
    gb.arc(cx, cy, rad * 0.7, 0, Math.PI * 2);
    gb.fill();
  }

  // Matte batter base roughness, glossy sauce cap roughness
  gr.fillStyle = "#b8b8b8";
  gr.fillRect(0, 0, w, h);

  // Scalloped wavy takoyaki sauce drip covering the top ~42% of the head,
  // with a deeper signature central drip right above the face (u = 0.5).
  const dripPath = (ctx: CanvasRenderingContext2D, yShift: number) => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w, 0);
    for (let x = w; x >= 0; x -= 4) {
      const u = x / w; // 0.5 is dead-center front (+z)
      const wave =
        Math.sin(u * Math.PI * 10) * 11 * sc +
        Math.cos(u * Math.PI * 6 + 0.6) * 5 * sc;
      // Signature front drip slightly left of center just like logo.png
      const frontDrip = Math.exp(-Math.pow((u - 0.47) / 0.065, 2)) * 22 * sc;
      const sideDrip = Math.exp(-Math.pow((u - 0.57) / 0.05, 2)) * 10 * sc;
      const y = h * 0.39 + wave + frontDrip + sideDrip + yShift * sc;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
  };

  // Soft cocoa rim shadow underneath the sauce edge for crisp logo readability
  dripPath(g, 5);
  g.fillStyle = outline;
  g.globalAlpha = 0.42;
  g.fill();
  g.globalAlpha = 1;

  // Main rich glossy takoyaki sauce cap + raised sauce edge relief
  dripPath(g, 0);
  const sauceGrad = g.createLinearGradient(0, 0, 0, h * 0.52);
  sauceGrad.addColorStop(0, shiftColor(sauce, 0.004, 0.05, 0.04));
  sauceGrad.addColorStop(0.7, sauce);
  sauceGrad.addColorStop(1, shiftColor(sauce, 0, 0.02, -0.05));
  g.fillStyle = sauceGrad;
  g.fill();

  dripPath(gb, 0);
  gb.fillStyle = "#c8c8c8";
  gb.fill();

  // Delicate green aonori flecks atop the sauce crown
  for (let i = 0; i < 65; i++) {
    const ax = r() * w;
    const ay = (14 + r() * 64) * sc;
    g.save();
    g.translate(ax, ay);
    g.rotate(r() * Math.PI);
    g.fillStyle = "rgba(84,138,54,0.82)";
    g.fillRect(-3 * sc, -1.5 * sc, (4 + r() * 4) * sc, (2 + r() * 2) * sc);
    g.restore();
  }

  // Glossy-satin roughness on the sauce region (avoids blowing out white glare over mayo)
  dripPath(gr, 0);
  gr.fillStyle = "#525252";
  gr.fill();

  const map = finish(cMap, { anisotropy: 8 });
  const bumpMap = finish(cBump, { linear: true, anisotropy: 8 });
  const roughnessMap = finish(cRough, { linear: true, anisotropy: 8 });
  cache.set(`${baseKey}:map`, map);
  cache.set(`${baseKey}:bump`, bumpMap);
  cache.set(`${baseKey}:rough`, roughnessMap);
  return { map, bumpMap, roughnessMap };
}

/** Retro Japanese-yatai geometric graphic label for shelf bottles and seasoning tin. */
export function bottleLabelTexture(kind: "sauce" | "mayo" | "aonori") {
  const key = `bottleLabel:${kind}`;
  if (cache.has(key)) return cache.get(key)!;
  const w = 256;
  const h = 128;
  const [c, g] = makeCanvas(w, h);

  const bg = kind === "sauce" ? "#f4ead2" : kind === "mayo" ? "#d63b2a" : "#2f5728";
  const band = kind === "sauce" ? "#8b2416" : kind === "mayo" ? "#fff6dc" : "#e5d4a6";
  const accent = kind === "sauce" ? "#c98b34" : kind === "mayo" ? "#d63b2a" : "#7ca848";

  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  // Horizontal trim bands
  g.fillStyle = band;
  g.fillRect(0, 12, w, 12);
  g.fillRect(0, h - 24, w, 12);
  g.fillStyle = accent;
  g.fillRect(0, 28, w, 4);
  g.fillRect(0, h - 32, w, 4);

  // Centered Japanese mon emblem on front & back faces (u = 0.25 and u = 0.75)
  for (const cx of [64, 192]) {
    g.strokeStyle = kind === "mayo" ? "#d63b2a" : band;
    g.lineWidth = 3.5;
    g.beginPath();
    g.arc(cx, h / 2, 22, 0, Math.PI * 2);
    g.stroke();

    g.fillStyle = accent;
    g.beginPath();
    g.arc(cx, h / 2, 9, 0, Math.PI * 2);
    g.fill();

    for (const sx of [-1, 1]) {
      g.fillStyle = kind === "mayo" ? "#fff6dc" : band;
      g.fillRect(cx + sx * 32 - 6, h / 2 - 2, 12, 4);
    }
  }

  const t = finish(c, { repeat: [1, 1], anisotropy: 8 });
  cache.set(key, t);
  return t;
}

/** Hand-thrown stoneware ceramic glaze with kiln speckles and unglazed earthy foot. */
export function ceramicGlazeTexture(base: string, footColor = "#9e8264") {
  const baseKey = `ceramic:${base}:${footColor}`;
  if (cache.has(`${baseKey}:map`)) {
    return {
      map: cache.get(`${baseKey}:map`)!,
      roughnessMap: cache.get(`${baseKey}:rough`)!,
    };
  }
  const size = 256;
  const [cMap, g] = makeCanvas(size, size);
  const [cRough, gr] = makeCanvas(size, size);
  const r = rand(307);

  // V=1 at top in UV space or V=0 bottom depending on lathe UV; fill body glaze + warm lower foot band.
  const grad = g.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, shiftColor(base, 0, 0.04, 0.07));
  grad.addColorStop(0.68, base);
  grad.addColorStop(0.82, shiftColor(base, 0, -0.05, -0.1));
  grad.addColorStop(0.84, footColor);
  grad.addColorStop(1, shiftColor(footColor, 0, 0, -0.08));
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);

  gr.fillStyle = "#525252";
  gr.fillRect(0, 0, size, size * 0.83);
  gr.fillStyle = "#d8d8d8";
  gr.fillRect(0, size * 0.83, size, size * 0.17);

  // Subtle kiln mineral speckles & glaze drip waves
  for (let i = 0; i < 240; i++) {
    const x = r() * size;
    const y = r() * size * 0.82;
    g.fillStyle = r() > 0.5 ? "rgba(255,250,240,0.08)" : "rgba(18,12,10,0.12)";
    g.fillRect(x, y, 1 + r() * 2.5, 1 + r() * 2.5);
  }
  for (let i = 0; i < 16; i++) {
    const x = (i / 16) * size + r() * 10;
    const dripLen = size * (0.79 + r() * 0.07);
    g.fillStyle = shiftColor(base, 0, 0.02, -0.06);
    g.beginPath();
    g.ellipse(x, dripLen - 6, 4 + r() * 4, 9, 0, 0, Math.PI * 2);
    g.fill();
  }

  const map = finish(cMap, { anisotropy: 8 });
  const roughnessMap = finish(cRough, { linear: true, anisotropy: 8 });
  cache.set(`${baseKey}:map`, map);
  cache.set(`${baseKey}:rough`, roughnessMap);
  return { map, roughnessMap };
}

/** Indigo-teal woven counter linen with crisp cream Japanese sashiko stitching. */
export function linenClothTexture(base: string) {
  const baseKey = `linenCloth:${base}`;
  if (cache.has(`${baseKey}:map`)) {
    return {
      map: cache.get(`${baseKey}:map`)!,
      bumpMap: cache.get(`${baseKey}:bump`)!,
    };
  }
  const size = 256;
  const [cMap, g] = makeCanvas(size, size);
  const [cBump, gb] = makeCanvas(size, size);

  g.fillStyle = base;
  g.fillRect(0, 0, size, size);
  gb.fillStyle = "#808080";
  gb.fillRect(0, 0, size, size);

  // Woven linen threads
  for (let i = 0; i < size; i += 4) {
    g.fillStyle = i % 8 === 0 ? "rgba(255,255,255,0.055)" : "rgba(10,18,28,0.1)";
    g.fillRect(0, i, size, 1.5);
    g.fillRect(i, 0, 1.5, size);
    gb.fillStyle = i % 8 === 0 ? "#a4a4a4" : "#646464";
    gb.fillRect(0, i, size, 1.5);
    gb.fillRect(i, 0, 1.5, size);
  }

  // Border sashiko running stitch
  g.strokeStyle = "#f2ead4";
  g.lineWidth = 2.6;
  g.setLineDash([8, 6]);
  g.strokeRect(18, 18, size - 36, size - 36);
  gb.strokeStyle = "#ececec";
  gb.lineWidth = 2.8;
  gb.setLineDash([8, 6]);
  gb.strokeRect(18, 18, size - 36, size - 36);

  const map = finish(cMap, { anisotropy: 8 });
  const bumpMap = finish(cBump, { linear: true, anisotropy: 8 });
  cache.set(`${baseKey}:map`, map);
  cache.set(`${baseKey}:bump`, bumpMap);
  return { map, bumpMap };
}
