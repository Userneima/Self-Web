// Time-of-day helpers shared by the 3D and 2D stall: determines day (06:00–18:00)
// vs night from the visitor's local clock, persists manual Moon/Sun toggles in
// localStorage (safely wrapped in try/catch), and computes the normalized [0, 1]
// progress of the celestial arc (left low -> zenith -> right low).

export type DayNightMode = "day" | "night";

const STORAGE_KEY = "stall-time-mode";

export function getLocalHours(date: Date = new Date()): number {
  return date.getHours() + date.getMinutes() / 60;
}

export function getNaturalMode(hours: number): DayNightMode {
  return hours >= 6 && hours < 18 ? "day" : "night";
}

export function readStoredMode(): DayNightMode | null {
  try {
    const v = window.localStorage.getItem(STORAGE_KEY);
    return v === "day" || v === "night" ? v : null;
  } catch {
    return null;
  }
}

export function writeStoredMode(mode: DayNightMode): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // Ignore storage errors (private browsing / disabled storage).
  }
}

/**
 * Returns the effective hour used to place the Sun/Moon on its arc.
 * When the user manually switches to the opposite period, we shift by +12h
 * so the celestial body lands in the matching half of the day/night cycle.
 */
export function getEffectiveHours(realHours: number, mode: DayNightMode): number {
  const natural = getNaturalMode(realHours);
  return mode === natural ? realHours : (realHours + 12) % 24;
}

/**
 * Normalized arc progress in [0, 1]:
 * - Day:   06:00 -> 0.0 (left low), 12:00 -> 0.5 (highest), 18:00 -> 1.0 (right low)
 * - Night: 18:00 -> 0.0 (left low), 00:00 -> 0.5 (highest), 06:00 -> 1.0 (right low)
 */
export function getCelestialProgress(realHours: number, mode: DayNightMode): number {
  const h = getEffectiveHours(realHours, mode);
  const raw =
    mode === "day"
      ? (h - 6) / 12
      : (h >= 18 ? h - 18 : h + 6) / 12;
  return Math.max(0, Math.min(1, raw));
}

/**
 * Returns [0, 1] warmth factor for dawn/dusk transitions near the ends of the
 * daytime arc (first/last ~1.5 hours of daylight). 0 at midday, 1 right at 6:00 / 18:00.
 */
export function getGoldenFactor(progress: number, mode: DayNightMode): number {
  if (mode !== "day") return 0;
  const edge = Math.min(progress, 1 - progress);
  const span = 0.14;
  if (edge >= span) return 0;
  const k = 1 - edge / span;
  return k * k * (3 - 2 * k);
}
