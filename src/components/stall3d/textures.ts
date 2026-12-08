// Procedural canvas PBR textures (albedo, bump, roughness, emissive), drawn at
// runtime with deterministic noise so the scene needs no external image files
// and every colour still comes from config.ts. Results are cached by inputs.

import * as THREE from "three";

const cache = new Map<string, THREE.Texture>();
const woodCanvasCache = new Map<
  string,
  { map: HTMLCanvasElement; bump?: HTMLCanvasElement; rough?: HTMLCanvasElement }
>();
const grainTileCache = new Map<string, HTMLCanvasElement>();

export type WoodMapMode = "color" | "color+bump" | "all";

// CanvasRenderingContext2D.roundRect only exists from Safari 16.4 / Chrome 99;
// older browsers would throw while drawing textures, so trace the path by hand.
function roundRectPath(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const k = Math.min(r, w / 2, h / 2);
  g.moveTo(x + k, y);
  g.arcTo(x + w, y, x + w, y + h, k);
  g.arcTo(x + w, y + h, x, y + h, k);
  g.arcTo(x, y + h, x, y, k);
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
  bumpMap?: THREE.Texture;
  roughnessMap?: THREE.Texture;
};

/**
 * Rich multi-plank cedar/hinoki wood PBR set: varied plank tone, organic wavy
 * grain rings, subtle knots, beveled plank seams and subtle bottom weathering.
 * Caches drawn canvases independently of UV repeat so parts share drawing work.
 */
