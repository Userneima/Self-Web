/**
 * Compact, XSS-safe vector doodle codec and renderer shared by the homepage
 * Guestbook Notebook and `/story` StoryComments.
 *
 * Encodes hand-drawn strokes as plain ASCII hex/numbers inside `[[doodle:...]]`
 * so Waline stores them safely in `wl_comment.comment` with zero external
 * image hosting and zero visitor HTML mounting.
 */

export const DOODLE_W = 320;
export const DOODLE_H = 176;
export const MAX_DOODLE_STROKES = 48;
export const MAX_STROKE_POINTS = 160;

/** Quick-access signature inks shown directly on the toolbar. */
export const DOODLE_INKS = [
  { id: 0, hex: "#261810", zh: "墨黑", en: "Ink" },
  { id: 1, hex: "#c13b2a", zh: "朱红", en: "Vermilion" },
  { id: 2, hex: "#255e7e", zh: "靛蓝", en: "Indigo" },
  { id: 3, hex: "#3b6e4c", zh: "抹茶", en: "Matcha" },
] as const;

/** Expanded Japanese stationery & watercolor swatches inside the custom palette. */
export const PALETTE_SWATCHES = [
  { hex: "#261810", zh: "墨黑", en: "Sumi ink" },
  { hex: "#6e4427", zh: "栗褐", en: "Chestnut" },
  { hex: "#c13b2a", zh: "朱红", en: "Vermilion" },
  { hex: "#e07232", zh: "柿橙", en: "Persimmon" },
  { hex: "#d8a328", zh: "姜黄", en: "Ochre" },
  { hex: "#df7e92", zh: "薄樱", en: "Sakura" },
  { hex: "#3b6e4c", zh: "抹茶", en: "Matcha" },
  { hex: "#429285", zh: "青瓷", en: "Celadon" },
  { hex: "#255e7e", zh: "靛蓝", en: "Indigo" },
  { hex: "#4a89c7", zh: "晴空", en: "Sky blue" },
  { hex: "#7a5ca8", zh: "紫藤", en: "Wisteria" },
  { hex: "#857b72", zh: "暖灰", en: "Warm gray" },
] as const;

export const DOODLE_WIDTHS = [2.6, 5.4] as const;

export type DoodleStroke = {
  /** Normalized lowercase `#rrggbb` hex color. */
  c: string;
  w: number;
  pts: [number, number][];
};

// Only match a standalone trailing doodle block appended by encodeGuestEntry,
// so literal `[[doodle:...]]` snippets in prose never collide with real strokes.
const TRAILING_DOODLE_RE = /(?:^|\n)\[\[doodle:([0-9a-fA-F,:.;]{1,65000})\]\]$/;
const HEX6_RE = /^[0-9a-f]{6}$/;

/** Thin a long stroke while preserving start, end, and uniform coverage. */
export function simplifyStrokePoints(pts: [number, number][], maxPts = MAX_STROKE_POINTS): [number, number][] {
  if (pts.length <= maxPts) return pts;
  const out: [number, number][] = [pts[0]];
  const lastIdx = pts.length - 1;
  const interior = maxPts - 2;
  for (let i = 1; i <= interior; i++) {
    const idx = Math.round((i / (interior + 1)) * lastIdx);
    out.push(pts[idx]);
  }
  out.push(pts[lastIdx]);
  return out;
}