export function woodPBR(
  base: string,
  planks = 6,
  repeat: [number, number] = [1, 1],
  seed = 7,
  horizontal = false,
  res = 256,
  maps: WoodMapMode = "all",
): WoodMaps {
  const texKey = `woodPBR:${base}:${planks}:${repeat}:${seed}:${horizontal}:${res}:${maps}`;
  if (cache.has(`${texKey}:map`)) {
    return {
      map: cache.get(`${texKey}:map`)!,
      bumpMap: cache.get(`${texKey}:bump`),
      roughnessMap: cache.get(`${texKey}:rough`),
    };
  }

  const canvasKey = `woodCanvas:${base}:${planks}:${seed}:${horizontal}:${res}`;
  let canvases = woodCanvasCache.get(canvasKey);

  // If an existing entry already drew all needed maps at this resolution/seed, reuse it.
  const needBump = maps !== "color";
  const needRough = maps === "all";
  if (
    !canvases ||
    (needBump && !canvases.bump) ||
    (needRough && !canvases.rough)
  ) {
    const size = res;
    const sc = size / 512;
    const [cMap, g] = makeCanvas(size, size);
    const bumpPair = needBump ? makeCanvas(size, size) : null;
    const roughPair = needRough ? makeCanvas(size, size) : null;
    const cBump = bumpPair?.[0];
    const gb = bumpPair?.[1];
    const cRough = roughPair?.[0];
    const gr = roughPair?.[1];

    const r = rand(seed);
    const pw = size / planks;

    if (gb) {
      gb.fillStyle = "#b8b8b8";
      gb.fillRect(0, 0, size, size);
    }
    if (gr) {
      gr.fillStyle = "#c8c8c8";
      gr.fillRect(0, 0, size, size);
    }

    const drawPlanks = (
      ctx: CanvasRenderingContext2D,
      bCtx?: CanvasRenderingContext2D,
      rCtx?: CanvasRenderingContext2D,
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
        if (rCtx) {
          rCtx.fillStyle = `rgb(${plankRough},${plankRough},${plankRough})`;
          rCtx.fillRect(x0, 0, pw, size);
        }

        // Fine long fiber streaks.
        const fibers = Math.round(22 * Math.sqrt(sc));
        for (let k = 0; k < fibers; k++) {
          const fx = x0 + 3 * sc + r() * (pw - 6 * sc);
          const dark = r() > 0.28;
          ctx.strokeStyle = shiftColor(
            plankBase,
            0,
            dark ? 0.03 : -0.02,
            dark ? -0.055 - r() * 0.055 : 0.03 + r() * 0.03,
          );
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

          if (bCtx) {
            bCtx.strokeStyle = dark ? "rgba(75,75,75,0.22)" : "rgba(230,230,230,0.16)";
            bCtx.lineWidth = ctx.lineWidth;
            bCtx.beginPath();
            bCtx.moveTo(fx, 0);
            for (let y = 0; y <= size; y += 24 * sc) {
              bCtx.lineTo(fx + Math.sin(y * freq + phase) * amp, y);
            }
            bCtx.stroke();
          }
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

          if (bCtx) {
            bCtx.fillStyle = "rgba(55,55,55,0.45)";
            bCtx.beginPath();
            bCtx.ellipse(kx, ky, kr * 0.45, kr * 0.85, 0, 0, Math.PI * 2);
            bCtx.fill();
          }
        }

        // Soft V-groove plank seam + bevel highlight.
        ctx.fillStyle = shiftColor(base, 0, 0.02, -0.24);
        ctx.fillRect(x0, 0, 2.4 * sc, size);
        ctx.fillStyle = "rgba(255,232,196,0.09)";
        ctx.fillRect(x0 + 2.4 * sc, 0, 1.5 * sc, size);

        if (bCtx) {
          bCtx.fillStyle = "#141414";
          bCtx.fillRect(x0, 0, 3.2 * sc, size);
          bCtx.fillStyle = "#e0e0e0";
          bCtx.fillRect(x0 + 3.2 * sc, 0, 2 * sc, size);
        }

        if (rCtx) {
          rCtx.fillStyle = "#ffffff";
          rCtx.fillRect(x0, 0, 3.5 * sc, size);
        }
      }
    };

    if (horizontal) {
      g.save();
      gb?.save();
      gr?.save();
      g.translate(size / 2, size / 2);
      gb?.translate(size / 2, size / 2);
      gr?.translate(size / 2, size / 2);
      g.rotate(Math.PI / 2);
      gb?.rotate(Math.PI / 2);
      gr?.rotate(Math.PI / 2);
      g.translate(-size / 2, -size / 2);
      gb?.translate(-size / 2, -size / 2);
      gr?.translate(-size / 2, -size / 2);
      drawPlanks(g, gb, gr);
      g.restore();
      gb?.restore();
      gr?.restore();
    } else {
      drawPlanks(g, gb, gr);
      // Subtle warm darkening near the very bottom of vertical wall/cabinet planks.
      const wear = g.createLinearGradient(0, size * 0.78, 0, size);
      wear.addColorStop(0, "rgba(20,10,5,0)");
      wear.addColorStop(1, "rgba(20,10,5,0.18)");
      g.fillStyle = wear;
      g.fillRect(0, size * 0.78, size, size * 0.22);
    }

    canvases = { map: cMap, bump: cBump, rough: cRough };
    woodCanvasCache.set(canvasKey, canvases);
  }

  const map = finish(canvases.map, { repeat, anisotropy: 8 });
  cache.set(`${texKey}:map`, map);
  let bumpMap: THREE.Texture | undefined;
  let roughnessMap: THREE.Texture | undefined;
  if (needBump && canvases.bump) {
    bumpMap = finish(canvases.bump, { repeat, linear: true, anisotropy: 8 });
    cache.set(`${texKey}:bump`, bumpMap);
  }
  if (needRough && canvases.rough) {
    roughnessMap = finish(canvases.rough, { repeat, linear: true, anisotropy: 8 });
    cache.set(`${texKey}:rough`, roughnessMap);
  }

  return { map, bumpMap, roughnessMap };
}

/** Smoked Japanese ibushi-kawara ceramic tile patina (subtle slate variation, NOT bricks). */
export function kawaraTileTexture(base: string, seed = 31) {
  const key = `kawara:${base}:${seed}`;
  if (cache.has(key)) return cache.get(key)!;
  const size = 128;
  const [c, g] = makeCanvas(size, size);
  const r = rand(seed);
  const grad = g.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, shiftColor(base, 0, 0, 0.045));
  grad.addColorStop(0.65, base);
  grad.addColorStop(1, shiftColor(base, 0, 0, -0.05));
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);

  // Fine kiln mineral grain & subtle brushed glaze streaks.
  for (let i = 0; i < 200; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.045)";
    g.fillRect(r() * size, r() * size, 1 + r() * 2, 1 + r() * 2);
  }
  for (let i = 0; i < 16; i++) {
    g.strokeStyle = r() > 0.5 ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.04)";
    g.lineWidth = 1 + r() * 1.5;
    const x = r() * size;
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x + (r() - 0.5) * 4, size);
    g.stroke();
  }
  const t = finish(c, { repeat: [2, 2] });
  cache.set(key, t);
  return t;
}

/** Seasoned cast-iron griddle surface: micro-pebbled metal + warm oil sheen variation. */
export function castIronPBR(base: string): WoodMaps {
  const baseKey = `castIron256:${base}`;
  if (cache.has(`${baseKey}:map`)) {
    return {
      map: cache.get(`${baseKey}:map`)!,
      bumpMap: cache.get(`${baseKey}:bump`)!,
      roughnessMap: cache.get(`${baseKey}:rough`)!,
    };
  }
  const size = 256;
  const [cMap, g] = makeCanvas(size, size);
  const [cBump, gb] = makeCanvas(size, size);
  const [cRough, gr] = makeCanvas(size, size);
  const r = rand(47);

  // Fast ImageData pixel write replaces 12,400 fillRect calls.
  const baseCol = new THREE.Color(base);
  const br = Math.round(Math.pow(baseCol.r, 1 / 2.2) * 255);
  const bg = Math.round(Math.pow(baseCol.g, 1 / 2.2) * 255);
  const bb = Math.round(Math.pow(baseCol.b, 1 / 2.2) * 255);

  const imgMap = g.createImageData(size, size);
  const imgBump = gb.createImageData(size, size);
  const dM = imgMap.data;
  const dB = imgBump.data;

  for (let i = 0; i < dM.length; i += 4) {
    dM[i] = br;
    dM[i + 1] = bg;
    dM[i + 2] = bb;
    dM[i + 3] = 255;
    dB[i] = 128;
    dB[i + 1] = 128;
    dB[i + 2] = 128;
    dB[i + 3] = 255;
  }

  for (let i = 0; i < 2400; i++) {
    const x0 = Math.floor(r() * (size - 1));
    const y0 = Math.floor(r() * (size - 1));
    const span = r() > 0.45 ? 2 : 1;
    const bright = r() > 0.5;
    const mDelta = bright ? 5 : -8;
    const bVal = bright ? 156 : 96;
    for (let dy = 0; dy < span; dy++) {
      for (let dx = 0; dx < span; dx++) {
        const idx = ((y0 + dy) * size + (x0 + dx)) * 4;
        dM[idx] = Math.max(0, Math.min(255, dM[idx] + mDelta));
        dM[idx + 1] = Math.max(0, Math.min(255, dM[idx + 1] + mDelta));
        dM[idx + 2] = Math.max(0, Math.min(255, dM[idx + 2] + mDelta));
        dB[idx] = bVal;
        dB[idx + 1] = bVal;
        dB[idx + 2] = bVal;
      }
    }
  }
  g.putImageData(imgMap, 0, 0);
  gb.putImageData(imgBump, 0, 0);

  // Centre is slightly smoother/oilier (darker roughness); edges slightly drier.
  const oilGrad = gr.createRadialGradient(128, 128, 24, 128, 128, 160);
  oilGrad.addColorStop(0, "#626262");
  oilGrad.addColorStop(1, "#abaaaa");
  gr.fillStyle = oilGrad;
  gr.fillRect(0, 0, size, size);

  const map = finish(cMap, { repeat: [2, 1], anisotropy: 8 });
  const bumpMap = finish(cBump, { repeat: [2, 1], linear: true, anisotropy: 8 });
  const roughnessMap = finish(cRough, { repeat: [2, 1], linear: true, anisotropy: 8 });
  cache.set(`${baseKey}:map`, map);
  cache.set(`${baseKey}:bump`, bumpMap);
  cache.set(`${baseKey}:rough`, roughnessMap);
  return { map, bumpMap, roughnessMap };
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
  const size = 192;
  const [cMap, g] = makeCanvas(size, size);
  const [cEmit, ge] = makeCanvas(size, size);
  const r = rand(83);

  const grad = g.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, shiftColor(outer, -0.01, 0.05, -0.14));
  grad.addColorStop(0.24, outer);
  grad.addColorStop(0.5, shiftColor(core, -0.03, 0.05, -0.08));
  grad.addColorStop(0.76, outer);
  grad.addColorStop(1, shiftColor(outer, -0.01, 0.05, -0.16));
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);

  const eGrad = ge.createLinearGradient(0, 0, 0, size);
  eGrad.addColorStop(0, "#240802");
  eGrad.addColorStop(0.22, "#c84618");
  eGrad.addColorStop(0.5, core);
  eGrad.addColorStop(0.78, "#c84618");
  eGrad.addColorStop(1, "#240802");
  ge.fillStyle = eGrad;
  ge.fillRect(0, 0, size, size);

  for (let i = 0; i < 200; i++) {
    const x = r() * size;
    const y = r() * size;
    const w = 3 + r() * 10;
    g.fillStyle = r() > 0.5 ? "rgba(255,240,210,0.06)" : "rgba(80,20,5,0.05)";
    g.fillRect(x, y, w, 1.2);
    ge.fillStyle = r() > 0.5 ? "rgba(255,235,190,0.05)" : "rgba(60,15,0,0.06)";
    ge.fillRect(x, y, w, 1.2);
  }

  for (let row = 1; row < 8; row++) {
    const y = (row / 8) * size;
    g.fillStyle = "rgba(85,22,8,0.22)";
    g.fillRect(0, y - 1, size, 1.8);
    ge.fillStyle = "rgba(35,8,2,0.34)";
    ge.fillRect(0, y - 1, size, 2);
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
  const w = 384;
  const h = 198;
  const sc = w / 512;
  const [c, g] = makeCanvas(w, h);
  const r = rand(97 + variant * 17);

  g.save();
  g.scale(sc, sc);
  const lw = 512;
  const lh = 264;

  const grad = g.createLinearGradient(0, 0, 0, lh);
  grad.addColorStop(0, shiftColor(base, 0, 0, -0.025));
  grad.addColorStop(0.55, base);
  grad.addColorStop(1, shiftColor(base, 0, 0.02, 0.03));
  g.fillStyle = grad;
  g.fillRect(0, 0, lw, lh);

  // Subtle woven linen slub grain.
  for (let y = 0; y < lh; y += 4) {
    g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.08)" : "rgba(120,85,45,0.045)";
    g.fillRect(0, y, lw, 1.2);
  }
  for (let x = 0; x < lw; x += 6) {
    g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.06)" : "rgba(120,85,45,0.035)";
    g.fillRect(x, 0, 1, lh);
  }

  g.fillStyle = pattern;
  g.globalAlpha = 0.85;
  g.fillRect(0, 0, lw, 10);
  g.fillStyle = gold;
  g.globalAlpha = 0.65;
  g.fillRect(0, 14, lw, 3);
  g.globalAlpha = 1;

  const waveTop = 152;
  const waveR = 30;
  g.save();
  g.beginPath();
  g.rect(0, waveTop - 16, lw, lh - waveTop + 16);
  g.clip();
  for (let row = 0; row < 5; row++) {
    const cy = waveTop + row * (waveR * 0.68);
    const offset = row % 2 === 0 ? 0 : waveR;
    for (let cx = -waveR + offset; cx <= lw + waveR; cx += waveR * 2) {
      g.fillStyle = base;
      g.beginPath();
      g.arc(cx, cy, waveR, Math.PI, 0, false);
      g.closePath();
      g.fill();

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

  g.strokeStyle = gold;
  g.globalAlpha = 0.55;
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(24, 134);
  g.lineTo(lw - 24, 134);
  g.stroke();
  g.globalAlpha = 1;

  const cx = lw / 2;
  const cy = 74;
  g.save();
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

  g.fillStyle = hem;
  g.fillRect(0, lh - 18, lw, 18);
  g.strokeStyle = "rgba(244,230,200,0.42)";
  g.setLineDash([7, 5]);
  g.lineWidth = 1.8;
  g.beginPath();
  g.moveTo(0, lh - 16);
  g.lineTo(lw, lh - 16);
  g.stroke();
  g.setLineDash([]);
  g.restore();

  const t = finish(c);
  cache.set(key, t);
  return t;
}

function getGrainTile(style: "chalk" | "plate"): HTMLCanvasElement {
  let tile = grainTileCache.get(style);
  if (tile) return tile;
  const [c, g] = makeCanvas(64, 64);
  const r = rand(style === "chalk" ? 109 : 103);
  if (style === "chalk") {
    for (let i = 0; i < 120; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.05)";
      g.fillRect(r() * 64, r() * 64, 2, 2);
    }
  } else {
    for (let y = 0; y < 64; y += 5) {
      g.fillStyle = r() > 0.5 ? "rgba(130,85,40,0.028)" : "rgba(255,250,240,0.03)";
      g.fillRect(0, y, 64, 2);
    }
    for (let i = 0; i < 80; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.04)" : "rgba(100,60,25,0.035)";
      g.fillRect(r() * 64, r() * 64, 2, 2);
    }
  }
  grainTileCache.set(style, c);
  return c;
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
 * Hand-crafted sign or chalkboard face. Sizes and y stay in logical 1024-wide
 * coordinates while the output canvas defaults to 512px (configurable via `width`).
 */