export function normalizeHex(raw: string): string {
  const clean = raw.trim().replace(/^#/, "").toLowerCase();
  if (HEX6_RE.test(clean)) return `#${clean}`;
  const idx = Number(clean);
  if (Number.isInteger(idx) && idx >= 0 && idx < DOODLE_INKS.length) {
    return DOODLE_INKS[idx].hex;
  }
  return DOODLE_INKS[0].hex;
}

export function strokeColorHex(c: string | number): string {
  if (typeof c === "number") return DOODLE_INKS[c]?.hex ?? DOODLE_INKS[0].hex;
  return normalizeHex(c);
}

export function encodeDoodle(strokes: DoodleStroke[]): string {
  const valid = strokes.filter((s) => s.pts.length >= 1).slice(0, MAX_DOODLE_STROKES);
  if (valid.length === 0) return "";
  const body = valid
    .map((s) => {
      const hex = normalizeHex(s.c).slice(1);
      const presetIdx = DOODLE_INKS.findIndex((item) => item.hex === `#${hex}`);
      const colorCode = presetIdx >= 0 ? String(presetIdx) : hex;
      const w = Math.max(0, Math.min(DOODLE_WIDTHS.length - 1, Math.round(s.w)));
      const pts = simplifyStrokePoints(s.pts, MAX_STROKE_POINTS)
        .map(
          ([x, y]) =>
            `${Math.max(0, Math.min(DOODLE_W, Math.round(x)))},${Math.max(0, Math.min(DOODLE_H, Math.round(y)))}`,
        )
        .join(".");
      return `${colorCode},${w}:${pts}`;
    })
    .join(";");
  return `[[doodle:${body}]]`;
}

const LITERAL_DOODLE_OPEN_RE = /\[\[doodle:/g;
const ESCAPED_DOODLE_OPEN = "[\u200b[doodle:";

export function encodeGuestEntry(text: string, strokes: DoodleStroke[]): string {
  const cleanText = text.trim().replace(LITERAL_DOODLE_OPEN_RE, ESCAPED_DOODLE_OPEN);
  const doodleToken = encodeDoodle(strokes);
  if (cleanText && doodleToken) return `${cleanText}\n${doodleToken}`;
  return cleanText || doodleToken;
}

function unescapeLiteralDoodle(text: string): string {
  return text.replaceAll(ESCAPED_DOODLE_OPEN, "[[doodle:");
}

export function parseGuestEntry(plainText: string): { text: string; strokes: DoodleStroke[] } {
  const trimmed = plainText.trimEnd();
  const m = trimmed.match(TRAILING_DOODLE_RE);
  if (!m) return { text: unescapeLiteralDoodle(plainText.trim()), strokes: [] };
  const strokes: DoodleStroke[] = [];
  for (const seg of m[1].split(";")) {
    if (strokes.length >= MAX_DOODLE_STROKES) break;
    const [meta, rawPts] = seg.split(":");
    if (!meta || !rawPts) continue;
    const [cStr, wStr] = meta.split(",");
    const w = Number(wStr);
    if (!cStr || !Number.isFinite(w)) continue;
    const pts: [number, number][] = [];
    for (const pair of rawPts.split(".")) {
      if (pts.length >= MAX_STROKE_POINTS) break;
      const [xs, ys] = pair.split(",");
      const x = Number(xs);
      const y = Number(ys);
      if (Number.isFinite(x) && Number.isFinite(y)) {
        pts.push([Math.max(0, Math.min(DOODLE_W, x)), Math.max(0, Math.min(DOODLE_H, y))]);
      }
    }
    if (pts.length > 0) {
      strokes.push({
        c: normalizeHex(cStr),
        w: Math.max(0, Math.min(DOODLE_WIDTHS.length - 1, w)),
        pts,
      });
    }
  }
  if (strokes.length === 0) return { text: unescapeLiteralDoodle(plainText.trim()), strokes: [] };
  const text = unescapeLiteralDoodle(
    trimmed.slice(0, trimmed.length - m[0].length).replace(/\n{3,}/g, "\n\n").trim(),
  );
  return { text, strokes };
}

/** Convert HSV (h: 0..360, s: 0..1, v: 0..1) to `#rrggbb`. */
export function hsvToHex(h: number, s: number, v: number): string {
  const hh = ((h % 360) + 360) % 360;
  const c = v * s;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = v - c;
  let r = 0;
  let g = 0;
  let b = 0;
  if (hh < 60) [r, g, b] = [c, x, 0];
  else if (hh < 120) [r, g, b] = [x, c, 0];
  else if (hh < 180) [r, g, b] = [0, c, x];
  else if (hh < 240) [r, g, b] = [0, x, c];
  else if (hh < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const toHex = (n: number) => Math.round((n + m) * 255).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/** Convert `#rrggbb` to HSV (h: 0..360, s: 0..1, v: 0..1). */
export function hexToHsv(hex: string): [number, number, number] {
  const clean = normalizeHex(hex).slice(1);
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d > 1e-6) {
    if (max === r) h = 60 * (((g - b) / d) % 6);
    else if (max === g) h = 60 * ((b - r) / d + 2);
    else h = 60 * ((r - g) / d + 4);
  }
  if (h < 0) h += 360;
  const s = max === 0 ? 0 : d / max;
  return [h, s, max];
}

/** Build a smooth quadratic SVG path string from integer sketch points. */
export function strokeToSvgPath(pts: [number, number][]): string {
  if (pts.length === 0) return "";
  if (pts.length === 1) {
    const [x, y] = pts[0];
    return `M ${x} ${y} L ${x + 0.1} ${y + 0.1}`;
  }
  if (pts.length === 2) {
    return `M ${pts[0][0]} ${pts[0][1]} L ${pts[1][0]} ${pts[1][1]}`;
  }
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i += 1) {
    const mx = (pts[i][0] + pts[i + 1][0]) * 0.5;
    const my = (pts[i][1] + pts[i + 1][1]) * 0.5;
    d += ` Q ${pts[i][0]} ${pts[i][1]} ${mx.toFixed(1)} ${my.toFixed(1)}`;
  }
  const last = pts[pts.length - 1];
  d += ` L ${last[0]} ${last[1]}`;
  return d;
}