export function textTexture(opts: {
  aspect: number; // width / height
  bg: string;
  lines: TextLine[];
  font: string;
  style?: "plate" | "chalk";
  border?: string;
  dashedRuleY?: number;
  seal?: { text: string; font?: string; color?: string };
  width?: number;
}) {
  const outW = opts.width ?? 512;
  const key = `text3:${outW}:${JSON.stringify(opts)}`;
  if (cache.has(key)) return cache.get(key)!;

  const outH = Math.round(outW / opts.aspect);
  const [c, g] = makeCanvas(outW, outH);

  // Draw in 1024-wide logical coordinates so all caller sizes/positions stay identical.
  const lw = 1024;
  const lh = Math.round(lw / opts.aspect);
  const scale = outW / lw;
  const r = rand(opts.style === "chalk" ? 109 : 103);

  g.save();
  g.scale(scale, scale);

  g.fillStyle = opts.bg;
  g.fillRect(0, 0, lw, lh);

  const style = opts.style === "chalk" ? "chalk" : "plate";
  if (style === "chalk") {
    for (let i = 0; i < 12; i++) {
      const cx = r() * lw;
      const cy = r() * lh;
      const rad = 70 + r() * 160;
      const smudge = g.createRadialGradient(cx, cy, 4, cx, cy, rad);
      smudge.addColorStop(0, "rgba(240,245,238,0.032)");
      smudge.addColorStop(1, "rgba(240,245,238,0)");
      g.fillStyle = smudge;
      g.fillRect(0, 0, lw, lh);
    }
    const pat = g.createPattern(getGrainTile("chalk"), "repeat");
    if (pat) {
      g.fillStyle = pat;
      g.fillRect(0, 0, lw, lh);
    }
    const vig = g.createRadialGradient(lw / 2, lh / 2, lw * 0.25, lw / 2, lh / 2, lw * 0.85);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(0,0,0,0.28)");
    g.fillStyle = vig;
    g.fillRect(0, 0, lw, lh);
  } else {
    const pat = g.createPattern(getGrainTile("plate"), "repeat");
    if (pat) {
      g.fillStyle = pat;
      g.fillRect(0, 0, lw, lh);
    }
    const vig = g.createRadialGradient(lw / 2, lh / 2, lw * 0.22, lw / 2, lh / 2, lw * 0.72);
    vig.addColorStop(0, "rgba(255,248,232,0.08)");
    vig.addColorStop(1, "rgba(105,65,25,0.16)");
    g.fillStyle = vig;
    g.fillRect(0, 0, lw, lh);
  }

  if (opts.border) {
    g.strokeStyle = opts.border;
    g.lineWidth = 3;
    g.strokeRect(22, 22, lw - 44, lh - 44);
    g.globalAlpha = 0.4;
    g.lineWidth = 1.5;
    g.strokeRect(32, 32, lw - 64, lh - 64);
    g.globalAlpha = 1;
  }

  g.textAlign = "center";
  g.textBaseline = "middle";
  for (let idx = 0; idx < opts.lines.length; idx += 1) {
    const l = opts.lines[idx];
    if (l.highlight && opts.style === "chalk") {
      g.fillStyle = "rgba(248,201,115,0.1)";
      g.beginPath();
      roundRectPath(g, lw * 0.14, l.y - l.size * 0.72, lw * 0.72, l.size * 1.44, 18);
      g.fill();
    }
    g.fillStyle = l.color;
    g.font = `${l.weight ?? 600} ${l.size}px ${opts.font}`;
    if ("letterSpacing" in g) {
      (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${l.spacing ?? 0}px`;
    }
    const drawSeal = idx === 0 && opts.seal;
    const textX = drawSeal ? lw / 2 - 22 : lw / 2;
    g.fillText(l.text, textX, l.y);

    if (drawSeal && opts.seal) {
      const m = g.measureText(l.text);
      const sealX = Math.min(lw - 92, textX + m.width * 0.5 + 48);
      const sealY = l.y + 4;
      const sealColor = opts.seal.color ?? "rgba(178, 42, 26, 0.90)";
      g.save();
      g.translate(sealX, sealY);
      g.rotate(-0.14);
      g.strokeStyle = sealColor;
      g.lineWidth = 4.2;
      g.beginPath();
      g.arc(0, 0, 30, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = sealColor;
      g.font = `400 34px ${opts.seal.font ?? opts.font}`;
      if ("letterSpacing" in g) {
        (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "0px";
      }
      g.fillText(opts.seal.text, 0, 1);
      g.restore();
    }

    if (l.highlight && opts.style === "chalk") {
      const m = g.measureText(l.text);
      const half = Math.min(lw * 0.32, m.width * 0.56);
      g.strokeStyle = l.color;
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(lw / 2 - half, l.y + l.size * 0.62);
      g.lineTo(lw / 2 + half, l.y + l.size * 0.62);
      g.stroke();
    }
  }

  if (opts.dashedRuleY) {
    g.strokeStyle = "rgba(242,237,228,0.4)";
    g.setLineDash([14, 12]);
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(lw * 0.16, opts.dashedRuleY);
    g.lineTo(lw * 0.84, opts.dashedRuleY);
    g.stroke();
    g.setLineDash([]);
  }

  g.restore();
  const t = finish(c);
  cache.set(key, t);
  return t;
}

/** Soft round glow sprite used for lantern halos and the moon/sun corona. */
export function glowTexture(color: string, innerColor?: string, fadeColor = "rgba(0,0,0,0)") {
  const key = `glow3:${color}:${innerColor ?? ""}:${fadeColor}`;
  if (cache.has(key)) return cache.get(key)!;
  const [c, g] = makeCanvas(64, 64);
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, innerColor ?? color);
  grad.addColorStop(0.35, color);
  grad.addColorStop(1, fadeColor);
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const t = finish(c);
  cache.set(key, t);
  return t;
}

/** Soft multi-lobe wispy puff for rising griddle steam. */
export function steamTexture() {
  const key = "steamPuff";
  if (cache.has(key)) return cache.get(key)!;
  const [c, g] = makeCanvas(64, 64);
  const blobs = [
    [32, 33, 23, 0.24],
    [26, 27, 17, 0.2],
    [38, 28, 16, 0.18],
    [31, 21, 14, 0.16],
  ];
  for (const [bx, by, br, alpha] of blobs) {
    const grad = g.createRadialGradient(bx, by, 1, bx, by, br);
    grad.addColorStop(0, `rgba(255,248,236,${alpha})`);
    grad.addColorStop(0.55, `rgba(255,244,230,${alpha * 0.45})`);
    grad.addColorStop(1, "rgba(255,244,230,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
  }
  const t = finish(c);
  cache.set(key, t);
  return t;
}

/** High-resolution flagstone paving pad with smooth radial alpha fade into the horizon. */
export function groundPBR(center: string, edge: string, isDay = false) {
  const baseKey = `groundPBR5:${center}:${edge}:${isDay ? "day" : "night"}`;
  if (cache.has(`${baseKey}:map`)) {
    return {
      map: cache.get(`${baseKey}:map`)!,
      bumpMap: cache.get(`${baseKey}:bump`)!,
      roughnessMap: cache.get(`${baseKey}:rough`)!,
      alphaMap: cache.get(`${baseKey}:alpha`)!,
    };
  }
  const size = 384;
  const sc = size / 512;
  const [cMap, g] = makeCanvas(size, size);
  const [cBump, gb] = makeCanvas(size, size);
  const [cRough, gr] = makeCanvas(size, size);
  const [cAlpha, ga] = makeCanvas(size, size);
  const r = rand(127);

  const half = size / 2;
  const grad = g.createRadialGradient(half, half, 8 * sc, half, half, half);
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

  const aGrad = ga.createRadialGradient(half, half, 80 * sc, half, half, 252 * sc);
  aGrad.addColorStop(0, "#ffffff");
  aGrad.addColorStop(0.62, "#ffffff");
  aGrad.addColorStop(0.92, "#383838");
  aGrad.addColorStop(1, "#000000");
  ga.fillStyle = aGrad;
  ga.fillRect(0, 0, size, size);

  const tileW = 22 * sc;
  const tileH = 18 * sc;
  const maxDist = 235 * sc;
  for (let row = 0; row * tileH < size; row++) {
    for (let col = -1; col * tileW < size + tileW; col++) {
      const x = col * tileW + (row % 2 ? tileW * 0.48 : 0);
      const y = row * tileH;
      const dist = Math.hypot(x + tileW / 2 - half, y + tileH / 2 - half);
      if (dist > maxDist) continue;
      const fade = Math.pow(Math.max(0, 1 - dist / maxDist), 1.35);
      const v = (r() - 0.5) * 0.1;

      if (isDay) {
        g.fillStyle = v > 0 ? `rgba(255,248,232,${fade * 0.2})` : `rgba(98,78,56,${fade * 0.16})`;
      } else {
        g.fillStyle = v > 0 ? `rgba(255,210,162,${fade * 0.06})` : `rgba(8,4,14,${fade * 0.13})`;
      }
      g.beginPath();
      roundRectPath(g, x + sc, y + sc, tileW - 2 * sc, tileH - 2 * sc, 2.5 * sc);
      g.fill();

      g.strokeStyle = isDay ? `rgba(96,78,60,${fade * 0.38})` : `rgba(10,5,16,${fade * 0.25})`;
      g.lineWidth = 1;
      g.stroke();

      gb.fillStyle = `rgba(182,182,182,${fade * 0.34})`;
      gb.fillRect(x + sc, y + sc, tileW - 2 * sc, tileH - 2 * sc);
      gb.strokeStyle = `rgba(42,42,42,${fade * 0.5})`;
      gb.lineWidth = 1.2 * sc;
      gb.strokeRect(x + 0.5 * sc, y + 0.5 * sc, tileW - sc, tileH - sc);

      const sheen = Math.round((isDay ? 190 : 165) + r() * 55);
      gr.fillStyle = `rgb(${sheen},${sheen},${sheen})`;
      gr.fillRect(x + sc, y + sc, tileW - 2 * sc, tileH - 2 * sc);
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
  const size = 128;
  const [c, g] = makeCanvas(size, size);
  const r = rand(149);
  const grad = g.createRadialGradient(55, 50, 5, 64, 64, 64);
  grad.addColorStop(0, "#fff9e4");
  grad.addColorStop(0.7, base);
  grad.addColorStop(1, shiftColor(base, 0, 0.05, -0.1));
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);

  for (let i = 0; i < 18; i++) {
    const cx = 15 + r() * 98;
    const cy = 15 + r() * 98;
    const rad = 5 + r() * 14;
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
  const [c, g] = makeCanvas(128, 128);
  const grad = g.createRadialGradient(59, 56, 6, 64, 64, 64);
  grad.addColorStop(0, core);
  grad.addColorStop(0.55, base);
  grad.addColorStop(1, rim);
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const t = finish(c);
  cache.set(key, t);
  return t;
}

/** Smooth atmospheric sky-dome vertical gradient for daytime and night skies. */
export function skyDomeTexture(zenith: string, mid: string, horizon: string) {
  const key = `skyDome:${zenith}:${mid}:${horizon}`;
  if (cache.has(key)) return cache.get(key)!;
  const [c, g] = makeCanvas(16, 192);
  const grad = g.createLinearGradient(0, 0, 0, 192);
  grad.addColorStop(0, zenith);
  // Reach the horizon colour before the dome's equator (v=0.5) so it meets the
  // fogged ground plane in the same colour; at 0.54 a hard line showed by day.
  grad.addColorStop(0.28, mid);
  grad.addColorStop(0.45, horizon);
  grad.addColorStop(1, horizon);
  g.fillStyle = grad;
  g.fillRect(0, 0, 16, 192);
  const t = finish(c);
  cache.set(key, t);
  return t;
}

/** Retro Japanese-yatai geometric graphic label for shelf bottles and seasoning tin. */
export function bottleLabelTexture(kind: "sauce" | "mayo" | "aonori") {
  const key = `bottleLabel:${kind}`;
  if (cache.has(key)) return cache.get(key)!;
  const w = 128;
  const h = 64;
  const [c, g] = makeCanvas(w, h);

  const bg = kind === "sauce" ? "#f4ead2" : kind === "mayo" ? "#d63b2a" : "#2f5728";
  const band = kind === "sauce" ? "#8b2416" : kind === "mayo" ? "#fff6dc" : "#e5d4a6";
  const accent = kind === "sauce" ? "#c98b34" : kind === "mayo" ? "#d63b2a" : "#7ca848";

  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  g.fillStyle = band;
  g.fillRect(0, 6, w, 6);
  g.fillRect(0, h - 12, w, 6);
  g.fillStyle = accent;
  g.fillRect(0, 14, w, 2);
  g.fillRect(0, h - 16, w, 2);

  for (const cx of [32, 96]) {
    g.strokeStyle = kind === "mayo" ? "#d63b2a" : band;
    g.lineWidth = 1.8;
    g.beginPath();
    g.arc(cx, h / 2, 11, 0, Math.PI * 2);
    g.stroke();

    g.fillStyle = accent;
    g.beginPath();
    g.arc(cx, h / 2, 4.5, 0, Math.PI * 2);
    g.fill();

    for (const sx of [-1, 1]) {
      g.fillStyle = kind === "mayo" ? "#fff6dc" : band;
      g.fillRect(cx + sx * 16 - 3, h / 2 - 1, 6, 2);
    }
  }

  const t = finish(c, { repeat: [1, 1], anisotropy: 4 });
  cache.set(key, t);
  return t;
}

/** Hand-thrown stoneware ceramic glaze with kiln speckles and unglazed earthy foot. */
export function ceramicGlazeTexture(base: string, footColor = "#9e8264") {
  const baseKey = `ceramic:${base}:${footColor}`;
  if (cache.has(`${baseKey}:map`)) {
    return {
      map: cache.get(`${baseKey}:map`)!,
    };
  }
  const size = 128;
  const [cMap, g] = makeCanvas(size, size);
  const r = rand(307);

  const grad = g.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, shiftColor(base, 0, 0.04, 0.07));
  grad.addColorStop(0.68, base);
  grad.addColorStop(0.82, shiftColor(base, 0, -0.05, -0.1));
  grad.addColorStop(0.84, footColor);
  grad.addColorStop(1, shiftColor(footColor, 0, 0, -0.08));
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);

  for (let i = 0; i < 80; i++) {
    const x = r() * size;
    const y = r() * size * 0.82;
    g.fillStyle = r() > 0.5 ? "rgba(255,250,240,0.08)" : "rgba(18,12,10,0.12)";
    g.fillRect(x, y, 1 + r() * 1.5, 1 + r() * 1.5);
  }
  for (let i = 0; i < 12; i++) {
    const x = (i / 12) * size + r() * 5;
    const dripLen = size * (0.79 + r() * 0.07);
    g.fillStyle = shiftColor(base, 0, 0.02, -0.06);
    g.beginPath();
    g.ellipse(x, dripLen - 3, 2 + r() * 2, 4.5, 0, 0, Math.PI * 2);
    g.fill();
  }

  const map = finish(cMap, { anisotropy: 4 });
  cache.set(`${baseKey}:map`, map);
  return { map };
}

/** Indigo-teal woven counter linen with crisp cream Japanese sashiko stitching. */
export function linenClothTexture(base: string) {
  const baseKey = `linenCloth:${base}`;
  if (cache.has(`${baseKey}:map`)) {
    return {
      map: cache.get(`${baseKey}:map`)!,
    };
  }
  const size = 128;
  const [cMap, g] = makeCanvas(size, size);

  g.fillStyle = base;
  g.fillRect(0, 0, size, size);

  for (let i = 0; i < size; i += 3) {
    g.fillStyle = i % 6 === 0 ? "rgba(255,255,255,0.055)" : "rgba(10,18,28,0.1)";
    g.fillRect(0, i, size, 1);
    g.fillRect(i, 0, 1, size);
  }

  g.strokeStyle = "#f2ead4";
  g.lineWidth = 1.6;
  g.setLineDash([4, 3]);
  g.strokeRect(9, 9, size - 18, size - 18);

  const map = finish(cMap, { anisotropy: 4 });
  cache.set(`${baseKey}:map`, map);
  return { map };
}
